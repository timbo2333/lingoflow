(function() {
  "use strict";
  const RESTORE_FLAG = "lingoflow_progress_restore_dev";
  const LOCAL_BUDGET_MS = 250;
  const enabled = ownerId => {
    try { return window.LingoFlowProgressSettings?.developerMode() && ownerId === window.LingoFlowProgressReadApp.constants.TEST_OWNER &&
      localStorage.getItem(RESTORE_FLAG) === "1"; } catch { return false; }
  };
  function create(options = {}) {
    async function restoreForOpen(articleId, reader = {}) {
      const no = reason => ({ status: "skipped", reason });
      const auth = window.LingoFlowSupabaseAuth, repo = window.LingoFlowSyncStateRepository;
      const flow = window.LingoFlowProgressLocalDesired, articleApp = window.LingoFlowArticleSyncApp;
      const user = auth?.getState();
      const product = window.LingoFlowProgressSettings?.capture(user?.user?.id, null, articleId);
      const enabledForOpen = () => product ? product() : enabled(user?.user?.id);
      if (user?.status !== "authenticated" || !enabledForOpen()) return no("restore-feature-disabled");
      if (typeof reader.isCurrent !== "function" || !reader.isCurrent() || reader.signal?.aborted) return no("reader-changed");
      let invalid = false, finished = false, timer;
      const subscribers = new Set();
      const cancel = () => { invalid = true; for (const fn of subscribers) fn(); };
      reader.signal?.addEventListener("abort", cancel, { once: true });
      window.addEventListener("pagehide", cancel, { once: true });
      const callGuard = () => !invalid && !finished && !reader.signal?.aborted && reader.isCurrent() && enabledForOpen();
      callGuard.subscribe = fn => { subscribers.add(fn); return () => subscribers.delete(fn); };
      const budget = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : LOCAL_BUDGET_MS;
      const expired = new Promise(resolve => { timer = setTimeout(() => {
        cancel(); resolve(no("local-restore-timeout"));
      }, budget); });
      const operation = (async () => {
        const binding = await repo.getWorkspaceBinding();
        if (!callGuard() || binding.status !== "ready" || binding.binding.ownerId !== user.user.id ||
            (product && !window.LingoFlowProgressSettings.capture(user.user.id, binding.binding.bindingId, articleId))) return no("workspace-not-ready");
        const owner = { ownerId: user.user.id, bindingId: binding.binding.bindingId };
        const context = articleApp?.getResolutionContext();
        if (articleApp?.getState().status !== "active" || context?.status !== "ready" ||
            context.owner?.ownerId !== owner.ownerId || context.owner?.bindingId !== owner.bindingId) return no("article-not-ready");
        const allowed = () => callGuard() && articleApp.getState().status === "active" && articleApp.isResolutionContextCurrent(context);
        allowed.subscribe = callGuard.subscribe;
        const captured = await flow.captureCloudResponseContext(owner.ownerId, owner.bindingId, allowed);
        if (!captured?.guard?.()) return no("scope-changed");
        return repo.restoreProgressResume(owner.ownerId, owner.bindingId, articleId, captured.guard);
      })().catch(() => no("restore-unavailable"));
      const unsubscribe = product?.subscribe(cancel);
      try { return await Promise.race([operation, expired]); }
      finally {
        clearTimeout(timer); cancel(); finished = true;
        unsubscribe?.();
        reader.signal?.removeEventListener("abort", cancel);
        window.removeEventListener("pagehide", cancel);
        // Conservative late-result policy: fetch for NEXT open only. This
        // never waits for HTTP or scrolls an already active reading session.
        if (!reader.signal?.aborted && reader.isCurrent() && enabledForOpen() &&
            auth.getState()?.status === "authenticated" && auth.getState().user?.id === user.user.id) {
          void window.LingoFlowProgressReadApp.readNow().catch(() => {});
        }
      }
    }
    return Object.freeze({ restoreForOpen });
  }
  window.LingoFlowProgressRestoreApp = Object.freeze({ ...create(), create,
    constants: Object.freeze({ RESTORE_FLAG, LOCAL_BUDGET_MS }) });
})();
