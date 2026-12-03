(function() {
  "use strict";

  const MOVEMENT_EVENT = "lingoflow:progress-movement-saved";
  const DEBOUNCE_MS = 750;
  function create(options = {}) {
    const jobs = new Map();
    const delay = Number.isFinite(options.debounceMs) && options.debounceMs >= 0 ? options.debounceMs : DEBOUNCE_MS;
    let generation = 0, installed = false;
    const developerAllowed = (ownerId, articleId) => {
      try {
        const auth = window.LingoFlowSupabaseAuth?.getState();
        return ownerId === window.LingoFlowProgressReadApp.constants.TEST_OWNER &&
          auth?.status === "authenticated" && auth.user?.id === ownerId &&
          window.LingoFlowProgressSyncCloudService.isArticleWriteAllowed(articleId) &&
          localStorage.getItem(window.LingoFlowProgressCreateApp.constants.AUTO_FLAG) === "1";
      } catch { return false; }
    };
    function stop() {
      generation++;
      for (const job of jobs.values()) clearTimeout(job.timer);
      jobs.clear(); // Durable desired/attempts are NEVER deleted.
    }
    function stopProduct() {
      for (const [id, job] of jobs) {
        if (!job.permit) continue;
        clearTimeout(job.timer);
        jobs.delete(id);
      }
    }
    const allowed = job => job.permit ? job.permit() : developerAllowed(job.ownerId, job.articleId);
    function schedule(job) {
      clearTimeout(job.timer);
      if (!job.running) job.timer = setTimeout(() => { void run(job); }, delay);
    }
    async function run(job) {
      job.timer = null;
      if (jobs.get(job.articleId) !== job || !allowed(job)) return;
      const epoch = generation;
      job.running = true; job.dirty = false; job.status = "uploading";
      try {
        const writer = window.LingoFlowProgressCreateApp.create({
          deadlineMs: options.deadlineMs, bindingId: job.bindingId,
          movement: job.permit ? job.movement : undefined,
          scopeGuard: () => generation === epoch && jobs.get(job.articleId) === job && allowed(job)
        });
        job.result = await writer.uploadProgress(job.articleId);
      } catch { job.result = { status: "unknown", reason: "upload-unavailable" }; }
      finally {
        job.running = false;
        if (generation === epoch && jobs.get(job.articleId) === job) {
          job.status = job.result.status;
          if (job.permit && allowed(job)) window.LingoFlowProgressSettings?.reportArticle(job.articleId, job.result);
          // Drain only a NEW committed movement: after success, or a known
          // pre-send local coalescing race. The writer rechecks durable state;
          // UNKNOWN/network/conflict never schedules its own retry.
          const localAdvance = job.result.status === "not-ready" &&
            ["stale-fence", "newer-confirmed", "local-postflight-changed", "local-preflight-changed",
              "local-revalidation-changed", "pending-movement"].includes(job.result.reason);
          if (job.dirty && (job.result.status === "succeeded" || localAdvance) && allowed(job)) schedule(job);
        }
      }
    }
    function onMovement(event) {
      const fact = event.detail;
      if (!fact || typeof fact.articleId !== "string" ||
          typeof fact.bindingId !== "string" || !Number.isSafeInteger(fact.localSeq) ||
          fact.localSeq <= 0 || typeof fact.actionId !== "string") return;
      const permit = window.LingoFlowProgressSettings?.permitForMovement(fact);
      if (!permit && !developerAllowed(fact.ownerId, fact.articleId)) return;
      let job = jobs.get(fact.articleId);
      if (job && (job.ownerId !== fact.ownerId || job.bindingId !== fact.bindingId || !allowed(job) ||
          Boolean(job.permit) !== Boolean(permit))) {
        clearTimeout(job.timer); jobs.delete(fact.articleId); job = null;
      }
      if (job && fact.localSeq <= job.localSeq) return;
      if (!job) {
        job = { articleId: fact.articleId, ownerId: fact.ownerId, bindingId: fact.bindingId,
          permit, running: false, timer: null, status: "queued", result: null };
        jobs.set(fact.articleId, job);
      }
      job.localSeq = fact.localSeq; job.dirty = true;
      if (permit) job.movement = fact;
      schedule(job);
    }
    function install() {
      if (installed) return;
      installed = true;
      window.addEventListener(MOVEMENT_EVENT, onMovement);
      window.addEventListener("lingoflow:auth-state", stop);
      window.addEventListener("lingoflow:article-sync-status", onArticleState);
      window.addEventListener("pagehide", stop);
    }
    function onArticleState(event) { if (event.detail?.status !== "active") stop(); }
    function dispose() {
      stop(); installed = false;
      window.removeEventListener(MOVEMENT_EVENT, onMovement);
      window.removeEventListener("lingoflow:auth-state", stop);
      window.removeEventListener("lingoflow:article-sync-status", onArticleState);
      window.removeEventListener("pagehide", stop);
    }
    const getState = articleId => {
      const job = jobs.get(articleId);
      return job ? { status: job.status, running: job.running, queued: Boolean(job.timer),
        result: job.result && { ...job.result } } : { status: "inactive" };
    };
    return Object.freeze({ install, dispose, stop, stopProduct, getState });
  }
  const app = create();
  app.install();
  window.LingoFlowProgressUploadApp = Object.freeze({ ...app, create,
    constants: Object.freeze({ MOVEMENT_EVENT, DEBOUNCE_MS }) });
})();
