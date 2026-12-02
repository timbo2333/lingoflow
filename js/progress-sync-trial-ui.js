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
    return !window.LingoFlowProgressSettings?.optedIn() && location.protocol === "http:" && location.port === "4173" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
      auth?.status === "authenticated" &&
      auth.user?.id === window.LingoFlowProgressReadApp?.constants.TEST_OWNER;
  };
  let generation = 0, startGeneration = 0, pausedGeneration = -1, starting = null, trialReader = null;
  let checking = null, checkGeneration = 0, lastCheck = null, checkArticleScope = null;
  let diagnosing = false;
  const startKey = () => window.LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY;
  const selectedArticle = () => window.LingoFlowProgressReadApp.selectedDiagnosticArticleId();
  const off = () => flags().every(key => localStorage.getItem(key) !== "1");
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const messages = {
    "scope-changed": "账号、文章或阅读位置已经变化，请暂停后重新检查。",
    "state-changed": "检查期间阅读状态发生变化，本次没有启动，请稍后再试。",
    "local-state-changed": "检查期间本地阅读位置发生变化，本次没有启动。",
    "reader-busy": "有阅读位置尚未保存，请等待保存完成后再试。",
    "pause-required": "请先点击暂停同步，确认所有实验功能已关闭，再开始试用。",
    "white-list": "请先选择一篇允许同步的测试文章。",
    "parent-not-ready": "文章同步或内容核验尚未完成，请等待文章同步完成后再试。",
    "state-unavailable": "本地数据空间尚未就绪，请先正常打开测试文章，等待准备完成后再试。",
    "conflict": "有同步冲突或被拒绝的请求，请先核查；不会强制覆盖。",
    "attempt-unresolved": "有上传结果尚未确认，请保持暂停，不能直接重新发送。",
    "local-action-unresolved": "有尚未完成的本地阅读保存，请保持暂停并先核查。",
    "unsynced-local-movement": "检测到一条尚未上传的阅读位置。它不一定是故障，但需要另行确认是否同步；本次不会重发或清除。",
    "unproven-local-action": "现有阅读动作的来源或状态尚未确认，请保持暂停，不会覆盖或清除。",
    "unproven-local-resume": "现有阅读位置尚无法确认来源，请保持暂停，不会覆盖它。",
    "cloud-unconfirmed": "暂时无法确认云端进度或内容是否一致，请检查网络后再试；不会把读取失败当作没有进度。",
    "browser-unavailable": "当前浏览器暂不支持安全启动，请继续保持暂停。",
    "storage-unavailable": "无法安全保存试用设置，请保持暂停并检查浏览器存储权限。"
  };
  function clear() {
    for (const id of ["progressTrialFlags", "progressTrialArticle", "progressTrialArticleId",
      "progressTrialCloud", "progressTrialSafety", "progressTrialFeedback"]) text(id, "");
  }

  // Temporary local-owner diagnostics only. Reuse the selector's existing reads;
  // never inspect content, credentials, scope tokens, or raw exception messages.
  const diagnosticArticleId = "article:1f7ee709-a520-4ff5-9391-89e3c3d4436a";
  function reportChoices(epoch, detail) {
    try {
      if (epoch !== generation || !visible()) return;
      let output = element("progressTrialChoiceDiagnostic");
      if (!output) {
        output = document.createElement("p");
        output.id = "progressTrialChoiceDiagnostic";
        element("progressTrialArticleSelect").insertAdjacentElement("afterend", output);
      }
      output.textContent = `本地文章筛选诊断：${JSON.stringify(detail)}`;
    } catch { /* Diagnostics must not affect selection or safety checks. */ }
  }

  async function loadChoices(epoch) {
    const diagnostic = { stage: "binding-read", binding: "not-checked", ownerMatched: null,
      localRecord: "not-checked", context: "not-checked", workspace: "not-checked",
      fence: "not-checked", active: null, size: "not-checked", included: false,
      candidateCount: null, listUpdated: false, finalScopeMatched: null, workspaceInitialization: "not-requested",
      operationOnTarget: null, exception: "none" };
    try {
      const select = element("progressTrialArticleSelect");
      element("progressTrialChoose").disabled = Boolean(starting || checking || diagnosing) || !off();
      const repo = window.LingoFlowSyncStateRepository, lib = window.LingoFlowArticleLibrary;
      const ownerId = window.LingoFlowSupabaseAuth.getState().user.id;
      const binding = await repo.getWorkspaceBinding();
      diagnostic.binding = ["ready", "missing", "failed"].includes(binding.status) ? binding.status : "unavailable";
      diagnostic.ownerMatched = binding.status === "ready" ? binding.binding.ownerId === ownerId : null;
      if (binding.status !== "ready" || binding.binding.ownerId !== ownerId) return;
      const owner = { ownerId, bindingId: binding.binding.bindingId };
      // Opening settings can prepare missing LOCAL metadata, never a movement
      // or a start permit. The same runtime generations and binding barrier
      // used by Progress reject account switches and stale asynchronous work.
      const app = window.LingoFlowArticleSyncApp, context = app?.getResolutionContext();
      const current = () => epoch === generation && visible() && off() && !starting &&
        app?.getState().status === "active" && context?.status === "ready" &&
        Number.isSafeInteger(context.generation) && context.owner?.ownerId === ownerId &&
        context.owner?.bindingId === owner.bindingId && app.isResolutionContextCurrent(context);
      if (current()) {
        diagnostic.stage = "initialization-api-check";
        diagnostic.initializationAPIs = {
          capture: typeof window.LingoFlowProgressLocalDesired?.captureCloudResponseContext === "function",
          repository: typeof repo.initializeProgressWorkspace === "function",
          library: typeof lib.initializeProgressWorkspace === "function"
        };
        if (!Object.values(diagnostic.initializationAPIs).every(Boolean)) {
          diagnostic.workspaceInitialization = "runtime-api-missing"; return;
        }
        diagnostic.stage = "runtime-context-capture";
        const captured = await window.LingoFlowProgressLocalDesired.captureCloudResponseContext(ownerId, owner.bindingId, current);
        if (!captured?.guard?.()) { diagnostic.workspaceInitialization = "scope-changed"; return; }
        diagnostic.stage = "workspace-initialization";
        const initialized = await repo.initializeProgressWorkspace(ownerId, owner.bindingId, captured.guard);
        diagnostic.workspaceInitialization = initialized.status === "ready" ? initialized.initialized ? "created" : "existing"
          : ["scope-changed", "workspace-transition", "scope-invalid", "scope-mismatch", "workspace-unavailable",
            "local-action-unresolved", "unproven-local-action"].includes(initialized.reason)
            ? initialized.reason : "blocked";
        if (!captured.guard() || initialized.status !== "ready") return;
      }
      const choices = [];
      diagnostic.stage = "articles-read";
      const articles = await lib.listArticles();
      diagnostic.localRecord = articles.some(article => article.id === diagnosticArticleId) ? "present" : "absent";
      for (const article of articles) {
        diagnostic.stage = "progress-context-read";
        const target = article.id === diagnosticArticleId;
        diagnostic.operationOnTarget = target;
        const local = await lib.getProgressContext(article.id, owner, { initialize: false });
        if (target) {
          diagnostic.context = ["ready", "scope-missing", "scope-mismatch", "workspace-transition", "missing", "fence-missing"]
            .includes(local.status) ? local.status : "unavailable";
          diagnostic.workspace = ["ready", "missing", "fence-missing"].includes(local.status) ? "ready"
            : local.status === "scope-missing" ? "missing" : local.status === "scope-mismatch" ? "mismatch"
              : local.status === "workspace-transition" ? "transition" : "unknown";
          diagnostic.fence = local.status === "ready" ? "ready" : local.status === "fence-missing" ? "missing" : "not-checked";
          diagnostic.active = local.status === "ready" ? !local.article.deletedAt : null;
        }
        if (local.status === "ready" && !local.article.deletedAt) {
          diagnostic.stage = "size-check";
          const size = window.LingoFlowArticleSyncSize.validateArticleCloudSyncSize(local.article);
          if (target) diagnostic.size = size.status === "valid" ? "valid" : "rejected";
          if (size.status === "valid") {
            choices.push(new Option(`${local.article.title || "未命名文章"} · ${article.id.slice(-8)}`, article.id));
            if (target) diagnostic.included = true;
          }
        }
      }
      diagnostic.stage = "binding-recheck";
      diagnostic.operationOnTarget = null;
      diagnostic.candidateCount = choices.length;
      const final = await repo.getWorkspaceBinding();
      diagnostic.finalScopeMatched = epoch === generation && visible() && final.status === "ready" &&
        final.binding.ownerId === ownerId && final.binding.bindingId === owner.bindingId;
      if (epoch !== generation || !visible() || final.status !== "ready" ||
          final.binding.ownerId !== ownerId || final.binding.bindingId !== owner.bindingId) return;
      const selected = select.value;
      diagnostic.stage = "list-update";
      select.replaceChildren(new Option("请选择测试文章", ""), ...choices);
      diagnostic.listUpdated = true;
      diagnostic.stage = "selection-restore";
      select.value = choices.some(option => option.value === selected) ? selected
        : localStorage.getItem(window.LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY) || "";
      if (select.value !== selected) invalidateSelectedArticle();
      else checkControls();
      diagnostic.stage = "complete";
    } catch (error) {
      diagnostic.exception = ["Error", "TypeError", "ReferenceError", "SecurityError", "InvalidStateError", "AbortError", "NotFoundError"]
        .includes(error?.name) ? error.name : "unexpected-error";
      throw error; // Preserve the original failure behavior; report only safe metadata.
    } finally { reportChoices(epoch, diagnostic); }
  }

  // Advisory state reads; the selector may initialize missing workspace metadata
  // through its guarded local transaction. Neither grants a send/start lease or
  // infers away Reader dirty state or durable pending/confirmed actions.
  async function refresh() {
    const epoch = ++generation, panel = element("progressTrialSection");
    panel.hidden = !visible();
    renderReaderDiagnostics();
    if (!checking && lastCheck?.checkedAt && lastCheck.articleId === selectedArticle()) renderCheck({ ...lastCheck, historical: true });
    element("progressTrialChoiceDiagnostic")?.remove?.();
    clear();
    element("progressTrialStart").disabled = panel.hidden || Boolean(starting || checking || diagnosing) || !navigator.locks?.request;
    if (element("progressTrialCheck")) element("progressTrialCheck").disabled = true;
    if (panel.hidden) { element("progressTrialArticleSelect").replaceChildren?.(); return; }
    void loadChoices(epoch).catch(() => {});
    text("progressTrialStatus", "正在查看本地状态…");
    try {
      const values = flags().map(key => localStorage.getItem(key) === "1");
      if (element("progressTrialCheck")) element("progressTrialCheck").disabled = !selectedArticle() || Boolean(starting || checking || diagnosing) || values.some(Boolean);
      element("progressTrialStart").disabled ||= values.some(Boolean);
      text("progressTrialStartReason", values.some(Boolean)
        ? "重新开始前请先暂停。已发出的请求无法撤回；这里只查看本机缓存。"
        : !navigator.locks?.request ? messages["browser-unavailable"]
          : "点击后先核验本地状态和云端进度。只允许指定文章，不会重发尚未确认的旧请求。");
      const labels = ["云端读取", "首次上传", "自动上传", "云端恢复"];
      text("progressTrialFlags", labels.map((label, i) => `${label}：${values[i] ? "开启" : "关闭"}`).join(" · "));
      text("progressTrialStatus", values.some(Boolean) ? "实验功能已部分开启" : "已暂停");
      const cloud = window.LingoFlowProgressSyncCloudService, repo = window.LingoFlowSyncStateRepository;
      const articleId = localStorage.getItem(cloud.constants.WRITE_ARTICLE_KEY);
      if (localStorage.getItem(startKey()) !== null && !cloud.isArticleWriteAllowed(articleId)) {
        text("progressTrialStatus", starting ? "正在检查启动条件…" : "需处理：上次启动未完成");
        text("progressTrialSafety", "本次页面的试用许可未确认或已失效，上传被禁止。请先暂停，再重新开始。");
        return;
      }
      if (!cloud.configuredArticle(articleId)) {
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
        (item.status === "succeeded" && item.settlement.localCoverageAtSettlement === "unknown"))) warning = "有上传结果或本地进度的同步范围尚未确认，不能直接启动上传。";
      else if (listed.attempts.some(item => ["awaiting_postflight", "prepared"].includes(item.status))) warning = "有尚未完成的上传准备，不能直接启动上传。";
      else if (snapshot.record?.pending || snapshot.record?.confirmed || snapshot.record?.quarantined) warning = "有本地阅读进度待同步或待核查；不会清除或覆盖，请先保持暂停。";
      else if (!parentReady) warning = "文章云端身份或内容尚未就绪，请等待文章同步完成。";
      else if (!compatible || window.LingoFlowProgressReadApp.getState().status === "unknown") warning = "云端进度或内容兼容性尚未确认，请先保持暂停。";
      else warning = "本次本地检查未发现已落盘的待处理动作。这不是启动许可，也不代表服务器的实时状态。";
      text("progressTrialSafety", warning);
      const upload = window.LingoFlowProgressUploadApp.getState(articleId);
      text("progressTrialStatus", upload.running ? "上传正在处理；可暂停后续同步"
        : values.every(Boolean) ? "试用已开启；仅限指定文章" : values[2] ? "需处理：请先暂停不完整的试用设置"
          : values.some(Boolean) ? "自动上传关闭；仍有实验功能开启" : "已暂停");
    } catch {
      if (epoch === generation && visible()) {
        text("progressTrialSafety", "本地状态暂时无法读取，不能据此启动上传。可以先暂停同步。");
        text("progressTrialCloud", "尚无法确认云端进度");
      }
    }
  }

  function checkControls() {
    let idle = false;
    try { idle = visible() && off() && !starting && !checking && !diagnosing; } catch { /* pause must remain usable when storage fails */ }
    element("progressTrialStart").disabled = !idle || !navigator.locks?.request;
    element("progressTrialChoose").disabled = !idle;
    if (element("progressTrialCheck")) element("progressTrialCheck").disabled = !idle || !selectedArticle();
    renderReaderDiagnostics();
  }

  function renderReaderDiagnostics() {
    if (!element("progressReaderVersion")) return;
    let view;
    try { view = window.LingoFlowProgressDiagnostics?.getView(); } catch { /* diagnostics must not interrupt start/pause controls */ }
    const versionText = !view ? "本地阅读诊断尚未就绪。若提示持续，请重新加载本地页面。"
      : !view.runtime ? "本地阅读诊断已加载，当前页面的 Reader 保护仍无法确认。请重新加载本地页面后再验收。"
        : `当前页面已安装 Reader 保护：${view.runtime.version}（修复 ${view.runtime.fixCommit.slice(0, 7)}）`;
    text("progressReaderVersion", versionText);
    let idle = false;
    const articleId = selectedArticle();
    try { idle = visible() && off() && !starting && !checking && !diagnosing && Boolean(view?.runtime && articleId); } catch { /* fail closed */ }
    element("progressReaderBefore").disabled = !idle;
    element("progressReaderAfter").disabled = !idle || !view?.hasBaseline || view.articleId !== articleId;
    if (!visible()) { text("progressReaderResult", "账号尚未就绪，无法确认本地记录；旧基线不可使用。"); return; }
    if (diagnosing) { text("progressReaderResult", "正在只读取样；不保存或清理任何阅读记录…"); return; }
    const reasons = { "no-baseline": "尚未记录当前页面的测试基线；页面重载后须重新记录。",
      "runtime-outdated": "运行代码版本未确认，请重新加载页面。", "not-available": "请保持四个开关关闭，并确认账号和精确测试文章。",
      "reader-busy": "阅读位置可能尚未保存，无法确认；本次不会保存或清理它。", "database-missing": "本地数据空间不存在，未创建或初始化。",
      "database-version": "本地存储结构不匹配，未迁移或修复。", "database-unavailable": "本地存储暂时无法打开。",
      "read-failed": "本地记录读取失败，结果为 UNKNOWN。", "record-invalid": "本地记录结构异常，无法确认。",
      "scope-changed": "账号、数据范围或测试文章变化，基线已失效，请重新记录。",
      "account-changed": "认证状态发生变化，旧基线已失效，请确认账号后重新记录。",
      "article-changed": "测试文章已改变，旧基线已失效。", "document-changed": "页面会话已经离开，旧基线已失效。",
      "unstable-read": "读取期间状态发生变化，无法取得稳定快照。" };
    if (!view || ["empty", "unknown", "invalid"].includes(view.status)) {
      text("progressReaderResult", `${view?.status === "unknown" ? "UNKNOWN：" : ""}${reasons[view?.reason] || reasons["read-failed"]}${
        view?.status === "unknown" ? "\nResume / Furthest / Fence / Desired / Attempt：均无法确认，不能当作不存在。" : ""}`); return;
    }
    const position = s => !s || s.presence === "absent" ? "不存在" :
      s.progress !== undefined ? `${Number((s.progress * 100).toFixed(2))}% · 换行索引 ${s.paragraphIndex}` :
      s.resumeRevision !== undefined ? `保护版本 ${s.resumeRevision} · ${s.action ? "有" : "无"}本地动作` :
      s.localSeq !== undefined ? `本地序号 ${s.localSeq} · 待保存 ${s.pending ? "有" : "无"} / 已确认 ${s.confirmed ? "有" : "无"} / 待核查 ${s.quarantined ? "有" : "无"}` :
      `${s.count} 条 · ${s.statuses.join("、")}`;
    const labels = { unchanged: "未变化", changed: "已变化", "metadata-only": "仅时间元数据变化，非位置变更", unknown: "UNKNOWN" };
    const lines = view.items.map(item => `${item.name}：${item.comparison ? `${labels[item.comparison]}；` : ""}${
      item.before && item.comparison !== "unchanged" ? `${position(item.before)} → ` : ""}${position(item.after)}`);
    text("progressReaderResult", `${view.status === "recorded" ? "已记录测试前基线" : "已比较测试后状态"}（仅当前页面内存）\n文章 ID：${view.articleId}\n基线：${view.baselineAt}\n取样：${view.at}\n${lines.join("\n")}\n仅用于观察，不代表同步启动许可。`);
  }

  async function diagnoseReader(compare) {
    const articleId = selectedArticle();
    if (!articleId || diagnosing || starting || checking || !visible() || !off()) return;
    diagnosing = true; checkControls();
    try {
      const diagnostics = window.LingoFlowProgressDiagnostics;
      await (compare ? diagnostics.compareAfter(articleId, { fromSelection: true }) : diagnostics.recordBefore(articleId, { fromSelection: true }));
    } catch { text("progressReaderResult", "UNKNOWN：本地诊断暂时无法完成，未修改阅读记录。");
    } finally { diagnosing = false; checkControls(); }
  }

  function renderCheck(result) {
    lastCheck = result;
    element("progressTrialCheckResult").hidden = false;
    const summaries = { checking: "正在只读检查；不会启动同步…", matching: "本地与本次云端位置一致",
      absent: "本次查询确认云端暂无进度", "cloud-only": "云端已有位置，本机尚无恢复位置",
      different: "本地与云端位置不同；本次未作更改", blocked: "存在需要处理的状态，请保持暂停",
      unknown: "无法确认同步状态，请保持暂停" };
    text("progressTrialCheckArticle", result.articleId ? `文章 ID：${result.articleId}` : "");
    const position = value => `${Number((value.progress * 100).toFixed(2))}% · 第 ${value.paragraphIndex + 1} 段`;
    text("progressTrialCheckSummary", `${result.historical ? "历史检查结果：" : ""}${summaries[result.status] || summaries.unknown}`);
    text("progressTrialCheckLocal", `本地进度：${result.local?.kind === "resume" ? position(result.local)
      : result.local?.kind === "none" ? "尚无本地保存的恢复位置" : "无法确认（包括尚未保存的阅读移动）"}`);
    text("progressTrialCheckCloud", `${result.historical ? "云端进度（历史查询，不代表当前）" : "云端进度（本次查询）"}：${result.cloud?.kind === "revision"
      ? `${position(result.cloud)} · 版本 ${result.cloud.revision.slice(9)}` : result.cloud?.kind === "absent" ? "明确没有记录" : "无法确认；不使用历史缓存代替"}`);
    const actions = result.actions, notes = [];
    if (actions) {
      if (actions.pending) notes.push("有本地阅读动作尚未保存完成");
      if (actions.quarantined) notes.push("有本地阅读动作待核查");
      if (actions.confirmed === "unsynced") notes.push("有尚未上传的本地阅读位置");
      if (actions.confirmed === "unconfirmed") notes.push("已有阅读动作是否同步尚无法确认");
      if (actions.unknown) notes.push(`${actions.unknown} 条上传结果未知`);
      if (actions.unresolved > actions.unknown) notes.push(`${actions.unresolved - actions.unknown} 条上传准备尚未完成`);
      if (actions.conflicts) notes.push(`${actions.conflicts} 条同步冲突或被拒绝的操作`);
      if (!notes.length) notes.push(actions.confirmed === "covered" ? "保留的阅读记录已验证结算，不会重发" : "检查时未发现已落盘的未完成动作");
    }
    text("progressTrialCheckActions", `未完成上传动作：${actions ? notes.join("；") : "无法确认"}`);
    text("progressTrialCheckTime", result.checkedAt ? `${result.historical ? "上次检查时间" : "检查时间"}：${new Date(result.checkedAt).toLocaleString("zh-CN")}` : "检查时间：尚未完成");
    const reasons = { "check-not-available": "请先保持四项实验功能关闭，并确认测试文章和账号。",
      "reader-unconfirmed": "阅读器可能有尚未保存的位置，暂时无法确认；本次不会保存或清理它。",
      "scope-changed": "账号、文章或阅读状态已变化，请重新检查。", "state-changed": "检查期间本地数据发生变化，请重新检查。",
      "article-changed": "已切换诊断文章，请重新检查。",
      "auth-notification": "认证状态通知使本次检查失效，请重新检查。",
      "article-notification": "文章同步状态通知使本次检查失效，请重新检查。",
      "movement-notification": "阅读保存通知使本次检查失效，请重新检查。",
      "workspace-not-ready": "账号的本地数据空间或文章同步尚未就绪。", "local-state-unconfirmed": "本地阅读或同步记录无法确认。",
      "parent-not-ready": "文章同步或内容核验尚未完成。", "parent-mismatch": "云端进度与当前文章内容不兼容。",
      "inconsistent-cloud-result": "本次云端结果与已验证的历史记录不一致，不能据此判断进度。",
      "read-timeout": "读取云端进度超时，无法确认；没有自动重试。", "invalid-read-response": "云端响应未通过校验，无法确认。",
      "unsynced-local-movement": "本地有尚未上传的位置；本次不会上传、删除或覆盖。",
      "local-base-unconfirmed": "本地阅读位置已保存，但与云端的衔接尚未确认，不能直接上传。",
      "unproven-local-action": "已有阅读动作的来源或状态尚未确认。", "unproven-local-resume": "已有本地位置的来源尚未确认，不会覆盖。",
      "local-action-unresolved": "存在尚未完成或待核查的本地阅读保存。", "attempt-unresolved": "有上传结果或准备尚未完成，不能直接启动。",
      conflict: "存在同步冲突或被拒绝的操作，本次不会处理或覆盖。" };
    text("progressTrialCheckReason", result.historical ? "这是上次检查的内存结果，请重新检查；它不是启动许可。"
      : result.reason ? reasons[result.reason] || "本次检查未能取得可信结果，请保持暂停；没有自动重试。"
      : result.status === "checking" ? "仅读取目标文章的本地状态和云端进度。" : "本次查询结果仅供查看，不是启动许可。");
  }

  function invalidateCheck(reason = "scope-changed") {
    checkGeneration++;
    const hadResult = checking || (lastCheck && !lastCheck.invalidated);
    checking?.abort(); checking = null;
    checkArticleScope = null;
    if (hadResult) renderCheck({ status: "unknown", reason, invalidated: true });
    checkControls();
  }

  function invalidateSelectedArticle() {
    window.LingoFlowProgressDiagnostics?.invalidate("article-changed");
    invalidateCheck("article-changed");
  }

  async function checkStatus() {
    const articleId = selectedArticle();
    if (!articleId || !visible() || starting || checking || diagnosing) return;
    try { if (!off()) return; } catch { renderCheck({ status: "unknown", reason: "check-unavailable" }); return; }
    const epoch = ++checkGeneration, controller = new AbortController();
    checking = controller;
    renderCheck({ status: "checking", articleId }); checkControls();
    const current = () => epoch === checkGeneration && !controller.signal.aborted && visible() && !starting && selectedArticle() === articleId;
    try {
      checkArticleScope = { articleId, context: window.LingoFlowArticleSyncApp?.getResolutionContext() };
      const result = await window.LingoFlowProgressReadApp.inspectForTrial(articleId,
        { isCurrent: current, signal: controller.signal, fromSelection: true });
      if (current()) renderCheck({ ...result, articleId });
    } catch { if (current()) renderCheck({ status: "unknown", articleId, reason: "check-unavailable", checkedAt: new Date().toISOString() }); }
    finally { if (checking === controller) checking = null; checkControls(); }
  }

  // Roll back flags only, never reading data. Keep the crash marker if storage
  // rollback fails: the shared Cloud Service then denies ALL Progress writes.
  function closeFlags() {
    window.LingoFlowProgressSyncCloudService.revokeTrialStart();
    let stopped = true;
    const keys = flags();
    for (const key of [keys[2], keys[1], keys[3], keys[0]]) {
      try { localStorage.setItem(key, "0"); } catch { stopped = false; }
    }
    window.LingoFlowProgressUploadApp.stop(); window.LingoFlowProgressReadApp.stop();
    trialReader?.stop();
    try {
      if (keys.every(key => localStorage.getItem(key) === "0")) localStorage.removeItem(startKey());
      else stopped = false;
    } catch { stopped = false; }
    return stopped;
  }

  async function runStart(epoch) {
    const no = reason => ({ status: "blocked", reason });
    if (!visible()) return no("scope-changed");
    if (!navigator.locks?.request) return no("browser-unavailable");
    return navigator.locks.request("lingoflow:progress-trial-start", { ifAvailable: true }, async lock => {
      if (!lock || epoch !== startGeneration || !visible()) return no("scope-changed");
      if (!off() || localStorage.getItem(startKey()) !== null) return no("pause-required");
      const cloud = window.LingoFlowProgressSyncCloudService, repo = window.LingoFlowSyncStateRepository;
      const articleId = localStorage.getItem(cloud.constants.WRITE_ARTICLE_KEY);
      if (!cloud.configuredArticle(articleId)) return no("white-list");
      const reader = window.LingoFlowProgressReaderState?.capture();
      if (reader?.status !== "ready") return no("reader-busy");
      const app = window.LingoFlowArticleSyncApp, context = app?.getResolutionContext();
      const ownerId = window.LingoFlowSupabaseAuth.getState().user.id;
      const token = crypto.randomUUID(), initialFlags = flags().map(key => localStorage.getItem(key));
      let armed = false, completed = false;
      const stableScope = () => epoch === startGeneration && visible() &&
        window.LingoFlowSupabaseAuth.getState().user.id === ownerId &&
        localStorage.getItem(cloud.constants.WRITE_ARTICLE_KEY) === articleId &&
        app?.getState().status === "active" && app.isResolutionContextCurrent(context);
      const current = () => stableScope() && reader.isCurrent() && localStorage.getItem(startKey()) === token &&
        (armed ? flags().every(key => localStorage.getItem(key) === "1")
          : same(initialFlags, flags().map(key => localStorage.getItem(key))));
      try {
        localStorage.setItem(startKey(), token);
        window.LingoFlowProgressUploadApp.stop();
        const binding = await repo.getWorkspaceBinding();
        if (!current() || binding.status !== "ready" || binding.binding.ownerId !== ownerId ||
            context?.status !== "ready" || context.owner?.ownerId !== ownerId ||
            context.owner?.bindingId !== binding.binding.bindingId) return no("scope-changed");
        const owner = { ownerId, bindingId: binding.binding.bindingId }, args = [ownerId, owner.bindingId, articleId];
        const lifetime = await window.LingoFlowProgressLocalDesired.captureCloudResponseContext(ownerId, owner.bindingId, stableScope);
        if (!current() || !lifetime?.guard?.()) return no("scope-changed");
        const permit = cloud.beginTrialStart({ token, ownerId, articleId, guard: lifetime.guard });
        if (!permit) return no("scope-changed");
        const captured = await window.LingoFlowProgressLocalDesired.captureCloudResponseContext(...args.slice(0, 2), current);
        if (!captured?.guard?.()) return no("scope-changed");
        const [initial, listed, local] = await Promise.all([repo.getProgressCausalSnapshot(...args),
          repo.listProgressCloudAttempts(...args), window.LingoFlowArticleLibrary.getProgressContext(articleId, owner,
            { initialize: false, includeCloudRestore: true })]);
        if (!captured.guard()) return no("scope-changed");
        if (local.status !== "ready" || listed.status !== "ready") return no("state-unavailable");
        const fingerprint = await window.LingoFlowReadingResume.fingerprintContent(local.article.content);
        const preliminary = repo.inspectProgressTrialStart(initial, listed.attempts, local, fingerprint, false);
        if (preliminary.status !== "ready") return preliminary;
        trialReader = window.LingoFlowProgressReadApp.create({ trialReadGuard: captured.guard });
        const read = await trialReader.readNow();
        if (!captured.guard()) return no("scope-changed");
        if (read.status !== "ready" || !read.verifiedArticleIds?.includes(articleId)) return no("cloud-unconfirmed");
        const [snapshot, attempts] = await Promise.all([repo.getProgressCausalSnapshot(...args), repo.listProgressCloudAttempts(...args)]);
        const withoutObservation = value => { const { observation, ...rest } = value; return rest; };
        if (!captured.guard() || !same(withoutObservation(initial), withoutObservation(snapshot)) ||
            attempts.status !== "ready" || !same(listed.attempts, attempts.attempts)) return no("state-changed");
        const result = await repo.activateProgressTrial(...args, { snapshot, attempts: attempts.attempts, local, fingerprint }, captured.guard, () => {
          if (!captured.guard()) return no("scope-changed");
          // Provisional only. The pending marker AND inactive transport permit
          // still forbid sends until both barriers finish and postflight passes.
          const keys = flags();
          for (const key of [keys[0], keys[3], keys[1], keys[2]]) localStorage.setItem(key, "1");
          if (!keys.every(key => localStorage.getItem(key) === "1")) throw new Error("Trial flags unavailable");
          armed = true;
          return { status: "started" };
        });
        if (result.status !== "started") return result;
        // Never accept a provisional "started" across an asynchronous boundary.
        if (!captured.guard() || !lifetime.guard()) return no("scope-changed");
        const [finalBinding, finalLocal, finalSnapshot, finalAttempts] = await Promise.all([
          repo.getWorkspaceBinding(), window.LingoFlowArticleLibrary.getProgressContext(articleId, owner,
            { initialize: false, includeCloudRestore: true }),
          repo.getProgressCausalSnapshot(...args), repo.listProgressCloudAttempts(...args)
        ]);
        if (!captured.guard() || !lifetime.guard() || finalBinding.status !== "ready" ||
            finalBinding.binding.ownerId !== ownerId || finalBinding.binding.bindingId !== owner.bindingId ||
            !same(finalLocal, local) || !same(finalSnapshot, snapshot) || finalAttempts.status !== "ready" ||
            !same(finalAttempts.attempts, attempts.attempts)) return no("state-changed");
        // No await from this final check to the non-transferable write grant.
        // Later reading is allowed, but generation/Auth/parent invalidation is not.
        if (!permit.finalize() || !lifetime.guard() || !stableScope() || !reader.isCurrent()) return no("scope-changed");
        completed = true;
        return { status: "started" };
      } catch { return no("storage-unavailable"); }
      finally {
        trialReader?.stop(); trialReader = null;
        if (!completed && !closeFlags()) return no("storage-unavailable");
      }
    });
  }

  function start() {
    if (starting || checking || diagnosing || !visible()) return;
    invalidateCheck();
    const epoch = ++startGeneration;
    element("progressTrialStart").disabled = true;
    text("progressTrialStatus", "正在检查启动条件…");
    starting = runStart(epoch).catch(() => ({ status: "blocked", reason: "state-unavailable" })).then(async result => {
      starting = null;
      element("progressTrialStart").disabled = !visible() || !off() || !navigator.locks?.request;
      if (!visible()) return;
      if (epoch !== startGeneration) {
        // Preserve the user's pause result, but don't leave a same-owner Auth
        // cancellation looking like an endless environment check.
        if (pausedGeneration !== startGeneration) {
          const canceledAt = startGeneration;
          await refresh();
          if (canceledAt !== startGeneration || !visible()) return;
          text("progressTrialStatus", "需处理：尚未启动");
          text("progressTrialFeedback", messages["scope-changed"]);
        }
        return;
      }
      await refresh();
      if (epoch !== startGeneration || !visible()) return;
      text("progressTrialFeedback", result.status === "started"
        ? "试用已开启。仅同步指定文章之后真实保存的新阅读位置；旧记录未被重发或清除。"
        : messages[result.reason] || "暂时无法安全启动，请保持暂停并重新检查。");
      if (result.status !== "started") text("progressTrialStatus", "需处理：尚未启动");
    });
  }

  function pause() {
    invalidateCheck();
    if (!visible()) return;
    startGeneration++;
    pausedGeneration = startGeneration;
    // Disable sends first. A previously invoked HTTP request cannot be recalled.
    // Never delete attempts: UNKNOWN and already-sent results retain provenance.
    const stopped = closeFlags();
    void refresh();
    text("progressTrialFeedback", stopped
      ? "四项实验功能已关闭，后续同步已暂停。本地进度保留；已发出的请求无法撤回，未确认结果不会重试或清除。"
      : "未能确认所有开关已关闭，请停止试用并检查浏览器存储权限。不要继续阅读测试文章。已发出的请求无法撤回。");
  }

  element("progressTrialPause").addEventListener("click", pause);
  element("progressTrialCheck")?.addEventListener("click", () => { void checkStatus(); });
  element("progressReaderBefore")?.addEventListener("click", () => { void diagnoseReader(false); });
  element("progressReaderAfter")?.addEventListener("click", () => { void diagnoseReader(true); });
  element("progressTrialArticleSelect").addEventListener("change", invalidateSelectedArticle);
  element("progressTrialStart").addEventListener("click", start);
  element("progressTrialChoose").addEventListener("click", async () => {
    if (!visible() || starting || checking || diagnosing) return;
    if (!off() || localStorage.getItem(startKey()) !== null) {
      text("progressTrialFeedback", messages["pause-required"]); return;
    }
    const select = element("progressTrialArticleSelect"), id = select.value;
    if (!id || ![...select.options].some(option => option.value === id)) return;
    invalidateCheck();
    window.LingoFlowProgressDiagnostics?.invalidate("article-changed");
    try {
      // This explicit choice changes ONE exact ID, never a title or pattern.
      localStorage.setItem(window.LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, id);
      window.LingoFlowProgressUploadApp.stop();
      await refresh();
    } catch { text("progressTrialFeedback", messages["storage-unavailable"]); }
  });
  element("progressTrialRefresh").addEventListener("click", () => { void refresh(); });
  const update = () => {
    if (!visible() || element("settingsModal").classList.contains("show")) void refresh();
  };
  window.addEventListener("lingoflow:auth-state", () => {
    // Even same-owner Auth verification can advance the private generation.
    invalidateCheck("auth-notification");
    startGeneration++; trialReader?.stop();
    let managed = Boolean(starting);
    try { managed ||= localStorage.getItem(startKey()) !== null; } catch { managed = true; }
    if (managed) closeFlags();
    update();
  });
  window.addEventListener("lingoflow:article-sync-status", event => {
    let routine = false;
    try {
      const app = window.LingoFlowArticleSyncApp;
      const context = checkArticleScope?.context, state = app?.getState(), detail = event.detail;
      routine = context?.status === "ready" && visible() && off() && localStorage.getItem(startKey()) === null &&
        selectedArticle() === checkArticleScope.articleId && context.owner?.ownerId === window.LingoFlowSupabaseAuth.getState().user.id &&
        detail?.status === "active" && state?.status === "active" && detail.syncStatus === state.syncStatus &&
        ["syncing", "synced"].includes(state.syncStatus) && app.isResolutionContextCurrent(context);
    } catch { /* Unconfirmed scope still invalidates the check. */ }
    // An active poll notification does not prove a Parent change. The in-flight
    // read still compares all durable facts before and after HTTP. refresh()
    // labels an already-completed result as historical until a new check.
    if (!routine) invalidateCheck("article-notification");
    update();
  });
  window.addEventListener("lingoflow:progress-movement-saved", () => { invalidateCheck("movement-notification"); update(); });
  window.addEventListener("storage", event => {
    if (event.storageArea !== localStorage || (event.key !== null &&
        ![...flags(), startKey(), window.LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY].includes(event.key))) return;
    invalidateCheck();
    if (localStorage.getItem(flags()[2]) !== "1") window.LingoFlowProgressUploadApp.stop();
    update();
  });
  window.addEventListener("pagehide", () => { invalidateCheck(); startGeneration++; if (starting) closeFlags(); });
  // Only refresh is public. No writer, retry, forced Resume, or replay API.
  window.LingoFlowProgressTrialUI = Object.freeze({ refresh });
})();
