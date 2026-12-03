(function() {
  "use strict";

  const VERSION = "reader-passive-input-v1";
  const GROUPS = ["Resume", "Furthest", "Fence", "Desired", "Attempt"];
  const TIME_KEYS = new Set(["updatedAt", "createdAt", "lastReadAt", "serverUpdatedAt"]);
  const same = (a, b) => canonical(a) === canonical(b);
  let baseline = null, epoch = 0, busy = false;
  let view = { status: "empty", reason: "no-baseline" };
  const copy = value => JSON.parse(JSON.stringify(value));
  function canonical(value, semantic = false) {
    if (Array.isArray(value)) return `[${value.map(item => canonical(item, semantic)).join(",")}]`;
    if (value && typeof value === "object") return `{${Object.keys(value).sort()
      .filter(key => !semantic || !TIME_KEYS.has(key))
      .map(key => `${JSON.stringify(key)}:${canonical(value[key], semantic)}`).join(",")}}`;
    return JSON.stringify(value);
  }
  function runtime() {
    const info = window.LingoFlowReaderRuntime;
    return info?.version === VERSION && info.fixCommit === "69217a1b991e75f6a6c5291197fcda956ab64465" &&
      typeof info.documentId === "string" ? info : null;
  }
  function allowed(articleId, fromSelection) {
    try {
      const auth = window.LingoFlowSupabaseAuth?.getState(), service = window.LingoFlowProgressSyncCloudService;
      return Boolean(articleId) && !window.LingoFlowProgressSettings?.optedIn() &&
        location.protocol === "http:" && location.port === "4173" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
        auth?.status === "authenticated" && auth.user?.id === window.LingoFlowProgressReadApp.constants.TEST_OWNER &&
        (fromSelection ? window.LingoFlowProgressReadApp.selectedDiagnosticArticleId() === articleId
          : service.configuredArticle(articleId)) && service.constants.TRIAL_START_KEY &&
        localStorage.getItem(service.constants.TRIAL_START_KEY) === null &&
        ["read", "create", "upload", "restore"].every(name => localStorage.getItem(`lingoflow_progress_${name}_dev`) !== "1");
    } catch { return false; }
  }
  function invalidate(reason) {
    epoch++; baseline = null;
    view = { status: "invalid", reason };
  }
  function getView() {
    let context;
    try { context = window.LingoFlowArticleSyncApp?.getResolutionContext(); } catch { /* unavailable scope invalidates the memory baseline */ }
    if (baseline && (runtime() !== baseline.runtime || !allowed(baseline.articleId, baseline.fromSelection) ||
        context?.status !== "ready" || context?.generation !== baseline.identity.generation || context?.owner?.ownerId !== baseline.identity.ownerId ||
        context?.owner?.bindingId !== baseline.identity.bindingId)) invalidate("scope-changed");
    return { ...copy(view), hasBaseline: Boolean(baseline), runtime: runtime() ? { version: VERSION, fixCommit: runtime().fixCommit } : null };
  }
  const fail = reason => { throw new Error(reason); };
  async function openExisting(name, version, stores, handles) {
    const known = (await indexedDB.databases()).find(db => db.name === name);
    if (!known) fail("database-missing");
    if (known.version !== version) fail("database-version");
    const db = await new Promise((resolve, reject) => {
      let abandoned = false;
      const timer = setTimeout(() => { abandoned = true; reject(new Error("database-unavailable")); }, 2000);
      const request = indexedDB.open(name); // NEVER request a version or migrate/create a store.
      request.onupgradeneeded = () => { request.transaction.abort(); };
      request.onerror = request.onblocked = () => { clearTimeout(timer); abandoned = true; reject(new Error("database-unavailable")); };
      request.onsuccess = () => { clearTimeout(timer); if (abandoned) request.result.close(); else resolve(request.result); };
    });
    handles.push(db);
    db.onversionchange = () => db.close();
    if (db.version !== version || stores.some(store => !db.objectStoreNames.contains(store))) fail("database-version");
    return db;
  }
  function read(db, requests) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction([...new Set(requests.map(r => r[0]))], "readonly"), values = [];
      const timer = setTimeout(() => { try { tx.abort(); } catch { /* transaction already ended */ } reject(new Error("read-failed")); }, 2000);
      for (const [i, [store, key, index]] of requests.entries()) {
        const target = tx.objectStore(store);
        const request = index ? target.index(index).getAll(IDBKeyRange.only(key)) : target.get(key);
        request.onsuccess = () => { values[i] = request.result ?? null; };
      }
      tx.oncomplete = () => { clearTimeout(timer); resolve(values); };
      tx.onerror = tx.onabort = () => { clearTimeout(timer); reject(new Error("read-failed")); };
    });
  }
  async function collect(articleId, fromSelection) {
    const handles = [], capturedEpoch = epoch, info = runtime();
    try {
      if (!info) fail("runtime-outdated");
      if (!allowed(articleId, fromSelection)) fail("not-available");
      const app = window.LingoFlowArticleSyncApp, context = app?.getResolutionContext();
      const reader = window.LingoFlowProgressReaderState?.capture();
      if (reader?.status !== "ready") fail("reader-busy");
      const current = () => epoch === capturedEpoch && runtime() === info && allowed(articleId, fromSelection) &&
        reader.isCurrent() && context?.status === "ready" && app.isResolutionContextCurrent(context);
      const sync = await openExisting("LingoFlowSyncDB", 7, ["control", "progressDesired", "progressCloudAttempts"], handles);
      const lib = await openExisting("LingoFlowLibraryDB", 3, ["articles", "progressFences", "progressControl"], handles);
      const [binding] = await read(sync, [["control", "workspace-binding"]]);
      const ownerId = window.LingoFlowProgressReadApp.constants.TEST_OWNER;
      if (!current() || binding?.ownerId !== ownerId || typeof binding.bindingId !== "string" ||
          context.owner?.ownerId !== ownerId || context.owner?.bindingId !== binding.bindingId) fail("scope-changed");
      const args = [ownerId, binding.bindingId, articleId];
      const sample = async () => {
        const [[bound, desired, attempts], [workspace, transition, article, fence]] = await Promise.all([
          read(sync, [["control", "workspace-binding"], ["progressDesired", args], ["progressCloudAttempts", args, "byScope"]]),
          read(lib, [["progressControl", "workspace"], ["progressControl", "workspace-transition"],
            ["articles", articleId], ["progressFences", articleId]])
        ]);
        if (!current() || !same(binding, bound) || transition || workspace?.ownerId !== ownerId ||
            workspace.bindingId !== binding.bindingId || typeof workspace.scopeToken !== "string") fail("scope-changed");
        if (article?.id !== articleId || article.deletedAt) fail("article-missing");
        // Deliberately project ONLY reading metadata. Never access content/title,
        // Auth storage, sessions, HTTP, or production repository open/init APIs.
        const reading = article.reading;
        const checkpoint = reading?.resume == null ? null : window.LingoFlowReadingResume.normalizeCheckpoint(reading.resume);
        if (!reading || (reading.resume != null && !checkpoint) || !Number.isFinite(reading.progress) ||
            reading.progress < 0 || reading.progress > 1 || !Number.isInteger(reading.paragraphIndex) || reading.paragraphIndex < 0 ||
            (fence && (fence.articleId !== articleId || !Number.isSafeInteger(fence.resumeRevision) || fence.resumeRevision < 0)) ||
            (desired && (!Number.isSafeInteger(desired.localSeq) || desired.localSeq < 0)) ||
            !Array.isArray(attempts) || attempts.some(row => !["awaiting_postflight", "prepared", "may_have_sent", "succeeded",
              "superseded", "blocked_before_dispatch", "terminal", "settlement_attention"].includes(row.status)) ||
            [desired, ...attempts].some(row => row && (row.ownerId !== ownerId || row.bindingId !== binding.bindingId || row.articleId !== articleId))) fail("record-invalid");
        attempts.sort((a, b) => String(a.attemptId).localeCompare(String(b.attemptId)));
        return { identity: { ownerId, bindingId: binding.bindingId, scopeToken: workspace.scopeToken,
          generation: context.generation, articleId, articleUpdatedAt: article.updatedAt },
          groups: { Resume: checkpoint, Furthest: { progress: reading.progress, paragraphIndex: reading.paragraphIndex,
            updatedAt: reading.updatedAt }, Fence: fence, Desired: desired, Attempt: attempts } };
      };
      // Independent databases are NOT an atomic snapshot. Two short readonly
      // samples plus the current Reader/scope guards reject an unstable read;
      // never hold a write-blocking pump or change the behavior under test.
      const first = await sample(), second = await sample();
      if (!current() || !same(first, second)) fail("unstable-read");
      return { ...second, runtime: info, articleId, fromSelection, at: new Date().toISOString() };
    } finally { handles.forEach(db => db.close()); }
  }
  function summary(name, value) {
    if (value === null || name === "Attempt" && !value.length) return { presence: "absent" };
    if (["Resume", "Furthest"].includes(name)) return { presence: "present", progress: value.progress,
      paragraphIndex: value.paragraphIndex };
    if (name === "Fence") return { presence: "present", resumeRevision: value.resumeRevision, action: Boolean(value.action) };
    if (name === "Desired") return { presence: "present", localSeq: value.localSeq, pending: Boolean(value.pending),
      confirmed: Boolean(value.confirmed), quarantined: Boolean(value.quarantined) };
    return { presence: "present", count: value.length, statuses: value.map(item => String(item.status)).sort() };
  }
  async function inspect(articleId, compare, fromSelection) {
    if (busy) return { status: "unknown", reason: "busy" };
    busy = true;
    try {
      if (compare && !baseline) fail("no-baseline");
      const captured = await collect(articleId, fromSelection);
      if (compare && (!baseline || baseline.runtime !== captured.runtime || !same(baseline.identity, captured.identity))) {
        invalidate("scope-changed"); return getView();
      }
      const items = GROUPS.map(name => {
        const value = captured.groups[name];
        return { name, after: summary(name, value), ...(compare ? {
          before: summary(name, baseline.groups[name]), comparison: same(baseline.groups[name], value) ? "unchanged"
            : canonical(baseline.groups[name], true) === canonical(value, true) ? "metadata-only" : "changed"
        } : {}) };
      });
      if (!compare) baseline = captured;
      view = { status: compare ? "compared" : "recorded", articleId, at: captured.at, baselineAt: baseline.at, items };
    } catch (error) {
      const safe = ["runtime-outdated", "not-available", "reader-busy", "database-missing", "database-version",
        "database-unavailable", "read-failed", "scope-changed", "article-missing", "record-invalid", "unstable-read", "no-baseline"];
      if (!compare) baseline = null;
      view = { status: "unknown", reason: safe.includes(error?.message) ? error.message : "read-failed",
        items: GROUPS.map(name => ({ name, comparison: "unknown" })) };
    } finally { busy = false; }
    return getView();
  }
  window.addEventListener("lingoflow:auth-state", () => invalidate("account-changed"));
  window.addEventListener("pagehide", () => invalidate("document-changed"));
  window.addEventListener("storage", event => {
    if (event.storageArea === localStorage && (event.key === null || event.key.startsWith("lingoflow_progress_"))) invalidate("scope-changed");
  });
  window.LingoFlowProgressDiagnostics = Object.freeze({ getView, invalidate,
    recordBefore: (articleId, { fromSelection = false } = {}) => inspect(articleId, false, fromSelection),
    compareAfter: (articleId, { fromSelection = false } = {}) => inspect(articleId, true, fromSelection) });
})();
