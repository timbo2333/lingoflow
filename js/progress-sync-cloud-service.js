(function() {
  "use strict";

  const REQUEST_FIELDS = Object.freeze(["mutationId", "articleId", "expectedState",
    "expectedProgressRevision", "parentReadingEpoch", "contentFingerprint", "progress", "paragraphIndex"]);
  const uuid = value => typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
  const opaque = value => typeof value === "string" && Boolean(value.trim()) && value === value.trim();

  const WRITE_ARTICLE_KEY = "lingoflow_progress_write_article_id_dev";
  const TRIAL_START_KEY = "lingoflow_progress_trial_start_pending";
  let authGeneration = 0, trialPermit = null;
  const configuredArticle = articleId => {
    try {
      const configured = localStorage.getItem(WRITE_ARTICLE_KEY);
      return opaque(articleId) && opaque(configured) && configured === articleId;
    } catch { return false; }
  };
  function revokeTrialStart() {
    if (trialPermit) trialPermit.revoked = true;
    // No storage dependency: the current Document's permit is already dead.
    // If this write fails, pending/active markers still deny every other Document.
    try {
      const marker = localStorage.getItem(TRIAL_START_KEY);
      if (trialPermit && [trialPermit.token, `active:${trialPermit.token}`, `blocked:${trialPermit.token}`].includes(marker)) {
        localStorage.setItem(TRIAL_START_KEY, `blocked:${trialPermit.token}`);
      }
    } catch { /* fail closed through the non-transferable permit */ }
  }
  window.addEventListener("lingoflow:auth-state", () => { authGeneration++; revokeTrialStart(); });
  window.addEventListener("pagehide", revokeTrialStart);

  // Configuration admission only; never exposes HTTP or a replay capability.
  // A persistent marker identifies managed trial state. ONLY this Document's
  // live permit can use an active marker; a reload must be explicitly rechecked.
  function beginTrialStart({ token, ownerId, articleId, guard }) {
    if (!uuid(token) || typeof guard !== "function" || !configuredArticle(articleId) ||
        location.protocol !== "http:" || location.port !== "4173" ||
        !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) ||
        ownerId !== window.LingoFlowProgressReadApp?.constants.TEST_OWNER ||
        localStorage.getItem(TRIAL_START_KEY) !== token) return null;
    const permit = { token, ownerId, articleId, generation: authGeneration, guard, active: false, revoked: false };
    const current = () => trialPermit === permit && !permit.revoked && permit.generation === authGeneration &&
      window.LingoFlowSupabaseAuth?.getState()?.status === "authenticated" &&
      window.LingoFlowSupabaseAuth.getState().user?.id === ownerId && configuredArticle(articleId) && guard() === true;
    trialPermit = permit;
    return Object.freeze({
      finalize() {
        try {
          const keys = [window.LingoFlowProgressReadApp.constants.DEV_FLAG,
            window.LingoFlowProgressCreateApp.constants.WRITE_FLAG, window.LingoFlowProgressCreateApp.constants.AUTO_FLAG,
            window.LingoFlowProgressRestoreApp.constants.RESTORE_FLAG];
          if (!current() || localStorage.getItem(TRIAL_START_KEY) !== token ||
              !keys.every(key => localStorage.getItem(key) === "1")) return false;
          localStorage.setItem(TRIAL_START_KEY, `active:${token}`);
          if (!current() || localStorage.getItem(TRIAL_START_KEY) !== `active:${token}`) return false;
          permit.active = true;
          return true;
        } catch { permit.revoked = true; return false; }
      }
    });
  }
  // A single exact ID, never a title/list/prefix. Missing or inaccessible
  // configuration denies every Progress HTTP write, including direct dispatch.
  function isArticleWriteAllowed(articleId) {
    try {
      if (!window.LingoFlowProgressSettings?.developerMode() || !configuredArticle(articleId)) return false;
      const marker = localStorage.getItem(TRIAL_START_KEY);
      if (!trialPermit) return marker === null; // Existing non-trial developer path unchanged.
      return trialPermit.active && !trialPermit.revoked && trialPermit.generation === authGeneration &&
        marker === `active:${trialPermit.token}` && trialPermit.articleId === articleId &&
        window.LingoFlowSupabaseAuth?.getState()?.status === "authenticated" &&
        window.LingoFlowSupabaseAuth.getState().user?.id === trialPermit.ownerId && trialPermit.guard() === true;
    } catch { return false; }
  }

  const exact = (value, fields) => value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
  const ordinal = (value, prefix, zero = false) => {
    if (typeof value !== "string" || !new RegExp(`^${prefix}:${zero ? "(0|[1-9][0-9]*)" : "[1-9][0-9]*"}$`).test(value)) return null;
    const number = BigInt(value.slice(prefix.length + 1));
    return number <= 9223372036854775807n ? number : null;
  };
  const ROW_FIELDS = ["articleId", "revision", "cursor", "progress", "paragraphIndex",
    "contentFingerprint", "parentReadingEpoch", "serverUpdatedAt"];
  function validRow(row) {
    return exact(row, ROW_FIELDS) && opaque(row.articleId) &&
      ordinal(row.revision, "revision") !== null && ordinal(row.cursor, "cursor") !== null &&
      Number.isInteger(row.paragraphIndex) && row.paragraphIndex <= 2147483647 &&
      typeof row.serverUpdatedAt === "string" && Number.isFinite(Date.parse(row.serverUpdatedAt)) &&
      Boolean(window.LingoFlowProgressCausalState.normalizeObservation({ kind: "revision",
        revision: row.revision, cursor: row.cursor, parentReadingEpoch: row.parentReadingEpoch,
        contentFingerprint: row.contentFingerprint,
        checkpoint: { progress: row.progress, paragraphIndex: row.paragraphIndex } }));
  }
  function validateInventoryResult(raw, afterId, highWater, limit = 10) {
    if (!exact(raw, ["status", "rows", "highWaterCursor", "nextArticleId", "hasMore"]) ||
        raw.status !== "ready" || !Array.isArray(raw.rows) || raw.rows.length > limit ||
        typeof raw.hasMore !== "boolean" || ordinal(raw.highWaterCursor, "cursor", true) === null ||
        (highWater !== null && raw.highWaterCursor !== highWater)) return null;
    const ids = new Set();
    for (const row of raw.rows) {
      if (!validRow(row) || ids.has(row.articleId) || row.articleId === afterId ||
          ordinal(row.cursor, "cursor") > ordinal(raw.highWaterCursor, "cursor", true)) return null;
      ids.add(row.articleId);
    }
    // Follow the server's keyset order, not a browser locale comparator.
    const last = raw.rows.at(-1)?.articleId || null;
    if (raw.nextArticleId !== last || (raw.hasMore && !last)) return null;
    return structuredClone(raw);
  }
  function validatePullResult(raw, afterCursor, limit = 10) {
    if (!exact(raw, ["status", "changes", "nextCursor", "hasMore"]) || raw.status !== "ready" ||
        !Array.isArray(raw.changes) || raw.changes.length > limit || typeof raw.hasMore !== "boolean" ||
        ordinal(raw.nextCursor, "cursor", true) === null) return null;
    let previous = ordinal(afterCursor, "cursor", true);
    if (previous === null) return null;
    for (const row of raw.changes) {
      if (!validRow(row) || ordinal(row.cursor, "cursor") <= previous) return null;
      previous = ordinal(row.cursor, "cursor");
    }
    if (ordinal(raw.nextCursor, "cursor", true) !== previous || (raw.hasMore && !raw.changes.length)) return null;
    return structuredClone(raw);
  }

  // Read-only capability, wired only by the opt-in product coordinator. The
  // existing UPDATE dispatcher below deliberately keeps its inert default.
  function createReader(options = {}) {
    const http = options.fetchImpl;
    const timeoutMs = options.timeoutMs > 0 ? options.timeoutMs : 10000;
    async function read(name, owner, args, validate, guard, signal) {
      const controller = new AbortController();
      const current = () => !controller.signal.aborted && !signal?.aborted && guard?.() === true;
      const abort = () => controller.abort();
      signal?.addEventListener("abort", abort, { once: true });
      let timer;
      const expired = new Promise(resolve => {
        timer = setTimeout(() => { controller.abort(); resolve({ status: "unknown", reason: "read-timeout" }); }, timeoutMs);
      });
      try {
        return await Promise.race([expired, (async () => {
          if (!current() || typeof http !== "function") return { status: "unknown", reason: "read-not-ready" };
          const auth = options.auth || window.LingoFlowSupabaseAuth;
          const config = options.config || window.LingoFlowSupabaseConfig || {};
          if (!/^https:\/\/[^/]+\/?$/.test(config.projectUrl || "") || !opaque(config.publishableKey) ||
              !opaque(owner?.ownerId) || !opaque(owner.bindingId)) return { status: "unknown", reason: "read-config" };
          const verified = await auth.getSessionContext();
          if (!current() || verified?.status !== "ready" || verified.user?.id !== owner.ownerId) {
            return { status: "unknown", reason: "read-owner-changed" };
          }
          const client = await auth.getPublicClient();
          if (!current()) return { status: "unknown", reason: "read-scope-changed" };
          const paired = await client.auth.getSession();
          const session = paired?.data?.session;
          if (!current() || paired?.error || session?.user?.id !== owner.ownerId || !opaque(session?.access_token)) {
            return { status: "unknown", reason: "read-auth-unavailable" };
          }
          const response = await http(`${config.projectUrl.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
            method: "POST", redirect: "error", signal: controller.signal,
            headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.access_token}`,
              Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({ p_expected_owner_id: owner.ownerId, ...args })
          });
          if (!current() || !Number.isInteger(response?.status) || response.status < 200 || response.status >= 300) {
            return { status: "unknown", reason: "read-http-unavailable" };
          }
          const raw = await response.json();
          if (!current()) return { status: "unknown", reason: "read-scope-changed" };
          return validate(raw) || { status: "unknown", reason: "invalid-read-response" };
        })().catch(() => ({ status: "unknown", reason: "read-unavailable" }))]);
      } finally {
        clearTimeout(timer); controller.abort(); signal?.removeEventListener("abort", abort);
      }
    }
    return Object.freeze({
      inventory: (owner, afterId, highWater, guard, signal) => read("lingoflow_progress_sync_inventory", owner,
        { p_after_article_id: afterId, p_high_water_cursor: highWater, p_limit: 10 },
        raw => validateInventoryResult(raw, afterId, highWater), guard, signal),
      pull: (owner, afterCursor, guard, signal) => read("lingoflow_progress_sync_pull", owner,
        { p_after_cursor: afterCursor, p_limit: 10 }, raw => validatePullResult(raw, afterCursor), guard, signal)
    });
  }

  // Representation only, not a second payload authority. Dispatch supplies this
  // function exclusively with the repository's validated, frozen request.
  function serialize(ownerId, request) {
    if (!opaque(ownerId) || !request || Object.getPrototypeOf(request) !== Object.prototype ||
        Object.keys(request).length !== REQUEST_FIELDS.length ||
        !REQUEST_FIELDS.every(key => Object.hasOwn(request, key)) ||
        !uuid(request.mutationId) || !opaque(request.articleId) ||
        !(request.expectedState === "absent" ? request.expectedProgressRevision === null
          : request.expectedState === "revision" && typeof request.expectedProgressRevision === "string" &&
            /^revision:[1-9][0-9]*$/.test(request.expectedProgressRevision) &&
            BigInt(request.expectedProgressRevision.slice(9)) <= 9223372036854775807n) ||
        !uuid(request.parentReadingEpoch) ||
        typeof request.contentFingerprint !== "string" || !/^sha256:[0-9a-f]{64}$/.test(request.contentFingerprint) ||
        !Number.isFinite(request.progress) || request.progress < 0 || request.progress > 1 ||
        !Number.isInteger(request.paragraphIndex) || request.paragraphIndex < 0 || request.paragraphIndex > 2147483647) {
      return null;
    }
    const mutation = {};
    for (const key of REQUEST_FIELDS) mutation[key] = request[key];
    return JSON.stringify({ p_expected_owner_id: ownerId, p_mutation: mutation });
  }

  function create(options = {}) {
    // Deliberately no window.fetch fallback in 2B-1. A future LIVE gate must
    // explicitly wire HTTP; loading/creating this capability does no auth/IO.
    const http = options.fetchImpl;
    const repository = window.LingoFlowSyncStateRepository;
    const config = window.LingoFlowSupabaseConfig || {};
    const endpoint = `${(config.projectUrl || "").replace(/\/$/, "")}/rest/v1/rpc/lingoflow_progress_sync_push`;

    async function dispatch(ownerId, bindingId, articleId, attemptId, guard, signal) {
      const current = () => typeof guard === "function" && guard() === true && signal?.aborted === false;
      const dropped = () => ({ status: "not-ready", reason: "scope-mismatch" });
      const movement = options.movement;
      const resolution = options.resolution;
      const settings = window.LingoFlowProgressSettings;
      const permit = movement ? settings?.permitForMovement(movement)
        : resolution && settings?.capture(ownerId, bindingId);
      const writeAllowed = () => resolution ? window.LingoFlowProgressResolution?.allowsTransport(resolution) === true &&
        options.requireCurrentParent === true && permit?.() === true &&
        resolution.ownerId === ownerId && resolution.bindingId === bindingId &&
        resolution.articleId === articleId && resolution.attemptId === attemptId &&
        ["local", "receipt"].includes(resolution.kind) : movement ? options.requireCurrentParent === true &&
        permit?.() === true && movement.ownerId === ownerId &&
        movement.bindingId === bindingId && movement.articleId === articleId
        : isArticleWriteAllowed(articleId);
      if (typeof http !== "function") return { status: "not-ready", reason: "transport-not-configured" };
      if (!writeAllowed()) return { status: "not-ready", reason: "article-write-not-allowed" };
      if (!current()) return dropped();
      if (!/^https:\/\/[^/]+\/?$/.test(config.projectUrl || "") || !opaque(config.publishableKey)) {
        return { status: "unknown", reason: "transport-config-unavailable" };
      }
      try {
        // Capture the durable mutation identity before asynchronous auth work;
        // never reacquire a new attempt/generation after a session boundary.
        const first = await repository.prepareProgressCloudDispatch(ownerId, bindingId, articleId, attemptId, current,
          options.requireCurrentParent === true, movement, resolution?.kind);
        if (!current()) return dropped();
        if (first.status !== "sendable") return first;
        const cloudMutationId = first.cloudMutationId;
        const body = serialize(ownerId, first.immutableRequest);
        if (body === null) return { status: "not-ready", reason: "invalid-request" };
        const auth = window.LingoFlowSupabaseAuth;
        const verified = await auth.getSessionContext();
        if (!current()) return dropped();
        if (verified?.status !== "ready" || verified.user?.id !== ownerId) {
          return { status: "auth-paused", reason: "session-unavailable" };
        }
        const client = await auth.getPublicClient();
        if (!current()) return dropped();
        // Token and owner come from the SAME session object. The independent
        // getAccessToken() API cannot prove this pairing and is not used here.
        const paired = await client.auth.getSession();
        if (!current()) return dropped();
        const session = paired?.data?.session;
        if (paired?.error || session?.user?.id !== verified.user.id || !opaque(session?.access_token)) {
          return { status: "auth-paused", reason: "session-unavailable" };
        }
        const final = await repository.prepareProgressCloudDispatch(ownerId, bindingId, articleId, attemptId, current,
          options.requireCurrentParent === true, movement, resolution?.kind);
        if (!current()) return dropped();
        if (final.status !== "sendable") return final;
        if (final.cloudMutationId !== cloudMutationId || serialize(ownerId, final.immutableRequest) !== body) {
          return { status: "not-ready", reason: "attempt-identity-changed" };
        }
        // Read the current configuration AFTER all awaits. Even a direct
        // service caller cannot send a different/revoked frozen Article ID.
        if (final.immutableRequest.articleId !== articleId ||
            !writeAllowed()) {
          return { status: "not-ready", reason: "article-write-not-allowed" };
        }
        // No await between the final scope/state/identity check and HTTP.
        const response = await http(endpoint, { method: "POST", redirect: "error", signal,
          headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.access_token}`,
            Accept: "application/json", "Content-Type": "application/json" }, body });
        if (!current()) return dropped();
        if ([401, 403].includes(response?.status)) return { status: "auth-paused", reason: "http-auth" };
        if (!Number.isInteger(response?.status) || response.status < 200 || response.status >= 300 ||
            typeof response.json !== "function") return { status: "unknown", reason: "http-error" };
        const rawResult = await response.json();
        if (!current()) return dropped();
        const parsed = window.LingoFlowProgressCloudResult.parse(rawResult, final.immutableRequest);
        if (parsed.status === "unparseable") return { status: "unknown", reason: "unparseable-result" };
        if (parsed.status === "auth-paused") return { status: "auth-paused", reason: "authentication-required" };
        return { status: "received", rawResult, cloudMutationId };
      } catch {
        return current() ? { status: "unknown", reason: "transport-unavailable" } : dropped();
      }
    }
    return Object.freeze({ dispatch });
  }

  window.LingoFlowProgressSyncCloudService = Object.freeze({ create, createReader,
    validateInventoryResult, validatePullResult, isArticleWriteAllowed,
    configuredArticle, beginTrialStart, revokeTrialStart,
    constants: Object.freeze({ WRITE_ARTICLE_KEY, TRIAL_START_KEY }) });
})();
