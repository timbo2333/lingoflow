(function() {
  "use strict";

  const DEV_FLAG = "lingoflow_progress_read_dev";
  const TEST_OWNER = "db4f9c1c-4563-47a9-8649-150a4fb87a6a";
  const MAX_PAGES = 20;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ordinal = value => BigInt(value.slice(value.indexOf(":") + 1));
  function enabled(ownerId) {
    try { return ownerId === TEST_OWNER && localStorage.getItem(DEV_FLAG) === "1"; }
    catch { return false; }
  }

  function create(options = {}) {
    let generation = 0, inFlight = null, controller = null, installed = false, foregroundQueued = false;
    let state = { status: "inactive", reason: "feature-disabled" };
    const getState = () => ({ ...state });
    const setState = next => { state = next; return getState(); };
    function stop() { generation++; foregroundQueued = false; controller?.abort(); }
    // Explicit settings-button read while all four experiment flags stay OFF.
    // Still uses real Auth/RLS and the same response/parent validation.
    const allowed = ownerId => typeof options.trialReadGuard !== "function" ? enabled(ownerId) : (ownerId === TEST_OWNER &&
      location.protocol === "http:" && location.port === "4173" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
      options.trialReadGuard() === true);

    async function run() {
      const epoch = generation;
      const auth = options.auth || window.LingoFlowSupabaseAuth;
      const repo = options.repository || window.LingoFlowSyncStateRepository;
      const library = options.library || window.LingoFlowArticleLibrary;
      const articleApp = options.articleApp || window.LingoFlowArticleSyncApp;
      const causal = window.LingoFlowProgressCausalState;
      const user = auth?.getState();
      if (user?.status !== "authenticated" || !allowed(user.user?.id)) {
        return setState({ status: "inactive", reason: "feature-disabled" });
      }
      const binding = await repo.getWorkspaceBinding();
      if (generation !== epoch || binding.status !== "ready" || binding.binding.ownerId !== user.user.id) {
        return setState({ status: "deferred", reason: "workspace-not-ready" });
      }
      const owner = { ownerId: user.user.id, bindingId: binding.binding.bindingId };
      const articleContext = articleApp?.getResolutionContext();
      if (articleApp?.getState().status !== "active" || articleContext?.status !== "ready" ||
          !same(articleContext.owner, owner)) return setState({ status: "deferred", reason: "article-not-ready" });
      const aborter = new AbortController();
      controller = aborter;
      const guard = () => generation === epoch && !aborter.signal.aborted && allowed(owner.ownerId) &&
        auth.getState()?.status === "authenticated" && auth.getState()?.user?.id === owner.ownerId &&
        articleApp.isResolutionContextCurrent(articleContext);
      guard.subscribe = invalidate => {
        aborter.signal.addEventListener("abort", invalidate);
        return () => aborter.signal.removeEventListener("abort", invalidate);
      };
      const targets = [];
      // Read LibraryDB only. Do not initialize a reading scope/fence, Resume,
      // desired, or an Article mutation merely because a read is enabled.
      for (const article of await library.listArticles()) {
        if (!guard()) return { status: "discarded" };
        if (article.deletedAt || window.LingoFlowArticleSyncSize.validateArticleCloudSyncSize(article).status !== "valid") continue;
        const snapshot = await repo.getProgressCausalSnapshot(owner.ownerId, owner.bindingId, article.id);
        const parent = causal.trustedParent(snapshot.sidecar);
        if (snapshot.status !== "ready" || !parent || parent.lifecycle !== "active" ||
            !snapshot.bootstrapSafe || snapshot.hasConflict || snapshot.hasMutation || snapshot.observationDiagnostic) continue;
        if (await window.LingoFlowReadingResume.fingerprintContent(article.content) !== parent.contentFingerprint) continue;
        targets.push({ article, parent });
      }
      if (!guard()) return { status: "discarded" };
      if (!targets.length) return setState({ status: "deferred", reason: "no-safe-parent" });
      const cloud = options.cloud || window.LingoFlowProgressSyncCloudService.createReader({
        auth, fetchImpl: window.fetch.bind(window), timeoutMs: options.timeoutMs
      });
      setState({ status: "reading" });
      const rows = new Map(), cursors = new Set();
      let afterId = null, highWater = null, inventoryComplete = false;
      for (let page = 0; page < MAX_PAGES; page++) {
        if (!guard()) return { status: "discarded" };
        const result = await cloud.inventory(owner, afterId, highWater, guard, aborter.signal);
        if (!guard()) return { status: "discarded" };
        if (result.status !== "ready") return setState({ status: "unknown", reason: result.reason });
        highWater = result.highWaterCursor;
        for (const row of result.rows) {
          if (rows.has(row.articleId) || cursors.has(row.cursor)) return setState({ status: "unknown", reason: "duplicate-inventory-row" });
          rows.set(row.articleId, row); cursors.add(row.cursor);
        }
        if (!result.hasMore) { inventoryComplete = true; break; }
        afterId = result.nextArticleId;
      }
      if (!inventoryComplete) return setState({ status: "unknown", reason: "inventory-page-limit" });
      let through = highWater, caughtUp = false;
      for (let page = 0; page < MAX_PAGES; page++) {
        if (!guard()) return { status: "discarded" };
        const result = await cloud.pull(owner, through, guard, aborter.signal);
        if (!guard()) return { status: "discarded" };
        if (result.status !== "ready") return setState({ status: "unknown", reason: result.reason });
        for (const row of result.changes) {
          const previous = rows.get(row.articleId);
          if (previous && ordinal(row.revision) <= ordinal(previous.revision)) {
            return setState({ status: "unknown", reason: "non-monotonic-progress" });
          }
          rows.set(row.articleId, row);
        }
        through = result.nextCursor;
        if (!result.hasMore) { caughtUp = true; break; }
      }
      if (!caughtUp) return setState({ status: "unknown", reason: "pull-page-limit" });
      let recorded = 0, skipped = 0;
      const verifiedArticleIds = [];
      // Publish only a completed scan. Errors/partial pages cannot manufacture
      // absence. Each write revalidates the captured parent + binding in SyncDB.
      for (const { article, parent } of targets) {
        if (!guard()) return { status: "discarded" };
        const current = await library.getArticle(article.id);
        if (!current || current.deletedAt || current.content !== article.content) { skipped++; continue; }
        const row = rows.get(article.id);
        if (row && (row.parentReadingEpoch !== parent.readingEpoch || row.contentFingerprint !== parent.contentFingerprint)) {
          skipped++; continue;
        }
        const observation = row ? { kind: "revision", revision: row.revision, cursor: row.cursor,
          parentReadingEpoch: row.parentReadingEpoch, contentFingerprint: row.contentFingerprint,
          checkpoint: { progress: row.progress, paragraphIndex: row.paragraphIndex } }
          : { kind: "absent", evidence: { kind: "completed-inventory-catchup", highWaterCursor: highWater, throughCursor: through } };
        const result = await repo.recordProgressRemoteObservation(owner.ownerId, owner.bindingId,
          article.id, observation, guard, parent);
        if (!guard()) return { status: "discarded" };
        if (["recorded", "unchanged"].includes(result.status)) {
          recorded++; verifiedArticleIds.push(article.id);
        } else skipped++;
      }
      // A complete scan can still skip one unsafe target. Writers must not
      // mistake an older cached observation for THIS read's verified evidence.
      return setState({ status: "ready", recorded, skipped, verifiedArticleIds: Object.freeze(verifiedArticleIds) });
    }

    function readNow() {
      if (inFlight) return inFlight;
      inFlight = run().catch(() => setState({ status: "unknown", reason: "read-unavailable" }))
        .then(result => result.status === "discarded" ? setState({ status: "deferred", reason: "scope-changed" }) : result)
        .finally(() => {
          inFlight = null; controller = null;
          // A new lifecycle notification can arrive while an old generation is
          // unwinding. Coalesce that notification; never retry a network error.
          if (foregroundQueued) {
            foregroundQueued = false;
            queueMicrotask(() => { void readNow(); });
          }
        });
      return inFlight;
    }
    function installLifecycle() {
      if (installed) return;
      installed = true;
      const foreground = () => {
        if (document.visibilityState !== "visible") return;
        if (inFlight) foregroundQueued = true;
        else void readNow();
      };
      window.addEventListener("lingoflow:auth-state", () => { stop(); foreground(); });
      window.addEventListener("lingoflow:article-sync-status", event => {
        if (event.detail?.status === "active" && event.detail.syncStatus === "synced") foreground();
        else stop();
      });
      window.addEventListener("online", foreground);
      window.addEventListener("focus", foreground);
      document.addEventListener("visibilitychange", foreground);
      window.addEventListener("pagehide", stop);
      if (document.readyState === "complete") foreground();
      else window.addEventListener("load", foreground, { once: true });
    }
    return Object.freeze({ readNow, getState, stop, installLifecycle });
  }
  const app = create();
  app.installLifecycle();
  window.LingoFlowProgressReadApp = Object.freeze({ ...app, create,
    constants: Object.freeze({ DEV_FLAG, TEST_OWNER, MAX_PAGES }) });
})();
