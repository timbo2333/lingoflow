(function() {
  "use strict";

  const WRITE_FLAG = "lingoflow_progress_create_dev";
  function enabled(ownerId) {
    try { return ownerId === window.LingoFlowProgressReadApp.constants.TEST_OWNER &&
      localStorage.getItem(WRITE_FLAG) === "1"; } catch { return false; }
  }
  function create(options = {}) {
    const inFlight = new Map();
    async function run(articleId, retryAttemptId) {
      const no = reason => ({ status: "not-ready", reason });
      const auth = window.LingoFlowSupabaseAuth, repo = window.LingoFlowSyncStateRepository;
      const flow = window.LingoFlowProgressLocalDesired, articleApp = window.LingoFlowArticleSyncApp;
      const user = auth?.getState();
      if (user?.status !== "authenticated" || !enabled(user.user?.id)) return no("create-feature-disabled");
      if (typeof articleId !== "string" || !articleId.trim()) return no("invalid-article-id");
      const binding = await repo.getWorkspaceBinding();
      if (binding.status !== "ready" || binding.binding.ownerId !== user.user.id) return no("workspace-not-ready");
      const owner = { ownerId: user.user.id, bindingId: binding.binding.bindingId };
      const articleContext = articleApp?.getResolutionContext();
      if (articleApp?.getState().status !== "active" || articleContext?.status !== "ready" ||
          articleContext.owner?.ownerId !== owner.ownerId || articleContext.owner?.bindingId !== owner.bindingId) return no("article-not-ready");
      const allowed = () => enabled(owner.ownerId) && articleApp.isResolutionContextCurrent(articleContext);
      const captured = await flow.captureCloudResponseContext(owner.ownerId, owner.bindingId, allowed);
      if (!captured?.guard?.()) return no("scope-changed");
      const current = captured.guard;
      const listed = await repo.listProgressCloudAttempts(owner.ownerId, owner.bindingId, articleId);
      if (!current() || listed.status !== "ready") return no("attempt-state-unavailable");
      const attempts = listed.attempts;
      let attempt;
      if (retryAttemptId !== null) {
        // Separate explicit receipt replay, never a retry timer or new request.
        attempt = attempts.find(item => item.attemptId === retryAttemptId);
        if (!attempt || attempt.request.expectedState !== "absent") return no("create-attempt-not-found");
        if (attempt.status === "succeeded") return { status: "succeeded", attemptId: attempt.attemptId, idempotent: true };
        if (attempt.status !== "may_have_sent") return no("create-recovery-requires-review");
      } else {
        const unresolved = attempts.find(item => ["awaiting_postflight", "prepared", "may_have_sent", "settlement_attention"].includes(item.status));
        if (unresolved) {
          if (unresolved.request.expectedState !== "absent") return no("another-progress-attempt-unresolved");
          if (["may_have_sent", "settlement_attention"].includes(unresolved.status)) {
            return { status: "unknown", reason: "existing-create-unresolved", attemptId: unresolved.attemptId,
              cloudMutationId: unresolved.cloudMutationId };
          }
          attempt = unresolved;
        } else {
          if (attempts.some(item => ["succeeded", "terminal"].includes(item.status))) return no("prior-create-result-requires-refresh");
          const read = await window.LingoFlowProgressReadApp.readNow();
          if (!current() || read.status !== "ready") return no("trusted-progress-read-required");
          const observed = await repo.getProgressRemoteObservation(owner.ownerId, owner.bindingId, articleId);
          if (!current() || observed.status !== "ready" || observed.diagnostic || observed.observation.kind !== "absent") {
            return no(observed.observation?.kind === "revision" ? "progress-already-exists" : "absence-required");
          }
          const prepared = await flow.prepareFirstCloudCreate(owner.ownerId, owner.bindingId, articleId);
          if (!current()) return no("scope-changed");
          if (prepared.status !== "prepared") return no(prepared.reason || prepared.status);
          attempt = prepared.attempt;
        }
        if (attempt.status === "awaiting_postflight") {
          const recovered = await flow.resumeCloudAttemptPostflight(owner.ownerId, owner.bindingId, articleId, attempt.attemptId);
          if (!current() || recovered.status !== "prepared") return no(recovered.reason || "create-postflight-not-ready");
          attempt = recovered.attempt;
        }
        if (!current()) return no("scope-changed");
        const reserved = await flow.reserveCloudAttemptForDispatch(owner.ownerId, owner.bindingId, articleId, attempt.attemptId);
        if (!current() || reserved.status !== "may_have_sent") return no(reserved.reason || reserved.status);
      }
      if (!current()) return no("scope-changed");
      const dispatch = flow.createCloudDispatcher({ fetchImpl: options.fetchImpl || window.fetch.bind(window),
        deadlineMs: options.deadlineMs, scopeGuard: current });
      const result = await dispatch(owner.ownerId, owner.bindingId, articleId, attempt.attemptId);
      return { ...result, attemptId: attempt.attemptId, cloudMutationId: attempt.cloudMutationId };
    }
    function invoke(articleId, retryAttemptId = null) {
      if (inFlight.has(articleId)) return inFlight.get(articleId);
      const operation = run(articleId, retryAttemptId)
        .catch(() => ({ status: "unknown", reason: "create-unavailable" }))
        .finally(() => inFlight.delete(articleId));
      inFlight.set(articleId, operation);
      return operation;
    }
    // No lifecycle/read/scroll listeners: later scheduling must invoke this
    // entry explicitly. Neither loading this module nor enabling its flag sends.
    return Object.freeze({ createFirstProgress: articleId => invoke(articleId),
      retryFirstProgress: (articleId, attemptId) => typeof attemptId === "string" && attemptId.trim()
        ? invoke(articleId, attemptId) : Promise.resolve({ status: "not-ready", reason: "explicit-attempt-required" }) });
  }
  window.LingoFlowProgressCreateApp = Object.freeze({ ...create(), create, constants: Object.freeze({ WRITE_FLAG }) });
})();
