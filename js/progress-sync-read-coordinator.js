(function() {
  "use strict";

  const DEV_FLAG = "lingoflow_progress_read_dev";
  const TEST_OWNER = "db4f9c1c-4563-47a9-8649-150a4fb87a6a";
  const PAGES_PER_BATCH = 20;
  const SCAN_BUDGET_MS = 120_000;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ordinal = value => BigInt(value.slice(value.indexOf(":") + 1));
  function enabled(ownerId) {
    try { return window.LingoFlowProgressSettings?.developerMode() &&
      ownerId === TEST_OWNER && localStorage.getItem(DEV_FLAG) === "1"; }
    catch { return false; }
  }

  // Shared validated scan. This capability has no repository or persistence.
  async function scanRemote(cloud, owner, guard, signal) {
    const rows = new Map(), cursors = new Set();
    const deadline = performance.now() + SCAN_BUDGET_MS;
    let pages = 0;
    const interrupted = () => !guard() || signal?.aborted ? { status: "discarded" }
      : performance.now() >= deadline ? { status: "unknown", reason: "scan-budget-exhausted" } : null;
    let afterId = null, highWater = null;
    while (true) {
      const stopped = interrupted();
      if (stopped) return stopped;
      const result = await cloud.inventory(owner, afterId, highWater, guard, signal);
      const expired = interrupted();
      if (expired) return expired;
      if (result.status !== "ready") return { status: "unknown", reason: result.reason };
      highWater = result.highWaterCursor;
      for (const row of result.rows) {
        if (rows.has(row.articleId) || cursors.has(row.cursor)) return { status: "unknown", reason: "duplicate-inventory-row" };
        rows.set(row.articleId, row); cursors.add(row.cursor);
      }
      if (!result.hasMore) break;
      afterId = result.nextArticleId;
      // Continue at the same cursor/high-water after giving input and scope
      // changes a turn. No partial scan is ever published as an observation.
      if (++pages % PAGES_PER_BATCH === 0) await new Promise(resolve => setTimeout(resolve, 0));
    }
    let through = highWater;
    while (true) {
      const stopped = interrupted();
      if (stopped) return stopped;
      const result = await cloud.pull(owner, through, guard, signal);
      const expired = interrupted();
      if (expired) return expired;
      if (result.status !== "ready") return { status: "unknown", reason: result.reason };
      for (const row of result.changes) {
        const previous = rows.get(row.articleId);
        if (previous && ordinal(row.revision) <= ordinal(previous.revision)) return { status: "unknown", reason: "non-monotonic-progress" };
        rows.set(row.articleId, row);
      }
      through = result.nextCursor;
      if (!result.hasMore) return { status: "ready", rows, highWater, through };
      if (++pages % PAGES_PER_BATCH === 0) await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  function selectedDiagnosticArticleId() {
    return document.getElementById("progressTrialArticleSelect")?.selectedOptions[0]?.value || null;
  }

  // Explicit diagnostic read, not the observation-publishing coordinator.
  // All local APIs below are readonly; return only in-memory summaries, never
  // an upload/start permission, a raw record, credential, or Article content.
  async function inspectForTrial(articleId, { isCurrent = () => true, signal, fromSelection = false } = {}) {
    const unknown = reason => ({ status: "unknown", reason, checkedAt: new Date().toISOString() });
    try {
      const auth = window.LingoFlowSupabaseAuth, repo = window.LingoFlowSyncStateRepository;
      const library = window.LingoFlowArticleLibrary, app = window.LingoFlowArticleSyncApp;
      const service = window.LingoFlowProgressSyncCloudService, causal = window.LingoFlowProgressCausalState;
      const resume = window.LingoFlowReadingResume, ownerId = auth?.getState()?.user?.id;
      const permitted = () => articleId && !signal?.aborted && isCurrent() === true &&
        !window.LingoFlowProgressSettings?.optedIn() && auth.getState()?.status === "authenticated" &&
        auth.getState()?.user?.id === TEST_OWNER && ownerId === TEST_OWNER && location.protocol === "http:" &&
        location.port === "4173" && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
        [DEV_FLAG, window.LingoFlowProgressCreateApp.constants.WRITE_FLAG, window.LingoFlowProgressCreateApp.constants.AUTO_FLAG,
          window.LingoFlowProgressRestoreApp.constants.RESTORE_FLAG].every(key => localStorage.getItem(key) !== "1") &&
        localStorage.getItem(service.constants.TRIAL_START_KEY) === null &&
        (fromSelection ? selectedDiagnosticArticleId() === articleId : service.configuredArticle(articleId));
      if (!permitted()) return unknown("check-not-available");
      const binding = await repo.getWorkspaceBinding(), context = app?.getResolutionContext();
      if (binding.status !== "ready" || binding.binding.ownerId !== ownerId || context?.status !== "ready" ||
          app.getState().status !== "active" || context.owner?.ownerId !== ownerId ||
          context.owner?.bindingId !== binding.binding.bindingId) return unknown("workspace-not-ready");
      const owner = { ownerId, bindingId: binding.binding.bindingId }, args = [ownerId, owner.bindingId, articleId];
      const reader = window.LingoFlowProgressReaderState?.capture();
      if (reader?.status !== "ready" || typeof reader.isCurrent !== "function" || !reader.isCurrent()) return unknown("reader-unconfirmed");
      const allowed = () => permitted() && reader.isCurrent() && app.getState().status === "active" && app.isResolutionContextCurrent(context);
      const captured = await window.LingoFlowProgressLocalDesired.captureCloudResponseContext(ownerId, owner.bindingId, allowed);
      if (!captured?.guard?.()) return unknown("scope-changed");
      const facts = async () => {
        const [snapshot, listed, local, currentBinding] = await Promise.all([repo.getProgressCausalSnapshot(...args),
          repo.listProgressCloudAttempts(...args), library.getProgressContext(articleId, owner, { initialize: false, includeCloudRestore: true }),
          repo.getWorkspaceBinding()]);
        return { snapshot, listed, local, binding: currentBinding };
      };
      const before = await facts(), { snapshot, listed, local } = before;
      if (!captured.guard() || snapshot.status !== "ready" || listed.status !== "ready" || local.status !== "ready" ||
          local.scope?.ownerId !== ownerId || local.scope?.bindingId !== owner.bindingId || before.binding.status !== "ready" ||
          before.binding.binding.ownerId !== ownerId || before.binding.binding.bindingId !== owner.bindingId) return unknown("local-state-unconfirmed");
      const fingerprint = await resume.fingerprintContent(local.article.content), parent = causal.trustedParent(snapshot.sidecar);
      if (!captured.guard()) return unknown("scope-changed");
      const checkpoint = resume.normalizeCheckpoint(local.article.reading?.resume);
      const localSummary = checkpoint?.contentFingerprint === fingerprint
        ? { kind: "resume", progress: checkpoint.progress, paragraphIndex: checkpoint.paragraphIndex }
        : local.article.reading?.resume == null ? { kind: "none" } : { kind: "unknown" };
      const actions = { pending: Boolean(snapshot.record?.pending), quarantined: Boolean(snapshot.record?.quarantined),
        confirmed: snapshot.record?.confirmed ? "unconfirmed" : "none",
        unresolved: listed.attempts.filter(item => !["succeeded", "superseded", "blocked_before_dispatch", "terminal"].includes(item.status) ||
          (item.status === "succeeded" && item.settlement.localCoverageAtSettlement === "unknown")).length,
        unknown: listed.attempts.filter(item => ["may_have_sent", "settlement_attention"].includes(item.status) ||
          (item.status === "succeeded" && item.settlement.localCoverageAtSettlement === "unknown")).length,
        conflicts: listed.attempts.filter(item => item.status === "terminal").length + Number(snapshot.hasConflict) };
      if (!parent || parent.lifecycle !== "active" || local.article.deletedAt || parent.contentFingerprint !== fingerprint ||
          !snapshot.bootstrapSafe || snapshot.hasMutation || snapshot.hasConflict || snapshot.observationDiagnostic ||
          window.LingoFlowArticleSyncSize.validateArticleCloudSyncSize(local.article).status !== "valid") {
        return { ...unknown(actions.conflicts ? "conflict" : "parent-not-ready"), local: localSummary, actions };
      }
      const cloud = service.createReader({ auth, fetchImpl: window.fetch.bind(window) });
      const scan = await scanRemote(cloud, owner, captured.guard, signal);
      if (!captured.guard()) return unknown("scope-changed");
      const after = await facts();
      if (!captured.guard() || !same(before, after)) return unknown("state-changed");
      if (scan.status !== "ready") return { ...unknown(scan.reason || "scope-changed"), local: localSummary, actions };
      const row = scan.rows.get(articleId);
      if (row && (row.parentReadingEpoch !== parent.readingEpoch || row.contentFingerprint !== fingerprint)) {
        return { ...unknown("parent-mismatch"), local: localSummary, actions };
      }
      const observation = row ? { kind: "revision", revision: row.revision, cursor: row.cursor,
        parentReadingEpoch: row.parentReadingEpoch, contentFingerprint: row.contentFingerprint,
        checkpoint: { progress: row.progress, paragraphIndex: row.paragraphIndex } }
        : { kind: "absent", evidence: { kind: "completed-inventory-catchup", highWaterCursor: scan.highWater, throughCursor: scan.through } };
      if (!["write", "unchanged"].includes(causal.observationDecision(snapshot.observation, observation))) {
        return { ...unknown("inconsistent-cloud-result"), local: localSummary, actions };
      }
      const coverage = { status: "ready", articleId, scope: local.scope, fence: local.fence, checkpoint, fingerprint, active: true };
      const judgment = repo.inspectProgressTrialStart({ ...snapshot, observation }, listed.attempts, local, fingerprint);
      const confirmed = snapshot.record?.confirmed;
      const provenMovement = confirmed && checkpoint && same(confirmed.checkpoint, checkpoint) && same(confirmed.fence, local.fence) &&
        local.fence.action?.ownerId === ownerId && local.fence.action?.bindingId === owner.bindingId &&
        local.fence.action?.scopeToken === local.scope.scopeToken && checkpoint.contentFingerprint === fingerprint;
      if (snapshot.record?.confirmed) {
        actions.confirmed = listed.attempts.some(attempt => attempt.status === "succeeded" &&
          window.LingoFlowProgressCloudResult.evaluateCoverage({ attempt: { ...attempt, result: attempt.settlement.result },
            desired: snapshot.record, observation, parent, local: coverage }) === "covered") ? "covered"
          : provenMovement ? "unsynced" : "unconfirmed";
      }
      const equal = row && checkpoint && checkpoint.progress === row.progress && checkpoint.paragraphIndex === row.paragraphIndex;
      return { status: judgment.status !== "ready" ? "blocked" : equal ? "matching" : !row ? "absent"
        : !checkpoint ? "cloud-only" : "different", reason: provenMovement && judgment.reason === "unproven-local-action"
          ? "local-base-unconfirmed" : judgment.reason || null,
        local: localSummary, cloud: row ? { kind: "revision", revision: row.revision,
          progress: row.progress, paragraphIndex: row.paragraphIndex } : { kind: "absent" }, actions,
        checkedAt: new Date().toISOString() };
    } catch { return unknown("check-unavailable"); }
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
      const product = !options.trialReadGuard && window.LingoFlowProgressSettings?.capture(user?.user?.id);
      const enabledForRun = () => product ? product() : allowed(user?.user?.id);
      if (user?.status !== "authenticated" || !enabledForRun()) {
        return setState({ status: "inactive", reason: "feature-disabled" });
      }
      const binding = await repo.getWorkspaceBinding();
      if (generation !== epoch || !enabledForRun() || binding.status !== "ready" || binding.binding.ownerId !== user.user.id ||
          (product && !window.LingoFlowProgressSettings.capture(user.user.id, binding.binding.bindingId))) {
        return setState({ status: "deferred", reason: "workspace-not-ready" });
      }
      const owner = { ownerId: user.user.id, bindingId: binding.binding.bindingId };
      const articleContext = articleApp?.getResolutionContext();
      if (articleApp?.getState().status !== "active" || articleContext?.status !== "ready" ||
          !same(articleContext.owner, owner)) return setState({ status: "deferred", reason: "article-not-ready" });
      const aborter = new AbortController();
      controller = aborter;
      const guard = () => generation === epoch && !aborter.signal.aborted && enabledForRun() &&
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
      const scan = await scanRemote(cloud, owner, guard, aborter.signal);
      if (guard() && product) window.LingoFlowProgressSettings.reportRead(scan.status);
      if (scan.status !== "ready") return scan.status === "discarded" ? scan : setState({ status: "unknown", reason: scan.reason });
      const { rows, highWater, through } = scan;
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
        requestRead();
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
    function requestRead() {
      if (inFlight) foregroundQueued = true;
      else void readNow();
    }
    async function readFresh(guard) {
      if (inFlight) await inFlight;
      return guard() ? readNow() : { status: "discarded" };
    }
    return Object.freeze({ readNow, readFresh, requestRead, getState, stop, installLifecycle });
  }
  const app = create();
  app.installLifecycle();
  window.LingoFlowProgressReadApp = Object.freeze({ ...app, create, inspectForTrial, selectedDiagnosticArticleId,
    constants: Object.freeze({ DEV_FLAG, TEST_OWNER }) });
})();
