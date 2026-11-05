(function() {
  "use strict";

  const element = id => document.getElementById(id);
  const flags = () => [window.LingoFlowProgressReadApp.constants.DEV_FLAG,
    window.LingoFlowProgressCreateApp.constants.WRITE_FLAG,
    window.LingoFlowProgressCreateApp.constants.AUTO_FLAG,
    window.LingoFlowProgressRestoreApp.constants.RESTORE_FLAG];
  const text = (id, value) => { element(id).textContent = value; };
  const visible = () => {
    const auth = window.LingoFlowSupabaseAuth?.getState();
    return location.protocol === "http:" && location.port === "4173" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
      auth?.status === "authenticated" &&
      auth.user?.id === window.LingoFlowProgressReadApp?.constants.TEST_OWNER;
  };
  let generation = 0;
  function clear() {
    for (const id of ["progressTrialFlags", "progressTrialArticle", "progressTrialArticleId",
      "progressTrialCloud", "progressTrialSafety", "progressTrialFeedback"]) text(id, "");
  }

  // Advisory local reads only. These separate DB snapshots are NOT a send lease
  // or permission to enable upload. In particular, no Reader dirty state is lost
  // or inferred away merely because durable pending/confirmed are absent.
  async function refresh() {
    const epoch = ++generation, panel = element("progressTrialSection");
    panel.hidden = !visible();
    clear();
    if (panel.hidden) return;
    text("progressTrialStatus", "正在查看本地状态…");
    try {
      const values = flags().map(key => localStorage.getItem(key) === "1");
      const labels = ["云端读取", "首次上传", "自动上传", "云端恢复"];
      text("progressTrialFlags", labels.map((label, i) => `${label}：${values[i] ? "开启" : "关闭"}`).join(" · "));
      text("progressTrialStatus", values.some(Boolean) ? "实验功能已部分开启" : "已暂停");
      const cloud = window.LingoFlowProgressSyncCloudService, repo = window.LingoFlowSyncStateRepository;
      const articleId = localStorage.getItem(cloud.constants.WRITE_ARTICLE_KEY);
      if (!cloud.isArticleWriteAllowed(articleId)) {
        text("progressTrialArticle", "未指定允许上传的测试文章");
        text("progressTrialSafety", "没有有效的精确文章白名单，所有阅读进度上传均被禁止。");
        text("progressTrialCloud", "尚无法确认云端进度");
        return;
      }
      text("progressTrialArticle", "仅允许以下文章上传（按文章 ID 限制）");
      text("progressTrialArticleId", articleId);
      const ownerId = window.LingoFlowSupabaseAuth.getState().user.id;
      const current = () => epoch === generation && visible() &&
        window.LingoFlowSupabaseAuth.getState().user.id === ownerId &&
        localStorage.getItem(cloud.constants.WRITE_ARTICLE_KEY) === articleId;
      const binding = await repo.getWorkspaceBinding();
      if (!current()) return;
      if (binding.status !== "ready" || binding.binding.ownerId !== ownerId) {
        text("progressTrialSafety", "账号的本地数据空间尚未就绪，不能启动上传。");
        text("progressTrialCloud", "尚无法确认云端进度");
        return;
      }
      const owner = { ownerId, bindingId: binding.binding.bindingId };
      const app = window.LingoFlowArticleSyncApp, context = app?.getResolutionContext();
      const args = [ownerId, owner.bindingId, articleId];
      const [snapshot, listed, local] = await Promise.all([
        repo.getProgressCausalSnapshot(...args), repo.listProgressCloudAttempts(...args),
        window.LingoFlowArticleLibrary.getProgressContext(articleId, owner, { initialize: false })
      ]);
      const finalBinding = await repo.getWorkspaceBinding();
      if (!current()) return;
      if (finalBinding.status !== "ready" || finalBinding.binding.ownerId !== ownerId ||
          finalBinding.binding.bindingId !== owner.bindingId || local.status !== "ready" ||
          local.scope?.ownerId !== ownerId || local.scope?.bindingId !== owner.bindingId) {
        text("progressTrialSafety", "本地数据空间或阅读范围尚未就绪，不能启动上传。");
        text("progressTrialCloud", "尚无法确认云端进度");
        return;
      }
      const fingerprint = await window.LingoFlowReadingResume.fingerprintContent(local.article.content);
      if (!current()) return;
      text("progressTrialArticle", local.article.title || "未命名测试文章");
      const causal = window.LingoFlowProgressCausalState;
      const parent = causal.trustedParent(snapshot.sidecar);
      const parentReady = snapshot.status === "ready" && parent?.lifecycle === "active" &&
        !local.article.deletedAt && fingerprint === parent.contentFingerprint && snapshot.bootstrapSafe &&
        !snapshot.hasConflict && !snapshot.hasMutation && app?.getState().status === "active" &&
        context?.status === "ready" && context.owner?.ownerId === ownerId &&
        context.owner?.bindingId === owner.bindingId && app.isResolutionContextCurrent(context);
      const observation = causal.normalizeObservation(snapshot.observation);
      const compatible = parentReady && !snapshot.observationDiagnostic && observation &&
        (observation.kind === "absent" || (observation.kind === "revision" &&
          observation.parentReadingEpoch === parent.readingEpoch && observation.contentFingerprint === fingerprint));
      if (observation?.kind === "revision") {
        const checkpoint = observation.checkpoint;
        text("progressTrialCloud", `最近已验证的本地云端记录：${Number((checkpoint.progress * 100).toFixed(2))}% · 第 ${checkpoint.paragraphIndex + 1} 段 · 版本 ${observation.revision.slice(9)}${compatible ? "" : "（当前不可用）"}`);
      } else {
        text("progressTrialCloud", compatible && observation?.kind === "absent"
          ? "已验证云端尚无进度（本地缓存）" : "尚无可信的云端进度；网络失败不代表云端没有进度。");
      }
      let warning;
      if (snapshot.status !== "ready" || listed.status !== "ready") warning = "同步记录无法确认，请先保持暂停。";
      else if (snapshot.hasConflict || listed.attempts.some(item => item.status === "terminal")) warning = "有同步冲突或被拒绝的请求，请先核查；不会强制覆盖。";
      else if (listed.attempts.some(item => ["may_have_sent", "settlement_attention"].includes(item.status) ||
        (item.status === "succeeded" && item.settlement.localCoverageAtSettlement === "unknown"))) warning = "有请求结果或结算范围尚未确认（UNKNOWN），不能直接启动上传。";
      else if (listed.attempts.some(item => ["awaiting_postflight", "prepared"].includes(item.status))) warning = "有尚未完成的上传准备，不能直接启动上传。";
      else if (snapshot.record?.pending || snapshot.record?.confirmed || snapshot.record?.quarantined) warning = "有本地阅读进度待同步或待核查；不会清除或覆盖，请先保持暂停。";
      else if (!parentReady) warning = "文章云端身份或内容尚未就绪，请等待文章同步完成。";
      else if (!compatible || window.LingoFlowProgressReadApp.getState().status === "unknown") warning = "云端进度或内容兼容性尚未确认，请先保持暂停。";
      else warning = "本次本地检查未发现已落盘的待处理动作。这不是启动许可，也不代表服务器的实时状态。";
      text("progressTrialSafety", warning);
      const upload = window.LingoFlowProgressUploadApp.getState(articleId);
      text("progressTrialStatus", upload.running ? "上传正在处理；可暂停后续同步"
        : values[2] ? "自动上传开关已开启；仅限白名单文章"
          : values.some(Boolean) ? "自动上传关闭；仍有实验功能开启" : "已暂停");
    } catch {
      if (epoch === generation && visible()) {
        text("progressTrialSafety", "本地状态暂时无法读取，不能据此启动上传。可以先暂停同步。");
        text("progressTrialCloud", "尚无法确认云端进度");
      }
    }
  }

  function pause() {
    if (!visible()) return;
    // Disable sends first. A previously invoked HTTP request cannot be recalled.
    // Never delete attempts: UNKNOWN and already-sent results retain provenance.
    const keys = flags();
    let stopped = true;
    for (const key of [keys[2], keys[1], keys[3], keys[0]]) {
      try { localStorage.setItem(key, "0"); } catch { stopped = false; }
    }
    window.LingoFlowProgressUploadApp.stop();
    window.LingoFlowProgressReadApp.stop();
    try { stopped = stopped && keys.every(key => localStorage.getItem(key) === "0"); }
    catch { stopped = false; }
    void refresh();
    text("progressTrialFeedback", stopped
      ? "四项实验功能已关闭，后续同步已暂停。本地进度保留；已发出的请求无法撤回，未确认结果不会重试或清除。"
      : "未能确认所有开关已关闭，请停止试用并检查浏览器存储权限。不要继续阅读测试文章。已发出的请求无法撤回。");
  }

  element("progressTrialPause").addEventListener("click", pause);
  element("progressTrialRefresh").addEventListener("click", () => { void refresh(); });
  const update = () => {
    if (!visible() || element("settingsModal").classList.contains("show")) void refresh();
  };
  window.addEventListener("lingoflow:auth-state", update);
  window.addEventListener("lingoflow:article-sync-status", update);
  window.addEventListener("lingoflow:progress-movement-saved", update);
  window.addEventListener("storage", event => {
    if (event.storageArea !== localStorage || (event.key !== null &&
        ![...flags(), window.LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY].includes(event.key))) return;
    if (localStorage.getItem(flags()[2]) !== "1") window.LingoFlowProgressUploadApp.stop();
    update();
  });
  // Deliberately no start handler, flag activation, readNow, restore, or writer.
  window.LingoFlowProgressTrialUI = Object.freeze({ refresh });
})();
