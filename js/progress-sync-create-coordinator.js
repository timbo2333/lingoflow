(function() {
  "use strict";

  const WRITE_FLAG = "lingoflow_progress_create_dev";
  const AUTO_FLAG = "lingoflow_progress_upload_dev";
  function enabled(ownerId, automatic = false) {
    try { return window.LingoFlowProgressSettings?.developerMode() && ownerId === window.LingoFlowProgressReadApp.constants.TEST_OWNER &&
      localStorage.getItem(automatic ? AUTO_FLAG : WRITE_FLAG) === "1"; } catch { return false; }
  }
  function create(options = {}) {
    const inFlight = new Map();
    async function run(articleId, retryAttemptId, automatic, coalesced = false) {
      const no = reason => ({ status: "not-ready", reason });
      const auth = window.LingoFlowSupabaseAuth, repo = window.LingoFlowSyncStateRepository;
      const flow = window.LingoFlowProgressLocalDesired, articleApp = window.LingoFlowArticleSyncApp;
      const user = auth?.getState();
      const movement = options.movement;
      const product = movement && automatic && window.LingoFlowProgressSettings?.permitForMovement(movement);
      const feature = (ownerId, auto) => movement ? product?.() === true : enabled(ownerId, auto);
      const writeAllowed = () => movement ? product?.() === true : window.LingoFlowProgressSyncCloudService.isArticleWriteAllowed(articleId);
      if (user?.status !== "authenticated" || !feature(user.user?.id, automatic)) return no("create-feature-disabled");
      if (typeof articleId !== "string" || !articleId.trim()) return no("invalid-article-id");
      if (movement && (movement.articleId !== articleId || movement.ownerId !== user.user.id ||
          movement.bindingId !== options.bindingId || !Number.isSafeInteger(movement.localSeq) ||
          movement.localSeq <= 0 || !movement.actionId)) return no("invalid-movement");
      if (!writeAllowed()) return no("article-write-not-allowed");
      const binding = await repo.getWorkspaceBinding();
      if (binding.status !== "ready" || binding.binding.ownerId !== user.user.id) return no("workspace-not-ready");
      const owner = { ownerId: user.user.id, bindingId: binding.binding.bindingId };
      if (options.bindingId && options.bindingId !== owner.bindingId) return no("scope-changed");
      const articleContext = articleApp?.getResolutionContext();
      if (articleApp?.getState().status !== "active" || articleContext?.status !== "ready" ||
          articleContext.owner?.ownerId !== owner.ownerId || articleContext.owner?.bindingId !== owner.bindingId) return no("article-not-ready");
      const allowed = () => feature(owner.ownerId, automatic) && writeAllowed() &&
        (!options.scopeGuard || options.scopeGuard() === true) && articleApp.getState().status === "active" &&
        articleApp.isResolutionContextCurrent(articleContext);
      const captured = await flow.captureCloudResponseContext(owner.ownerId, owner.bindingId, allowed);
      if (!captured?.guard?.()) return no("scope-changed");
      const current = captured.guard;
      const listed = await repo.listProgressCloudAttempts(owner.ownerId, owner.bindingId, articleId);
      if (!current() || listed.status !== "ready") return no("attempt-state-unavailable");
      const attempts = listed.attempts;
      if (automatic && attempts.some(item => item.status === "terminal" && !item.settlement.resolution)) return no("progress-conflict-requires-review");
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
          if (!automatic && unresolved.request.expectedState !== "absent") return no("another-progress-attempt-unresolved");
          if (["may_have_sent", "settlement_attention"].includes(unresolved.status)) {
            return { status: "unknown", reason: "existing-create-unresolved", attemptId: unresolved.attemptId,
              cloudMutationId: unresolved.cloudMutationId };
          }
          if (automatic && !coalesced) {
            const desired = await repo.getProgressDesired(owner.ownerId, owner.bindingId, articleId);
            if (!current()) return no("scope-changed");
            if (desired.status === "ready" && !desired.record?.pending && desired.record?.confirmed &&
                (!movement || desired.record.localSeq === movement.localSeq &&
                  desired.record.confirmed.fence.action?.actionId === movement.actionId) &&
                desired.record.localSeq > unresolved.sourceLocalSeq) {
              // Coalesce only a durably NEVER-sent proposal, never UNKNOWN.
              if (unresolved.status === "prepared") await repo.supersedePreparedProgressCloudAttempt(
                owner.ownerId, owner.bindingId, articleId, unresolved.attemptId);
              else await repo.rejectAwaitingProgressCloudAttempt(owner.ownerId, owner.bindingId,
                articleId, unresolved.attemptId, "newer-confirmed");
              const old = await repo.getProgressCloudAttempt(owner.ownerId, owner.bindingId, articleId, unresolved.attemptId);
              if (current() && old.status === "ready" && ["superseded", "blocked_before_dispatch"].includes(old.attempt.status)) {
                return run(articleId, null, true, true);
              }
            }
          }
          if (movement) return no("progress-prior-action-unresolved");
          attempt = unresolved;
        } else {
          if (!automatic && attempts.some(item => ["succeeded", "terminal"].includes(item.status))) return no("prior-create-result-requires-refresh");
          const read = await window.LingoFlowProgressReadApp.readNow();
          if (!current() || read.status !== "ready" || !read.verifiedArticleIds?.includes(articleId)) return no("trusted-progress-read-required");
          const observed = await repo.getProgressRemoteObservation(owner.ownerId, owner.bindingId, articleId);
          if (!current() || observed.status !== "ready" || observed.diagnostic ||
              !(automatic ? ["absent", "revision"].includes(observed.observation.kind) : observed.observation.kind === "absent")) {
            return no(observed.observation?.kind === "revision" ? "progress-already-exists" : "absence-required");
          }
          if (observed.observation.kind === "absent" && !feature(owner.ownerId, false)) return no("create-feature-disabled");
          const prepared = await (automatic ? flow.prepareAutoCloudAttempt : flow.prepareFirstCloudCreate)(owner.ownerId, owner.bindingId, articleId, movement);
          if (!current()) return no("scope-changed");
          if (prepared.status !== "prepared") return no(prepared.reason || prepared.status);
          attempt = prepared.attempt;
        }
        if (attempt.request.expectedState === "absent" && !feature(owner.ownerId, false)) return no("create-feature-disabled");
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
        deadlineMs: options.deadlineMs, requireCurrentParent: automatic, movement,
        scopeGuard: () => current() && (attempt.request.expectedState !== "absent" || feature(owner.ownerId, false)),
        subscribe: product?.subscribe });
      const result = await dispatch(owner.ownerId, owner.bindingId, articleId, attempt.attemptId);
      return { ...result, attemptId: attempt.attemptId, cloudMutationId: attempt.cloudMutationId };
    }
    function invoke(articleId, retryAttemptId = null, automatic = false) {
      if (inFlight.has(articleId)) return inFlight.get(articleId);
      const operation = run(articleId, retryAttemptId, automatic)
        .catch(() => ({ status: "unknown", reason: "create-unavailable" }))
        .finally(() => inFlight.delete(articleId));
      inFlight.set(articleId, operation);
      return operation;
    }
    // This writer has no listeners/timers. The small scheduler consumes ONLY
    // committed real movements; merely enabling a flag does not send.
    return Object.freeze({ createFirstProgress: articleId => invoke(articleId),
      uploadProgress: articleId => invoke(articleId, null, true),
      retryFirstProgress: (articleId, attemptId) => typeof attemptId === "string" && attemptId.trim()
        ? invoke(articleId, attemptId) : Promise.resolve({ status: "not-ready", reason: "explicit-attempt-required" }) });
  }
  window.LingoFlowProgressCreateApp = Object.freeze({ ...create(), create, constants: Object.freeze({ WRITE_FLAG, AUTO_FLAG }) });
})();
