"use strict";

// Manual, test-account-only IO. No import-time environment reads/network and
// no exported raw RPC/UPDATE capability. The existing journal orchestrator is
// the only caller of the two bounded setup seams.
const fixture = require("./progress-live-fixture-helpers");
const { loopbackURL } = require("./progress-live-runtime-inspector");

async function runManualPreparation(env, options, dependencies = {}) {
  const no = reason => ({ status: "NO-GO", reason, productionClientUpdate: 0, productionClientCreate: 0 });
  if (options.executeLiveFixture !== true) return { status: "DRY-RUN", reason: "explicit-execution-required",
    articleSetup: 0, progressSeed: 0, productionClientUpdate: 0, productionClientCreate: 0 };
  const error = fixture.environmentError(env, options);
  if (error) return no(error);
  if (options.articleId !== undefined && !fixture.ID.test(options.articleId)) return no("invalid-fixture-definition");
  try { loopbackURL(options.cdpURL); loopbackURL(options.runtimeURL, true); }
  catch { return no("local-runtime-url-invalid"); }
  if (!options.journalPath) return no("explicit-journal-required");
  // Snapshot only the explicitly configured Terminal identity. Never inspect
  // browser storage/session, refresh a token, or emit headers/response bodies.
  const project = env.LF_SUPABASE_URL, key = env.LF_SUPABASE_PUBLISHABLE_KEY;
  const who = Object.freeze({ owner: fixture.OWNER, jwt: env.LF_PROGRESS_JWT_A });
  const fetchImpl = dependencies.fetchImpl || globalThis.fetch;
  const fs = dependencies.files || require("node:fs/promises");
  const path = require("node:path");
  let store, lastJournal = null, operation = "adapter-project-read";
  try {
    if ((await fs.readFile(path.join(__dirname, "../supabase/.temp/project-ref"), "utf8")).trim() !== "yebabpjplbgidzwpjhoy") {
      return no("linked-project-mismatch");
    }
    operation = "journal-store-open";
    store = await (dependencies.createJournalStore || require("../scripts/progress-live-fixture-prepare").createJournalStore)(options.journalPath);
    const request = async (name, args = null) => {
      if (!["user", "lingoflow_article_sync_push", "lingoflow_progress_sync_push"].includes(name)) throw new Error("fixture-request-forbidden");
      const controller = new AbortController(); let timer;
      try {
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(() => { controller.abort(); reject(new Error("fixture-outcome-unknown")); }, 15000);
        });
        return await Promise.race([(async () => {
          const response = await fetchImpl(project + (name === "user" ? "/auth/v1/user" : `/rest/v1/rpc/${name}`), {
            method: name === "user" ? "GET" : "POST", redirect: "error", signal: controller.signal,
            headers: { apikey: key, Authorization: `Bearer ${who.jwt}`, Accept: "application/json", "Content-Type": "application/json" },
            ...(args ? { body: JSON.stringify(args) } : {})
          });
          if (!response.ok) throw new Error("fixture-response-unavailable");
          return await response.json();
        })(), timeout]);
      } finally { clearTimeout(timer); }
    };
    const requireAttempt = (def, lane) => {
      fixture.validateDefinition(def);
      if (!lastJournal || JSON.stringify(lastJournal.definition) !== JSON.stringify(def) ||
          lastJournal[`${lane}Attempted`] !== true || lastJournal[lane] !== null) throw new Error("fixture-journal-authority-missing");
    };
    const helpers = {
      articlePush: async (_who, articleId, operation, projection, baseRevision, mutationId) => {
        requireAttempt(lastJournal?.definition, "article");
        return request("lingoflow_article_sync_push", { p_expected_owner_id: who.owner,
          p_mutation: { mutationId, articleId, operation, baseRevision, projection } });
      },
      progressPush: async (_who, articleId, value, mutationId) => {
        requireAttempt(lastJournal?.definition, "progress");
        return request("lingoflow_progress_sync_push", { p_expected_owner_id: who.owner,
          p_mutation: { mutationId, articleId, ...value } });
      }
    };
    const bounded = fixture.serverContractAdapter(helpers, who, env, options);
    operation = "preparation-run";
    const result = await fixture.runPreparation(env, { ...options, restoreResume: true }, {
      ...bounded,
      acquireJournalLock: () => store.acquireJournalLock(), releaseJournalLock: () => store.releaseJournalLock(),
      readJournal: async () => { const value = await store.readJournal(); lastJournal = value && fixture.validateJournal(value); return value; },
      writeJournal: async value => { await store.writeJournal(value); lastJournal = fixture.validateJournal(value); },
      verifyOwner: async () => (await request("user"))?.id,
      inspectServer: dependencies.inspectServer || fixture.inspectFixtureServer,
      openRuntime: scope => (dependencies.openRuntime || require("./progress-live-fixture-runtime").openFixtureRuntimeSession)(scope, options)
    });
    return { ...result, journalPath: options.journalPath };
  } catch (error) { return { ...no("fixture-adapter-unavailable"),
    diagnostic: fixture.preparationDiagnostic(error, operation, lastJournal?.progressAttempted) }; }
}

module.exports = { runManualPreparation };
