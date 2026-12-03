(function() {
  "use strict";

  const prefix = "lingoflow_progress_enabled:";
  const element = id => document.getElementById(id);
  const toggle = element("progressSyncEnabled");
  const notice = element("progressSyncArticleNotice");
  let epoch = 0, pending = null, permit = null, unavailable = false, suspended = false, lastScope = null;
  let articleId = null, attention = false, cloudUnavailable = false, inspected = 0, checking = false;
  let resolution = null, feedback = "";
  const localOnly = new Map();
  const invalidators = new Set();
  const movementPermits = new WeakMap();

  function isLocalDevelopment() {
    return location.protocol === "http:" && location.port === "4173" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
  }

  function developerTrialActive(scope) {
    if (!scope || !isLocalDevelopment() || scope.ownerId !== window.LingoFlowProgressReadApp?.constants.TEST_OWNER) return false;
    try {
      const read = window.LingoFlowProgressReadApp.constants;
      const write = window.LingoFlowProgressCreateApp.constants;
      const restore = window.LingoFlowProgressRestoreApp.constants;
      return [read.DEV_FLAG, write.WRITE_FLAG, write.AUTO_FLAG, restore.RESTORE_FLAG]
        .some(key => localStorage.getItem(key) === "1") ||
        localStorage.getItem(window.LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY) !== null;
    } catch { return true; }
  }

  function context() {
    const user = window.LingoFlowSupabaseAuth?.getState();
    const app = window.LingoFlowArticleSyncApp, article = app?.getResolutionContext?.();
    if (user?.status !== "authenticated" || !user.user?.id || article?.status !== "ready" ||
        article.owner?.ownerId !== user.user.id || !article.owner.bindingId) return null;
    return { ...article.owner, app, article, key: prefix + JSON.stringify([user.user.id, article.owner.bindingId]) };
  }

  function preference(scope) {
    try { return scope && localStorage.getItem(scope.key); } catch { return null; }
  }

  function selectedScope() {
    const scope = context();
    if (scope) return scope;
    const user = window.LingoFlowSupabaseAuth?.getState();
    return user?.status === "authenticated" && lastScope?.ownerId === user.user.id ? lastScope : null;
  }

  function current(scope, consent) {
    const now = context();
    return !unavailable && !suspended && navigator.onLine !== false && Boolean(consent) &&
      now?.key === scope.key && now.app === scope.app && now.app.getState().status === "active" &&
      now.app.isResolutionContextCurrent(scope.article) && preference(now) === consent;
  }

  function capture(ownerId, bindingId, target) {
    const issued = permit;
    const guard = () => {
      try { return issued && issued === permit && current(issued.scope, issued.consent) &&
        !localOnly.get(issued.scope.key)?.has(target); } catch { return false; }
    };
    if (!issued || issued.scope.ownerId !== ownerId || (bindingId && issued.scope.bindingId !== bindingId) || !guard()) return null;
    guard.subscribe = invalidate => {
      const entry = { target, invalidate };
      invalidators.add(entry);
      return () => invalidators.delete(entry);
    };
    return guard;
  }

  function render() {
    const authStatus = window.LingoFlowSupabaseAuth?.getState()?.status;
    const loggedIn = authStatus === "authenticated";
    const scope = selectedScope(), requested = Boolean(preference(scope));
    const paused = Boolean(scope && localOnly.get(scope.key)?.has(articleId));
    const active = Boolean(scope && capture(scope.ownerId, scope.bindingId));
    toggle.checked = requested;
    const legacyActive = !requested && developerTrialActive(scope);
    toggle.disabled = !loggedIn || legacyActive || (!context() && !requested);
    element("progressSyncStatus").textContent = authStatus === "authenticating" ? "正在核验"
      : ["paused", "failed"].includes(authStatus) ? "暂时无法同步"
      : !loggedIn ? "已关闭，登录后可开启"
      : legacyActive ? "请先暂停本地试用"
      : !scope ? "暂时无法同步，请先完成账号关联"
      : unavailable || requested && !active && !pending ? "暂时无法同步"
      : !requested ? "已关闭" : !active ? "正在核验"
      : attention || paused ? "当前文章需要处理" : cloudUnavailable ? "暂时无法同步" : "已开启";
    notice.hidden = !articleId || !active || !attention && !paused;
    element("progressSyncArticleMessage").textContent = feedback || (paused
      ? "本页已暂停这篇文章的同步，阅读位置会保存在本机。"
      : "当前文章需要处理。你可以继续阅读，位置会保存在本机。");
    const positions = element("progressSyncComparison");
    const choice = resolution?.status === "ready" ? resolution.choice : null;
    const position = value => (value.progress * 100).toFixed(2) + "%（第 " + (value.paragraphIndex + 1) + " 行）";
    positions.hidden = !choice;
    positions.textContent = choice ? "本机 " + position(choice.checkpoint) + "，云端 " + position(choice.observation.checkpoint) : "";
    for (const [id, show] of [["progressSyncRecover", resolution?.status === "receipt"],
      ["progressSyncKeepLocal", choice && !choice.alreadyApplied], ["progressSyncUseCloud", choice]]) {
      const button = element(id);
      button.hidden = !show;
      button.disabled = checking;
    }
    element("progressSyncRecheck").disabled = checking;
    element("progressSyncLocalOnly").hidden = paused;
    element("progressSyncLocalOnly").disabled = checking;
  }

  // Capture before the local write starts. A notification arriving after
  // consent changes may still save locally, but cannot acquire the new grant.
  function captureMovement(target) {
    const scope = permit?.scope;
    const guard = scope && capture(scope.ownerId, scope.bindingId, target);
    return guard ? movement => {
      if (guard() && movement.ownerId === scope.ownerId && movement.bindingId === scope.bindingId &&
          movement.articleId === target) movementPermits.set(movement, guard);
    } : null;
  }

  function permitForMovement(movement) {
    const guard = movementPermits.get(movement);
    return guard?.() ? guard : null;
  }

  function revoke() {
    epoch++;
    const running = permit || pending;
    permit = null; pending = null; attention = false; cloudUnavailable = false; resolution = null; feedback = "";
    for (const entry of invalidators) entry.invalidate();
    if (running) {
      window.LingoFlowProgressReadApp?.stop();
      window.LingoFlowProgressUploadApp?.stopProduct?.();
    }
  }

  async function inspectArticle() {
    const check = ++inspected, target = articleId, issued = permit;
    if (!target || !issued) return;
    const { ownerId, bindingId } = issued.scope;
    const repo = window.LingoFlowSyncStateRepository;
    try {
      const [snapshot, listed] = await Promise.all([repo.getProgressCausalSnapshot(ownerId, bindingId, target),
        repo.listProgressCloudAttempts(ownerId, bindingId, target)]);
      if (check !== inspected || target !== articleId || issued !== permit) return;
      attention = snapshot.status !== "ready" || listed.status !== "ready" || snapshot.hasConflict ||
        Boolean(snapshot.observationDiagnostic || snapshot.record?.pending || snapshot.record?.quarantined ||
          snapshot.record?.confirmed) ||
        listed.attempts.some(attempt => !["succeeded", "superseded", "blocked_before_dispatch"].includes(attempt.status) &&
          !(attempt.status === "terminal" && attempt.settlement.resolution));
    } catch {
      if (check === inspected && target === articleId && issued === permit) attention = true;
    }
    render();
  }

  function refresh() {
    const scope = context(), consent = preference(scope);
    if (scope) lastScope = scope;
    if (permit && current(permit.scope, permit.consent)) { render(); return; }
    if (pending && current(pending.scope, pending.consent)) { render(); return; }
    if (permit || pending) revoke();
    if (!scope || !current(scope, consent)) { render(); return; }
    const ticket = { scope, consent, epoch };
    pending = ticket;
    const valid = () => ticket.epoch === epoch && current(scope, consent);
    render();
    void (async () => {
      try {
        const auth = await window.LingoFlowSupabaseAuth.getSessionContext();
        const binding = await window.LingoFlowSyncStateRepository.getWorkspaceBinding();
        if (!valid() || auth.status !== "ready" || auth.user?.id !== scope.ownerId ||
            binding.status !== "ready" || binding.binding.ownerId !== scope.ownerId ||
            binding.binding.bindingId !== scope.bindingId) return;
        // A preference only authorizes verification. The permit is scoped to
        // this Document and generation and is never read from storage.
        permit = ticket;
        unavailable = false;
        window.LingoFlowProgressReadApp.requestRead();
        void inspectArticle();
      } catch { /* Keep local reading available until verification succeeds. */ }
      finally {
        if (pending === ticket) { pending = null; render(); }
      }
    })();
  }

  toggle.addEventListener("change", async () => {
    const enabled = toggle.checked, scope = enabled ? context() : selectedScope();
    revoke();
    unavailable = false;
    if (!scope || enabled && developerTrialActive(scope)) { render(); return; }
    const changed = epoch;
    try {
      if (!enabled) localStorage.removeItem(scope.key);
      else {
        const binding = await window.LingoFlowSyncStateRepository.getWorkspaceBinding();
        if (epoch !== changed || context()?.key !== scope.key || !scope.app.isResolutionContextCurrent(scope.article) ||
            binding.status !== "ready" || binding.binding.ownerId !== scope.ownerId ||
            binding.binding.bindingId !== scope.bindingId) return;
        // This unique value only distinguishes separate opt-in decisions so a
        // fast cross-tab off/on cannot revive an old in-memory permit.
        localStorage.setItem(scope.key, crypto.randomUUID());
      }
    } catch { unavailable = true; }
    finally { if (epoch === changed) { if (unavailable) render(); else refresh(); } }
  });

  element("progressSyncLocalOnly").addEventListener("click", () => {
    if (!permit || !articleId) return;
    const key = permit.scope.key;
    if (!localOnly.has(key)) localOnly.set(key, new Set());
    localOnly.get(key).add(articleId);
    resolution = null; feedback = "";
    for (const entry of invalidators) if (entry.target === articleId) entry.invalidate();
    render();
  });

  async function reviewArticle(selected) {
    if (!permit || !articleId || checking) return;
    const target = articleId, scope = permit.scope, reader = window.LingoFlowProgressReaderState?.capture();
    const current = capture(scope.ownerId, scope.bindingId);
    if (!current || reader?.status !== "ready") {
      feedback = "请等本机阅读位置保存后再检查。";
      render();
      return;
    }
    const guard = () => current() && target === articleId && reader.isCurrent();
    guard.subscribe = current.subscribe;
    checking = true;
    const pendingMessage = selected ? "正在处理这篇文章的阅读位置…" : "正在核对本机与云端的位置…";
    feedback = pendingMessage;
    render();
    try {
      const service = window.LingoFlowProgressResolution;
      const owner = { ownerId: scope.ownerId, bindingId: scope.bindingId };
      if (!selected) {
        const result = await service.inspect(owner, target, guard);
        if (!guard()) return;
        resolution = result;
        feedback = result.status === "receipt" ? "上次同步未确认。核验会使用原请求，可能完成那一次同步。"
          : result.status === "ready" ? "本机和云端位置需要确认，请选择要保留的位置。"
          : "暂时无法确认这篇文章的同步结果。你可以继续在本机阅读。";
      } else {
        if (!resolution) return;
        const result = await service.apply(owner, target, resolution, selected, guard);
        if (!guard()) return;
        resolution = null;
        if (["succeeded", "restored"].includes(result.status)) {
          localOnly.get(scope.key)?.delete(target);
          feedback = "";
          await inspectArticle();
          if (result.status === "restored" && guard()) {
            await window.openSavedArticle(target, { fromHistory: true, skipCloudRestore: true });
          }
        } else {
          attention = true;
          feedback = result.status === "changed" || result.status === "terminal"
            ? "阅读位置或云端版本已变化，请重新检查。"
            : "暂时无法确认处理结果，本机阅读记录已保留。";
        }
      }
    }
    finally {
      if (target === articleId && current() && feedback === pendingMessage) {
        resolution = null;
        feedback = "阅读状态已变化，请重新检查。";
      }
      checking = false;
      render();
    }
  }
  element("progressSyncRecheck").addEventListener("click", () => { void reviewArticle(); });
  for (const [id, choice] of [["progressSyncRecover", "receipt"], ["progressSyncKeepLocal", "local"],
    ["progressSyncUseCloud", "cloud"]]) {
    element(id).addEventListener("click", () => { void reviewArticle(choice); });
  }

  window.addEventListener("lingoflow:auth-state", () => { revoke(); refresh(); });
  window.addEventListener("lingoflow:article-sync-status", refresh);
  window.addEventListener("online", refresh);
  window.addEventListener("offline", () => { if (permit || pending) revoke(); render(); });
  window.addEventListener("focus", refresh);
  window.addEventListener("storage", event => {
    if (event.storageArea === localStorage && (event.key === null || event.key === selectedScope()?.key)) { revoke(); refresh(); }
  });
  window.addEventListener("pagehide", () => { suspended = true; revoke(); });
  window.addEventListener("pageshow", () => { suspended = false; refresh(); });
  window.LingoFlowProgressSettings = Object.freeze({
    capture, captureMovement, permitForMovement, refresh,
    developerMode: () => isLocalDevelopment() && !preference(context()),
    optedIn: () => Boolean(preference(context())),
    showArticle(id) {
      articleId = id; attention = false; resolution = null; feedback = "";
      render();
      void inspectArticle();
    },
    reportRead(status) {
      cloudUnavailable = status === "unknown";
      render();
    },
    reportArticle(id, result) {
      if (id !== articleId || !permit) return;
      resolution = null; feedback = "";
      if (["unknown", "terminal", "settlement_attention"].includes(result.status) ||
          ["progress-conflict-requires-review", "progress-prior-action-unresolved", "stale-base",
            "progress-causal-state-changed"].includes(result.reason)) {
        inspected++; attention = true; render();
      } else void inspectArticle();
    }
  });
  refresh();
})();
