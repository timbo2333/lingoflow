"use strict";

const { test, expect } = require("./progress-strict-test");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const helper = require("./progress-live-fixture-helpers");
const runner = require("../scripts/progress-live-fixture-prepare");
const reconciler = require("../scripts/progress-live-fixture-reconcile");
// Pure Node helper cases: all server IO is injected. The inherited
// session-cleanup hook receives an inert object, so no test browser is opened.
const moduleTest = test.extend({
  _fixtureNetworkSafety: [async ({}, use) => { await use(); }, { auto: true }],
  page: async ({}, use) => { await use({}); }
});
const { runManualPreparation } = require("./progress-live-fixture-adapter");
const { openFixtureRuntimeSession } = require("./progress-live-fixture-runtime");
const { seedFromMockVerification, closeMockSession, mockArticleEvidence } = require("./progress-live-fixture-test-support");
test.afterEach(async ({ page }) => closeMockSession(page));
const { inspectExistingRuntime } = require("./progress-live-runtime-inspector");
const { trapProgressNetwork } = require("./progress-transport-helpers");
const SECRET = "sentinel.notcredential.neverlog";
const EPOCH = "11111111-2222-4333-8444-555555555555";
const TIME = "2026-10-04T00:00:00.000Z";
const ARTICLE = "b3-2b-live-fixture-a-00000000-0000-4000-8000-000000000001";
const env = () => ({ LF_PROGRESS_LIVE_TEST: "1", LF_PROGRESS_FIXTURE_PREPARE: "1",
  LF_SUPABASE_URL: "https://yebabpjplbgidzwpjhoy.supabase.co", LF_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_mockonly",
  LF_PROGRESS_OWNER_A: helper.OWNER, LF_PROGRESS_JWT_A: SECRET });
const options = { dedicatedTestAccount: true, articleId: ARTICLE };
const clone = value => JSON.parse(JSON.stringify(value));
const def = () => helper.definition(ARTICLE, "00000000-0000-4000-8000-000000000002",
  "00000000-0000-4000-8000-000000000003", TIME);
function articleFacts(d) {
  return { ownerId: helper.OWNER, articleId: d.articleId, title: helper.TITLE, revision: "revision:1", cursor: "cursor:9007199254740993",
    readingEpoch: EPOCH, contentFingerprint: helper.DIGEST, computedFingerprint: helper.DIGEST,
    contentBytes: helper.BYTES, lifecycle: "active", deletedAt: null, createdAt: d.createdAt, updatedAt: d.createdAt,
    serverCreatedAt: TIME, serverUpdatedAt: TIME };
}
function progressFacts(d) {
  return { ownerId: helper.OWNER, articleId: d.articleId, revision: "revision:1", cursor: "cursor:9007199254740995",
    parentReadingEpoch: EPOCH, contentFingerprint: helper.DIGEST, progress: 0.2, paragraphIndex: 4, serverUpdatedAt: TIME };
}
function fakeIO() {
  let journal = null, localObservation = { kind: "unknown" }, restored = false;
  const calls = [], scope = { status: "ready", ownerId: helper.OWNER, bindingId: "fixture-binding",
    generation: 3, scopeToken: "fixture-scope", runtimeIdentity: "fixture-runtime", stable: true, transitionInactive: true };
  const state = { article: null, progress: null, articleResult: null, articleReceipt: null, articleChange: null, progressResult: null,
    history: { articleChanges: "0", articleReceipts: "0", progressChanges: "0", progressReceipts: "0",
      articleSetupReceipt: "0", progressSetupReceipt: "0" } };
  const local = () => ({ ...clone(scope), scopeValid: true, fencePresent: true,
    articleId: ARTICLE, articleActive: true, contentFingerprint: helper.DIGEST, contentBytes: helper.BYTES,
    parent: { articleRevision: "revision:1", readingEpoch: EPOCH, contentFingerprint: helper.DIGEST, lifecycle: "active" },
    bootstrapSafe: true, hasConflict: false, hasMutation: false, pendingMovement: false, quarantinedMovement: false,
    unsettledAttempts: false, observationDiagnostic: false, observation: clone(localObservation) });
  const runtime = { captureScope: async () => clone(scope), inspectRuntime: async () => local(),
    seedObservation: async capability => {
      const input = helper.consumeVerifiedFixtureSeed(capability);
      if (!input) return { status: "blocked" };
      calls.push("observation"); localObservation = helper.observation(input.server.progress); return { status: "recorded" };
    },
    restoreResume: async capability => {
      const input = helper.consumeVerifiedFixtureResume(capability);
      if (!input || (input.verifyOnly && !restored)) return { status: "blocked" };
      calls.push("resume"); const status = restored ? "unchanged" : "restored"; restored = true; return { status };
    },
    close: async () => { calls.push("disconnect"); } };
  let journalLocked = false;
  const io = { calls, state, scope, runtime, local,
    acquireJournalLock: async () => { if (journalLocked) throw new Error("fixture-journal-busy"); journalLocked = true; },
    releaseJournalLock: async () => { journalLocked = false; },
    get journal() { return journal; }, set journal(value) { journal = clone(value); },
    readJournal: async () => { calls.push("journal-read"); return journal && clone(journal); },
    writeJournal: async value => { expect(JSON.stringify(value)).not.toContain(SECRET); journal = clone(helper.validateJournal(value)); },
    verifyOwner: async () => helper.OWNER,
    inspectServer: async () => { calls.push("select"); return clone(state); },
    articleSetup: async d => {
      calls.push("article"); state.article = articleFacts(d);
      state.history.articleChanges = state.history.articleReceipts = state.history.articleSetupReceipt = "1";
      Object.assign(state, mockArticleEvidence(d, state.article));
      return { ...clone(state.articleResult), readingEpoch: EPOCH, contentFingerprint: helper.DIGEST };
    },
    progressSeed: async d => {
      calls.push("progress"); state.progress = progressFacts(d);
      state.history.progressChanges = state.history.progressReceipts = state.history.progressSetupReceipt = "1";
      state.progressResult = { status: "applied", mutationId: d.progressMutationId, articleId: d.articleId,
        ...Object.fromEntries(["revision", "cursor", "parentReadingEpoch", "contentFingerprint", "progress", "paragraphIndex", "serverUpdatedAt"]
          .map(k => [k, state.progress[k]])) };
      return clone(state.progressResult);
    },
    openRuntime: async () => runtime,
    productionDispatch: () => { throw new Error("Production path forbidden"); },
    cleanup: () => { throw new Error("Cleanup forbidden"); } };
  return io;
}
const run = (io, input = env(), opts = options) => helper.runPreparation(input, opts, io);
const writes = io => io.calls.filter(k => ["article", "progress"].includes(k));

test("Article validation: enriched RPC and core-only persistent receipt both validate", async () => {
  const io = fakeIO(), d = def(), rpc = await io.articleSetup(d);
  expect(rpc).toMatchObject({ readingEpoch: EPOCH, contentFingerprint: helper.DIGEST });
  expect(io.state.articleResult).toEqual({ status: "applied", operation: "put", mutationId: d.articleMutationId,
    articleId: d.articleId, revision: "revision:1", cursor: io.state.article.cursor });
  expect(io.state.articleResult).not.toHaveProperty("readingEpoch");
  expect(io.state.articleResult).not.toHaveProperty("contentFingerprint");
  expect(helper.verifyState(io.state, d, true, false)).toEqual({ article: io.state.article, progress: null });
  expect((await run(fakeIO())).status).toBe("ready");
});

test("Article validation: RPC cannot omit or contradict server reading context", async () => {
  for (const [name, change] of [
    ["missing epoch", r => { delete r.readingEpoch; }],
    ["missing fingerprint", r => { delete r.contentFingerprint; }],
    ["wrong epoch", r => { r.readingEpoch = "22222222-2222-4333-8444-555555555555"; }],
    ["wrong fingerprint", r => { r.contentFingerprint = "sha256:" + "0".repeat(64); }],
    ["wrong mutation", r => { r.mutationId = EPOCH; }],
    ["wrong Article", r => { r.articleId = ARTICLE + "-other"; }],
    ["wrong revision", r => { r.revision = "revision:2"; }],
    ["wrong cursor", r => { r.cursor = "cursor:9007199254740994"; }],
    ["wrong operation", r => { r.operation = "delete"; }],
    ["rejected status", r => { r.status = "rejected"; }],
    ["array shape", () => []]
  ]) await test.step(name, async () => {
    const io = fakeIO(), original = io.articleSetup;
    io.articleSetup = async d => { const rpc = await original(d); return change(rpc) || rpc; };
    expect((await run(io)).reason).toBe("article-result-invalid");
    expect(writes(io)).toEqual(["article"]); expect(io.journal.progressAttempted).toBe(false);
  });
});

test("Article validation: receipt and immutable change identities cannot be substituted", async () => {
  for (const [name, change] of [
    ["receipt owner", s => { s.articleReceipt.ownerId = EPOCH; }],
    ["receipt Article", s => { s.articleReceipt.articleId = ARTICLE + "-other"; }],
    ["receipt mutation", s => { s.articleReceipt.mutationId = EPOCH; }],
    ["result Article", s => { s.articleResult.articleId = ARTICLE + "-other"; }],
    ["result mutation", s => { s.articleResult.mutationId = EPOCH; }],
    ["change owner", s => { s.articleChange.ownerId = EPOCH; }],
    ["change Article", s => { s.articleChange.articleId = ARTICLE + "-other"; }],
    ["change projection identity", s => { s.articleChange.projectionArticleId = ARTICLE + "-other"; }],
    ["missing receipt row", s => { s.articleReceipt = null; }],
    ["missing change", s => { s.articleChange = null; }]
  ]) await test.step(name, async () => {
    const io = fakeIO(); await io.articleSetup(def()); change(io.state);
    expect(() => helper.verifyState(io.state, def(), true, false)).toThrow("article-result-invalid");
  });
});

test("Article validation: persisted revision cursor operation and status must agree", async () => {
  for (const [name, change] of [
    ["receipt revision", s => { s.articleReceipt.revision = "revision:2"; }],
    ["receipt cursor", s => { s.articleReceipt.cursor = "cursor:9007199254740994"; }],
    ["result revision", s => { s.articleResult.revision = "revision:2"; }],
    ["result cursor", s => { s.articleResult.cursor = "cursor:9007199254740994"; }],
    ["change revision", s => { s.articleChange.revision = "revision:2"; }],
    ["change cursor", s => { s.articleChange.cursor = "cursor:9007199254740994"; }],
    ["receipt operation", s => { s.articleReceipt.operation = "delete"; }],
    ["result operation", s => { s.articleResult.operation = "delete"; }],
    ["change operation", s => { s.articleChange.operation = "delete"; }],
    ["conflict receipt", s => { s.articleResult.status = "conflict"; }]
  ]) await test.step(name, async () => {
    const io = fakeIO(); await io.articleSetup(def()); change(io.state);
    expect(() => helper.verifyState(io.state, def(), true, false)).toThrow("article-result-invalid");
  });
});

test("Article validation: epoch fingerprint and content evidence come from the immutable change", async () => {
  for (const [name, change] of [
    ["wrong change epoch", s => { s.articleChange.readingEpoch = "22222222-2222-4333-8444-555555555555"; }],
    ["missing change epoch", s => { delete s.articleChange.readingEpoch; }],
    ["wrong change fingerprint", s => { s.articleChange.contentFingerprint = "sha256:" + "0".repeat(64); }],
    ["missing change fingerprint", s => { delete s.articleChange.contentFingerprint; }],
    ["computed change fingerprint", s => { s.articleChange.computedFingerprint = "sha256:" + "0".repeat(64); }],
    ["change body size", s => { s.articleChange.contentBytes++; }],
    ["change lifecycle", s => { s.articleChange.lifecycle = "deleted"; }],
    ["change deletedAt", s => { s.articleChange.deletedAt = TIME; }],
    ["change title", s => { s.articleChange.title = "different Article title"; }],
    ["change source", s => { s.articleChange.sourceType = "txt"; }],
    ["change timestamp", s => { s.articleChange.updatedAt = "2026-10-05T00:00:00.000Z"; }],
    ["receipt contradictory optional epoch", s => { s.articleResult.readingEpoch = "22222222-2222-4333-8444-555555555555"; }],
    ["receipt contradictory optional fingerprint", s => { s.articleResult.contentFingerprint = "sha256:" + "0".repeat(64); }]
  ]) await test.step(name, async () => {
    const io = fakeIO(); await io.articleSetup(def()); change(io.state);
    expect(() => helper.verifyState(io.state, def(), true, false)).toThrow("article-result-invalid");
  });
});

test("Article validation: attempted but unconfirmed Article is not automatically recovered or resent", async () => {
  const io = fakeIO(); await io.articleSetup(def()); io.calls.length = 0;
  io.journal = { ...helper.newJournal(def()), articleAttempted: true, stage: "attention", reason: "article-result-invalid" };
  const frozen = clone(io.journal.definition);
  expect((await run(io)).reason).toBe("article-outcome-unknown");
  expect(writes(io)).toEqual([]); expect(io.calls).toContain("select");
  expect(io.journal).toMatchObject({ articleAttempted: true, progressAttempted: false, article: null, completedStage: "planned" });
  expect(io.journal.definition).toEqual(frozen);
});

function reconciliationIO() {
  const d = def(), a = articleFacts(d), calls = [];
  let journal = { ...helper.newJournal(d), stage: "attention", articleAttempted: true, reason: "article-result-invalid" };
  const state = { article: a, progress: null, progressResult: null, ...mockArticleEvidence(d, a),
    history: { articleChanges: "1", articleReceipts: "1", articleSetupReceipt: "1",
      progressChanges: "0", progressReceipts: "0", progressSetupReceipt: "0" } };
  const io = {
    acquireJournalLock: async () => { calls.push("lock"); }, releaseJournalLock: async () => { calls.push("unlock"); },
    readJournal: async () => { calls.push("read"); return journal && clone(journal); },
    writeJournal: async value => { calls.push("write"); journal = clone(helper.validateJournal(value)); },
    inspectServer: async (scope, frozen) => {
      calls.push("select"); expect(scope).toEqual({ ownerId: helper.OWNER, articleId: d.articleId });
      expect(frozen).toEqual(d); expect(Object.isFrozen(scope)).toBe(true); expect(Object.isFrozen(frozen)).toBe(true);
      return clone(state);
    }
  };
  return { io, calls, state, get journal() { return journal; }, set journal(value) { journal = clone(value); } };
}
const reconciliationOptions = { reconcileArticleOnly: true, dedicatedTestAccount: true };
const reconciliationEnv = () => ({ LF_PROGRESS_LIVE_TEST: "1", LF_PROGRESS_FIXTURE_PREPARE: "1", LF_PROGRESS_OWNER_A: helper.OWNER });
const reconcile = x => helper.reconcileArticleJournal(reconciliationEnv(), reconciliationOptions, x.io);

moduleTest("Article reconciliation: complete proof advances once, preserving frozen identities and failure history", async () => {
  const x = reconciliationIO(), before = clone(x.journal);
  expect(await reconcile(x)).toMatchObject({ status: "reconciled", mode: "journal-only", completedStage: "article_created",
    articleSetup: 0, progressSeed: 0, productionClientUpdate: 0, productionClientCreate: 0 });
  expect(x.calls).toEqual(["lock", "read", "select", "read", "write", "unlock"]);
  expect(x.journal).toEqual({ ...before, article: x.state.article, stage: "article_created", completedStage: "article_created",
    reason: null, articleReconciliation: { version: 1, previousFailure: {
      stage: before.stage, completedStage: before.completedStage, reason: before.reason } } });
  x.calls.length = 0; const after = clone(x.journal);
  expect(await reconcile(x)).toMatchObject({ status: "reconciled", mode: "verify-only" });
  expect(x.calls).toEqual(["lock", "read", "select", "read", "unlock"]); expect(x.journal).toEqual(after);
});

for (const [name, change] of [
  ["current owner", x => { x.state.article.ownerId = EPOCH; }],
  ["current Article", x => { x.state.article.articleId += "-other"; }],
  ["receipt owner", x => { x.state.articleReceipt.ownerId = EPOCH; }],
  ["receipt Article", x => { x.state.articleReceipt.articleId += "-other"; }],
  ["receipt mutation", x => { x.state.articleReceipt.mutationId = EPOCH; }],
  ["receipt not applied", x => { x.state.articleResult.status = "conflict"; }],
  ["result mutation", x => { x.state.articleResult.mutationId = EPOCH; }],
  ["receipt revision", x => { x.state.articleReceipt.revision = "revision:2"; }],
  ["change cursor", x => { x.state.articleChange.cursor = "cursor:292"; }],
  ["change epoch", x => { x.state.articleChange.readingEpoch = "22222222-2222-4333-8444-555555555555"; }],
  ["change fingerprint", x => { x.state.articleChange.contentFingerprint = "sha256:" + "0".repeat(64); }],
  ["body digest", x => { x.state.article.computedFingerprint = "sha256:" + "0".repeat(64); }],
  ["deleted Article", x => { x.state.article.lifecycle = "deleted"; }],
  ["wrong operation", x => { x.state.articleChange.operation = "delete"; }],
  ["missing change", x => { x.state.articleChange = null; }],
  ["missing receipt", x => { x.state.articleReceipt = null; }],
  ["Progress current exists", x => { x.state.progress = progressFacts(def()); }],
  ["Progress history exists", x => { x.state.history.progressChanges = "1"; }],
  ["orphan Progress result", x => { x.state.progressResult = { status: "applied" }; }]
]) moduleTest(`Article reconciliation: ${name} rejects without a journal write`, async () => {
  const x = reconciliationIO(), before = clone(x.journal); change(x);
  expect((await reconcile(x)).status).toBe("NO-GO"); expect(x.calls).not.toContain("write"); expect(x.journal).toEqual(before);
});

for (const [name, change] of [
  ["missing journal", x => { x.journal = null; }],
  ["journal owner mismatch", x => { x.journal.ownerId = EPOCH; }],
  ["unattempted", x => { x.journal.articleAttempted = false; }],
  ["Progress already attempted", x => { x.journal.progressAttempted = true; }],
  ["not attention", x => { x.journal.stage = "planned"; }],
  ["no failure diagnosis", x => { x.journal.reason = null; }],
  ["malformed audit", x => { x.journal.articleReconciliation = {}; }]
]) moduleTest(`Article reconciliation: ${name} stops before SELECT`, async () => {
  const x = reconciliationIO(); change(x); const before = clone(x.journal);
  expect((await reconcile(x)).status).toBe("NO-GO"); expect(x.calls).toEqual(["lock", "read", "unlock"]);
  expect(x.journal).toEqual(before);
});

moduleTest("Article reconciliation: changed journal during evidence await is never overwritten", async () => {
  const x = reconciliationIO(), inspect = x.io.inspectServer;
  x.io.inspectServer = async (...args) => { const state = await inspect(...args); x.journal.reason = "article-outcome-unknown"; return state; };
  expect((await reconcile(x)).reason).toBe("journal-changed-during-reconciliation");
  expect(x.calls).not.toContain("write"); expect(x.journal.reason).toBe("article-outcome-unknown");
});

moduleTest("Article reconciliation: unavailable evidence and unknown journal write never retry", async () => {
  const unavailable = reconciliationIO(), before = clone(unavailable.journal);
  unavailable.io.inspectServer = async () => { unavailable.calls.push("select"); throw new Error(SECRET); };
  const failure = await reconcile(unavailable);
  expect(failure).toMatchObject({ status: "NO-GO", reason: "reconciliation-evidence-unavailable" });
  expect(JSON.stringify(failure)).not.toContain(SECRET); expect(unavailable.journal).toEqual(before);
  const unknown = reconciliationIO();
  unknown.io.writeJournal = async () => { unknown.calls.push("write"); throw new Error("mock-fsync-error"); };
  expect(await reconcile(unknown)).toMatchObject({ status: "UNKNOWN", reason: "journal-write-outcome-unknown" });
  expect(unknown.calls.filter(x => x === "write")).toHaveLength(1);
});

moduleTest("Article reconciliation: dry-run, gates and mutation-capable IO perform zero operations", async () => {
  for (const [input, opts] of [
    [reconciliationEnv(), {}], [{ ...reconciliationEnv(), LF_PROGRESS_LIVE_TEST: "0" }, reconciliationOptions],
    [{ ...reconciliationEnv(), LF_PROGRESS_FIXTURE_PREPARE: "0" }, reconciliationOptions],
    [{ ...reconciliationEnv(), LF_PROGRESS_OWNER_A: EPOCH }, reconciliationOptions],
    [reconciliationEnv(), { ...reconciliationOptions, dedicatedTestAccount: false }],
    [{ ...reconciliationEnv(), DEBUG: "1" }, reconciliationOptions]
  ]) {
    const x = reconciliationIO(); expect((await helper.reconcileArticleJournal(input, opts, x.io)).status).not.toBe("reconciled");
    expect(x.calls).toEqual([]);
  }
  for (const capability of ["articleSetup", "progressSeed", "openRuntime", "productionDispatch"]) {
    const x = reconciliationIO(); x.io[capability] = () => { throw new Error("Forbidden capability"); };
    expect((await reconcile(x)).reason).toBe("invalid-reconciliation-io"); expect(x.calls).toEqual([]);
  }
});

moduleTest("Article reconciliation: standalone CLI rejects preparation flags and never reads JWT or browser options", async () => {
  const output = [], x = reconciliationIO(), store = { ...x.io }; delete store.inspectServer;
  const input = { ...reconciliationEnv(), get LF_PROGRESS_JWT_A() { throw new Error("Forbidden credential read"); } };
  const deps = { createJournalStore: async () => store, inspectServer: x.io.inspectServer,
    fetchImpl: () => { throw new Error("HTTP forbidden"); }, openRuntime: () => { throw new Error("Browser forbidden"); } };
  for (const args of [[], ["--dry-run"], ["--help"], ["--reconcile-article-only"],
    ["--execute-live-fixture"], ["--cdp", "http://127.0.0.1:9222/"], ["--article-id", ARTICLE],
    ["--reconcile-article-only", "--dry-run"]]) {
    await reconciler.main(input, args, deps, s => output.push(s)); expect(x.calls).toEqual([]);
  }
  const code = await reconciler.main(input, ["--reconcile-article-only", "--dedicated-test-account", "--journal", "/tmp/mock-only/preparation.json"], deps,
    s => output.push(s));
  expect(code).toBe(0); expect(x.calls).toEqual(["lock", "read", "select", "read", "write", "unlock"]);
  expect(output.join("\n")).not.toContain(SECRET);
  const source = await fs.readFile(path.join(__dirname, "../scripts/progress-live-fixture-reconcile.js"), "utf8");
  expect(source).not.toMatch(/require\([^\n]*(progress-live-fixture-adapter|progress-live-fixture-runtime|progress-cloud-live-helpers)/);
  expect(source).not.toMatch(/\b(fetch|randomUUID|articleSetup|progressSeed)\s*\(/);
});

moduleTest("Article reconciliation: real temp journal uses existing exclusive lease and atomic writer", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lingoflow-progress-fixture-"));
  const file = path.join(dir, "preparation.json"), a = await runner.createJournalStore(file), b = await runner.createJournalStore(file);
  const x = reconciliationIO(); await a.acquireJournalLock(); await a.writeJournal(x.journal); await a.releaseJournalLock();
  const io = { acquireJournalLock: () => a.acquireJournalLock(), releaseJournalLock: () => a.releaseJournalLock(),
    readJournal: () => a.readJournal(), writeJournal: j => a.writeJournal(j), inspectServer: x.io.inspectServer };
  await b.acquireJournalLock(); const before = await fs.readFile(file, "utf8");
  expect((await helper.reconcileArticleJournal(reconciliationEnv(), reconciliationOptions, io)).reason).toBe("fixture-journal-busy");
  expect(await fs.readFile(file, "utf8")).toBe(before); await b.releaseJournalLock();
  const epoch = x.state.articleChange.readingEpoch; x.state.articleChange.readingEpoch = "22222222-2222-4333-8444-555555555555";
  expect((await helper.reconcileArticleJournal(reconciliationEnv(), reconciliationOptions, io)).status).toBe("NO-GO");
  expect(await fs.readFile(file, "utf8")).toBe(before); x.state.articleChange.readingEpoch = epoch;
  expect((await helper.reconcileArticleJournal(reconciliationEnv(), reconciliationOptions, io)).status).toBe("reconciled");
  const after = await fs.readFile(file, "utf8"); expect(JSON.parse(after).articleReconciliation.previousFailure.reason).toBe("article-result-invalid");
  expect((await fs.stat(file)).mode & 0o077).toBe(0);
  expect((await helper.reconcileArticleJournal(reconciliationEnv(), reconciliationOptions, io)).mode).toBe("verify-only");
  expect(await fs.readFile(file, "utf8")).toBe(after);
});

moduleTest("Article reconciliation: existing exact SELECT inspector feeds the standalone entry", async () => {
  const x = reconciliationIO(), store = { ...x.io }; delete store.inspectServer;
  let commands = 0;
  const inspectServer = (scope, frozen) => helper.inspectFixtureServer(scope, frozen, {
    readFileImpl: async () => "yebabpjplbgidzwpjhoy",
    execFileImpl: async (command, args, opts) => {
      commands++; expect(command).toBe("supabase");
      expect(args.slice(0, 5)).toEqual(["db", "query", "--linked", "--output", "json"]);
      expect(args).toHaveLength(6); expect(args[5]).toMatch(/^select\b/);
      expect(args[5]).not.toMatch(/\b(insert|update|delete|create|alter|drop|set_config)\b/i);
      expect(args[5]).toContain(`m.mutation_id='${def().articleMutationId}' and m.article_id='${ARTICLE}'`);
      expect(opts.env).not.toHaveProperty("LF_PROGRESS_JWT_A"); expect(opts.env).not.toHaveProperty("LF_PROGRESS_JWT_B");
      return { stdout: JSON.stringify([{ state: x.state }]) };
    }
  });
  let result;
  expect(await reconciler.main(reconciliationEnv(), ["--reconcile-article-only", "--dedicated-test-account",
    "--journal", "/tmp/mock-only/preparation.json"], { createJournalStore: async () => store, inspectServer },
    s => { result = JSON.parse(s); })).toBe(0);
  expect(commands).toBe(1); expect(result.status).toBe("reconciled"); expect(x.journal.completedStage).toBe("article_created");
});

moduleTest("Article reconciliation: schema extension remains compatible with ordinary preparation", async () => {
  const x = reconciliationIO(); await reconcile(x);
  const io = fakeIO(); io.journal = x.journal; Object.assign(io.state, clone(x.state));
  expect((await run(io)).status).toBe("ready"); expect(writes(io)).toEqual(["progress"]);
  expect(io.journal.articleReconciliation).toEqual(x.journal.articleReconciliation);
});

function articleCreatedIO() {
  const io = fakeIO(), x = reconciliationIO();
  io.journal = { ...helper.newJournal(def()), stage: "article_created", completedStage: "article_created",
    articleAttempted: true, article: clone(x.state.article), articleReconciliation: { version: 1,
      previousFailure: { stage: "attention", completedStage: "planned", reason: "article-result-invalid" } } };
  Object.assign(io.state, clone(x.state));
  return io;
}
const diagnosticError = (properties = {}) => Object.assign(new Error(SECRET), properties);
for (const [name, operation, category, inject] of [
  ["runtime open", "runtime-open", "runtime-page-ambiguous", io => {
    io.openRuntime = async () => { throw new Error("existing-runtime-page-not-unique"); }; }],
  ["runtime inspection", "runtime-inspection", "timeout", io => {
    io.runtime.captureScope = async () => { throw diagnosticError({ name: "TimeoutError" }); }; }],
  ["Auth verification", "auth-verification", "http-unavailable", io => {
    io.verifyOwner = async () => { throw new Error("fixture-response-unavailable"); }; }],
  ["database CLI exit", "database-read", "cli-failed", io => {
    io.inspectServer = async () => { throw diagnosticError({ code: 1, stderr: SECRET, stdout: SECRET }); }; }],
  ["database output parser", "database-read", "cli-output-invalid", io => {
    io.inspectServer = async () => { throw new Error(`Project A inspection JSON shape is unsupported (${SECRET})`); }; }],
  ["database connection", "database-read", "network-unavailable", io => {
    io.inspectServer = async () => { throw diagnosticError({ cause: { code: "ECONNREFUSED" } }); }; }],
  ["journal read", "journal-read", "file-not-found", io => {
    io.readJournal = async () => { throw diagnosticError({ code: "ENOENT" }); }; }]
]) moduleTest(`Preparation IO diagnostics: ${name} is classified before any setup or seed`, async () => {
  const io = articleCreatedIO(); inject(io);
  const result = await run(io);
  expect(result).toMatchObject({ status: "NO-GO", reason: "preparation-io-failed",
    diagnostic: { operation, category, progressAttemptedPhase: false } });
  expect(writes(io)).toEqual([]); expect(io.journal.progressAttempted).toBe(false);
  expect(JSON.stringify(result)).not.toContain(SECRET);
  expect(io.journal).not.toHaveProperty("diagnostic");
});

moduleTest("Preparation IO diagnostics: persistence failure marks attempted phase conservatively, with zero sends", async () => {
  const io = articleCreatedIO(), before = clone(io.journal); let writesAttempted = 0;
  io.writeJournal = async () => { writesAttempted++; throw diagnosticError({ code: "EACCES" }); };
  const result = await run(io);
  expect(result.diagnostic).toEqual({ operation: "journal-persistence", category: "permission-denied", progressAttemptedPhase: true });
  expect(writes(io)).toEqual([]); expect(io.journal).toEqual(before);
  expect(writesAttempted).toBe(2); // Original attempted write + unchanged error-bookkeeping write, not a request retry.
  expect(JSON.stringify(result)).not.toContain(SECRET);
});

moduleTest("Preparation IO diagnostics: later error bookkeeping does not replace the primary operation", async () => {
  const io = articleCreatedIO();
  io.inspectServer = async () => { throw diagnosticError({ code: 1 }); };
  io.writeJournal = async () => { throw diagnosticError({ code: "EACCES" }); };
  expect((await run(io)).diagnostic).toEqual({ operation: "database-read", category: "cli-failed", progressAttemptedPhase: false });
  expect(writes(io)).toEqual([]);
});

moduleTest("Preparation IO diagnostics: one mock seed failure cannot be retried by diagnostics", async () => {
  const io = articleCreatedIO();
  io.progressSeed = async () => { io.calls.push("progress"); throw new Error("fixture-outcome-unknown"); };
  const first = await run(io);
  expect(first.diagnostic).toEqual({ operation: "progress-seed", category: "timeout", progressAttemptedPhase: true });
  expect(writes(io)).toEqual(["progress"]); expect(io.journal.progressAttempted).toBe(true);
  expect((await run(io)).reason).toBe("progress-outcome-unknown"); expect(writes(io)).toEqual(["progress"]);
});

moduleTest("Preparation IO diagnostics: allowlisted output never emits raw exception properties", () => {
  for (const [error, operation, category] of [
    [new SyntaxError(SECRET), "auth-verification", "json-invalid"],
    [diagnosticError({ name: "AbortError" }), "auth-verification", "timeout"],
    [diagnosticError({ code: SECRET, name: SECRET, stack: SECRET, response: SECRET }), SECRET, "unknown-io"],
    [SECRET, "database-read", "unknown-io"],
    [null, "database-read", "unknown-io"],
    [new Error("runtime-scope-changed"), "runtime-inspection", "validation-failed"]
  ]) {
    const result = helper.preparationDiagnostic(error, operation, false);
    expect(result.category).toBe(category); expect(Object.keys(result)).toEqual(["operation", "category", "progressAttemptedPhase"]);
    expect(JSON.stringify(result)).not.toContain(SECRET);
  }
});

moduleTest("Preparation IO diagnostics: adapter filesystem failure returns a safe phase without creating a store", async () => {
  let stores = 0;
  const result = await runManualPreparation(env(), { ...options, executeLiveFixture: true, journalPath: "/tmp/mock-only/preparation.json",
    cdpURL: "http://127.0.0.1:9222/", runtimeURL: "http://127.0.0.1:4173/" }, {
    files: { readFile: async () => { throw diagnosticError({ code: "EPERM" }); } },
    createJournalStore: async () => { stores++; throw new Error("Forbidden store"); },
    fetchImpl: async () => { throw new Error("Forbidden request"); }, openRuntime: async () => { throw new Error("Forbidden browser"); }
  });
  expect(result).toMatchObject({ reason: "fixture-adapter-unavailable", diagnostic: {
    operation: "adapter-project-read", category: "permission-denied", progressAttemptedPhase: false } });
  expect(stores).toBe(0); expect(JSON.stringify(result)).not.toContain(SECRET);
});

moduleTest("Preparation IO diagnostics: adapter journal-store failure does not access HTTP or a browser", async () => {
  const result = await runManualPreparation(env(), { ...options, executeLiveFixture: true, journalPath: "/tmp/mock-only/preparation.json",
    cdpURL: "http://127.0.0.1:9222/", runtimeURL: "http://127.0.0.1:4173/" }, {
    files: { readFile: async () => "yebabpjplbgidzwpjhoy" },
    createJournalStore: async () => { throw diagnosticError({ code: "ENOENT" }); },
    fetchImpl: async () => { throw new Error("Forbidden request"); }, openRuntime: async () => { throw new Error("Forbidden browser"); }
  });
  expect(result.diagnostic).toEqual({ operation: "journal-store-open", category: "file-not-found", progressAttemptedPhase: false });
  expect(JSON.stringify(result)).not.toContain(SECRET);
});

moduleTest("Preparation IO diagnostics: success keeps the original budget and journal schema", async () => {
  const io = articleCreatedIO(); expect((await run(io)).status).toBe("ready");
  expect(writes(io)).toEqual(["progress"]); expect(io.journal).not.toHaveProperty("diagnostic");
  expect(helper.validateJournal(io.journal)).toEqual(io.journal);
});

for (const [name, change, opts] of [
  ["missing LIVE gate", e => { delete e.LF_PROGRESS_LIVE_TEST; }],
  ["missing fixture gate", e => { delete e.LF_PROGRESS_FIXTURE_PREPARE; }],
  ["missing dedicated flag", () => {}, { ...options, dedicatedTestAccount: false }],
  ["wrong owner", e => { e.LF_PROGRESS_OWNER_A = EPOCH; }],
  ["wrong project", e => { e.LF_SUPABASE_URL = "https://other.invalid"; }],
  ["debug recording", e => { e.DEBUG = "*"; }],
  ["malformed fixture ID", () => {}, { ...options, articleId: "b3-contract-old" }]
]) test(`${name} fails with zero server writes`, async () => {
  const io = fakeIO(), input = env(); change(input);
  expect((await run(io, input, opts || options)).status).toBe("NO-GO"); expect(writes(io)).toEqual([]);
});

test("JWT identity, not dedicated flag, is authority", async () => {
  const io = fakeIO(); io.verifyOwner = async () => EPOCH;
  expect((await run(io)).reason).toBe("authenticated-owner-mismatch"); expect(writes(io)).toEqual([]);
});
test("CLI defaults to dry run even with all gates and injected IO", async () => {
  const output = [];
  const io = fakeIO();
  expect(await runner.main(env(), ["--dedicated-test-account"], io, s => output.push(s))).toBe(0);
  expect(output.join("")).toContain("DRY-RUN"); expect(output.join("")).not.toContain(SECRET); expect(io.calls).toEqual([]);
});
test("fixed content: twenty paragraphs, stable UTF-8 digest, independent frozen setup IDs", async () => {
  const d = def(); expect(Object.isFrozen(d)).toBe(true); expect(helper.CONTENT.split("\n\n")).toHaveLength(20);
  expect(helper.BYTES).toBeGreaterThan(5000); expect(helper.BYTES).toBeLessThan(1048576);
  expect(helper.CONTENT).not.toMatch(/2026|Conflict|Account Switch|oversized|size gate/);
  expect(d.articleMutationId).not.toBe(d.progressMutationId);
});
test("single setup seams use existing helpers; absent is test seed only; mutation budget one each", async () => {
  const calls = []; const who = { owner: helper.OWNER, jwt: SECRET };
  const adapter = helper.serverContractAdapter({ articlePush: async (...args) => calls.push(args),
    progressPush: async (...args) => calls.push(args) }, who, env(), options);
  const d = def(); await adapter.articleSetup(d); await adapter.progressSeed(d, articleFacts(d));
  expect(calls[0].slice(1, 3)).toEqual([ARTICLE, "put"]); expect(calls[0][4]).toBeNull();
  expect(calls[1][2]).toMatchObject({ expectedState: "absent", expectedProgressRevision: null, progress: 0.2, paragraphIndex: 4 });
  expect(calls[0][5]).not.toBe(calls[1][3]);
  await expect(adapter.articleSetup(d)).rejects.toThrow("article-outcome-unknown");
  await expect(adapter.progressSeed(d, articleFacts(d))).rejects.toThrow("progress-outcome-unknown"); expect(calls).toHaveLength(2);
});
for (const name of ["articleChanges", "articleReceipts", "progressChanges", "progressReceipts"]) {
  test(`${name} history collision rejects fresh identity`, async () => {
    const io = fakeIO(); io.state.history[name] = "1";
    expect((await run(io)).status).toBe("NO-GO"); expect(writes(io)).toEqual([]);
  });
}
test("existing Article collision cannot be overwritten", async () => {
  const io = fakeIO(); io.state.article = articleFacts(def());
  expect((await run(io)).status).toBe("NO-GO"); expect(writes(io)).toEqual([]);
});
test("mock full preparation: one Article, one seed, fresh SELECT, local seed, no production path", async () => {
  const io = fakeIO(); const result = await run(io);
  expect(result.status).toBe("ready"); expect(writes(io)).toEqual(["article", "progress"]);
  expect(io.journal.stage).toBe("ready"); expect(result.productionClientUpdate).toBe(0); expect(result.productionClientCreate).toBe(0);
  expect(io.calls.indexOf("observation")).toBeGreaterThan(io.calls.lastIndexOf("select"));
  expect(io.journal.article.cursor).toBe("cursor:9007199254740993"); expect(io.journal.progress.cursor).toBe("cursor:9007199254740995");
});
test("malformed Article response stops; exact frozen identity survives", async () => {
  const io = fakeIO(), original = io.articleSetup;
  io.articleSetup = async d => ({ ...await original(d), revision: 1 });
  expect((await run(io)).reason).toBe("article-result-invalid"); expect(writes(io)).toEqual(["article"]);
  expect(io.journal.definition.articleId).toBe(ARTICLE); expect(io.journal.articleAttempted).toBe(true);
});
test("Article accepted, Progress failure persists partial journal; rerun SELECT first, no blind retry/new ID", async () => {
  const io = fakeIO(); io.progressSeed = async () => { io.calls.push("progress"); throw new Error(SECRET); };
  expect((await run(io)).status).toBe("NO-GO"); expect(io.journal.stage).toBe("partial");
  expect(io.journal.article.revision).toBe("revision:1"); const frozen = clone(io.journal.definition); io.calls.length = 0;
  expect((await run(io)).reason).toBe("progress-outcome-unknown"); expect(writes(io)).toEqual([]);
  expect(io.calls).toContain("select"); expect(io.journal.definition).toEqual(frozen);
});
test("successful server stages survive generation interruption; resume same identity under fresh scope", async () => {
  const io = fakeIO(); const original = io.runtime.inspectRuntime;
  io.runtime.inspectRuntime = async () => { io.scope.generation++; return original(); };
  expect((await run(io)).reason).toBe("runtime-scope-changed"); expect(io.journal.progress).toBeTruthy();
  io.runtime.inspectRuntime = original; io.calls.length = 0;
  expect((await run(io)).status).toBe("ready"); expect(writes(io)).toEqual([]);
});
for (const [name, change] of [
  ["epoch mismatch", s => { s.article.readingEpoch = "22222222-2222-4333-8444-555555555555"; }],
  ["fingerprint mismatch", s => { s.article.contentFingerprint = "sha256:" + "0".repeat(64); }]
]) test(`${name} in reverified parent prevents Progress seed`, async () => {
  const io = fakeIO(), original = io.inspectServer; let reads = 0;
  io.inspectServer = async () => { const s = await original(); if (++reads === 3) change(s); return s; };
  expect((await run(io)).status).toBe("NO-GO"); expect(writes(io)).toEqual(["article"]);
});
test("illegal checkpoint cannot reach the seed helper", async () => {
  const calls = []; const adapter = helper.serverContractAdapter({ articlePush: async () => {}, progressPush: async () => calls.push(1) },
    { owner: helper.OWNER, jwt: SECRET }, env(), options);
  for (const paragraphIndex of [-1, 20, 2147483648]) await expect(adapter.progressSeed({ ...def(), paragraphIndex }, articleFacts(def()))).rejects.toThrow();
  expect(calls).toEqual([]);
});
for (const [name, mutate] of [
  ["local Article missing", l => { l.articleActive = false; }],
  ["local epoch mismatch", l => { l.parent.readingEpoch = helper.OWNER; }],
  ["local fingerprint mismatch", l => { l.contentFingerprint = "sha256:" + "0".repeat(64); }],
  ["bootstrap unsafe", l => { l.bootstrapSafe = false; }],
  ["local conflict", l => { l.hasConflict = true; }],
  ["pending Article mutation", l => { l.hasMutation = true; }],
  ["existing pending movement", l => { l.pendingMovement = true; }],
  ["binding missing", l => { l.bindingId = null; }]
]) test(`${name} stops before observation seed`, async () => {
  const io = fakeIO(); io.runtime.inspectRuntime = async () => { const l = io.local(); mutate(l); return l; };
  expect((await run(io)).reason).toBe("local-article-not-ready"); expect(io.calls).not.toContain("observation");
});
test("fresh server mismatch immediately before observation blocks local write", async () => {
  const io = fakeIO(); const original = io.inspectServer; let reads = 0;
  io.inspectServer = async () => { const s = await original(); if (++reads === 5) s.progress.progress = 0.4; return s; };
  expect((await run(io)).status).toBe("NO-GO"); expect(io.calls).not.toContain("observation");
});
test("completed journal rerun is verify-only, no setup or observation writes", async () => {
  const io = fakeIO(); await run(io); io.calls.length = 0;
  expect((await run(io)).mode).toBe("verify-only"); expect(writes(io)).toEqual([]); expect(io.calls).not.toContain("observation");
});
test("journal/server contradiction and unknown CLI shapes fail closed", async () => {
  const io = fakeIO(); await run(io); io.calls.length = 0; io.state.progress.cursor = "cursor:9999999999999999";
  expect((await run(io)).status).toBe("NO-GO"); expect(writes(io)).toEqual([]);
  const parse = require("./progress-cloud-live-helpers").parseLinkedStateOutput;
  expect(() => parse('{"data":[]}')).toThrow();
});
test("fixed SELECT with bigint strings, checked linked Project A, no JWT passed to CLI", async () => {
  const d = def(), sql = helper.inspectionSQL(d);
  expect(sql).not.toMatch(/\b(insert|update|delete|create|alter|drop|set_config)\b/i);
  expect(sql).toContain("count(*)::text"); expect(sql).toContain("server_revision::text");
  expect(sql).toContain("'articleReceipt'"); expect(sql).toContain("'articleChange'");
  expect(sql).toContain("c.owner_id=m.owner_id and c.article_id=m.article_id");
  expect(sql).toContain("c.cursor=m.resulting_cursor and c.revision=m.resulting_revision");
  expect(sql).toContain(`m.mutation_id='${d.articleMutationId}' and m.article_id='${d.articleId}'`);
  expect(sql).not.toContain(SECRET); const io = fakeIO(); let calls = 0;
  const inspected = await helper.inspectFixtureServer({ ownerId: helper.OWNER, articleId: ARTICLE }, d, {
    readFileImpl: async () => "yebabpjplbgidzwpjhoy",
    execFileImpl: async (file, args, opts) => { calls++; expect(file).toBe("supabase");
      expect(args.slice(0, 5)).toEqual(["db", "query", "--linked", "--output", "json"]);
      expect(opts.env).not.toHaveProperty("LF_PROGRESS_JWT_A"); return { stdout: JSON.stringify([{ state: io.state }]) }; } });
  expect(inspected).toEqual(io.state); expect(calls).toBe(1);
  await expect(helper.inspectFixtureServer({ ownerId: helper.OWNER, articleId: ARTICLE }, d,
    { readFileImpl: async () => "wrong" })).rejects.toThrow("linked-project-mismatch");
});
test("private temp journal: atomic safe roundtrip, no credentials, malformed unknown keys rejected", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lingoflow-progress-fixture-"));
  const file = path.join(dir, "preparation.json"), store = await runner.createJournalStore(file);
  await expect(store.readJournal()).rejects.toThrow("fixture-journal-lock-required");
  await store.acquireJournalLock();
  try {
    expect(await store.readJournal()).toBeNull(); const journal = helper.newJournal(def());
    await store.writeJournal(journal); expect(await store.readJournal()).toEqual(journal);
    expect((await fs.readFile(file, "utf8"))).not.toContain(SECRET); expect((await fs.stat(file)).mode & 0o077).toBe(0);
    await expect(store.writeJournal({ ...journal, jwt: SECRET })).rejects.toThrow();
    await expect(runner.createJournalStore(path.resolve("preparation.json"))).rejects.toThrow();
  } finally { await store.releaseJournalLock(); }
});
test("journal exclusive lease rejects concurrent runner and stale lock, without changing frozen identity", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lingoflow-progress-fixture-"));
  const file = path.join(dir, "preparation.json"), a = await runner.createJournalStore(file), b = await runner.createJournalStore(file);
  await a.acquireJournalLock();
  await a.writeJournal(helper.newJournal(def()));
  await expect(b.acquireJournalLock()).rejects.toThrow("fixture-journal-busy");
  const frozen = await fs.readFile(file, "utf8");
  await a.releaseJournalLock();
  await b.acquireJournalLock();
  expect((await b.readJournal()).definition.articleId).toBe(ARTICLE);
  await b.releaseJournalLock();
  await fs.writeFile(path.join(dir, ".preparation.lock"), "", { flag: "wx", mode: 0o600 });
  await expect(a.acquireJournalLock()).rejects.toThrow("fixture-journal-busy");
  expect(await fs.readFile(file, "utf8")).toBe(frozen);
});
test("safety config and production isolation are explicit; no auto wiring / cleanup", async () => {
  const config = require("../playwright.progress-fixture.config");
  expect(config.use).toMatchObject({ trace: "off", video: "off", screenshot: "off" });
  for (const file of ["progress-live-fixture-helpers.js", "progress-live-fixture-runtime.js"]) {
    const source = await fs.readFile(path.join(__dirname, file), "utf8");
    expect(source).not.toMatch(/\.(dispatchProgressCloudAttempt|prepareProgressCloudAttempt|reserveCloudAttemptForDispatch|cleanup|progressPull|progressInventory)\s*\(/);
  }
  const index = await fs.readFile(path.join(__dirname, "../index.html"), "utf8");
  expect(index).not.toContain("progress-live-fixture");
});

for (const crash of ["planned", "attempted-before-http", "article-http-unknown", "article-before-accepted-journal",
  "article-accepted-before-progress", "progress-http-unknown", "progress-before-accepted-journal"]) {
  test(`journal crash window ${crash}: frozen identity, verify first, no blind resend`, async () => {
    const io = fakeIO(), write = io.writeJournal, article = io.articleSetup, progress = io.progressSeed;
    let powered = true, first = true;
    const die = () => { powered = false; throw new Error("mock-process-crash"); };
    io.writeJournal = async j => {
      if (!powered) throw new Error("mock-disk-offline");
      if (first && ((crash === "article-before-accepted-journal" && j.article) ||
          (crash === "progress-before-accepted-journal" && j.progress))) die();
      await write(j);
      if (first && ((crash === "planned" && !j.articleAttempted) ||
          (crash === "attempted-before-http" && j.articleAttempted) ||
          (crash === "article-accepted-before-progress" && j.completedStage === "article_created"))) die();
    };
    io.articleSetup = async d => {
      if (first && crash === "article-http-unknown") { io.calls.push("article"); die(); }
      return article(d);
    };
    io.progressSeed = async d => {
      const result = await progress(d); if (first && crash === "progress-http-unknown") die(); return result;
    };
    expect((await run(io)).status).toBe("NO-GO");
    const frozen = clone(io.journal.definition);
    powered = true; first = false; io.calls.length = 0;
    const result = await run(io);
    expect(io.journal.definition).toEqual(frozen);
    const read = io.calls.indexOf("select"); expect(read).toBeGreaterThanOrEqual(0);
    for (const send of ["article", "progress"]) if (io.calls.includes(send)) expect(io.calls.indexOf(send)).toBeGreaterThan(read);
    if (["planned", "article-accepted-before-progress"].includes(crash)) expect(result.status).toBe("ready");
    else { expect(result.status).toBe("NO-GO"); expect(writes(io)).toEqual([]); }
  });
}

// Actual browser IndexedDB, but MOCK auth/server and no external HTTP.
async function browserFixture(page, backupResume = false) {
  await trapProgressNetwork(page); await page.goto("/");
  const d = def();
  const input = await page.evaluate(async input => {
    const repo = window.LingoFlowSyncStateRepository, lib = window.LingoFlowArticleLibrary;
    const owner = { ownerId: input.ownerId, bindingId: "fixture-binding" };
    window.fixtureAuth = { status: "authenticated", user: { id: owner.ownerId } };
    window.LingoFlowSupabaseAuth = { getState: () => window.fixtureAuth };
    await repo.bindWorkspace(owner);
    const projection = { id: input.def.articleId, title: "Progress LIVE Fixture A",
      content: input.content, sourceType: "paste", createdAt: input.def.createdAt, updatedAt: input.def.createdAt, deletedAt: null };
    if (input.backupResume) {
      const restored = await lib.restoreArticle({ ...projection, lastReadAt: input.def.createdAt,
        reading: { progress: 0, paragraphIndex: 0, updatedAt: null,
          resume: LingoFlowReadingResume.createCheckpoint({ progress: 0.6, paragraphIndex: 12 }, input.def.contentDigest) } });
      if (restored.status !== "restored") throw new Error("MOCK Backup setup did not import Resume");
    } else await lib.commitArticleSyncProjection(input.def.articleId, null, projection);
    await repo.bindArticleRemoteRevision(owner.ownerId, owner.bindingId, input.def.articleId, "revision:1", "a".repeat(64), "active", {
      articleRevision: "revision:1", readingEpoch: input.epoch, contentFingerprint: input.def.contentDigest, lifecycle: "active" });
    const bootstrap = await repo.beginArticleBootstrap(owner.ownerId, owner.bindingId);
    const db = await repo.openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("control", "readwrite");
      tx.objectStore("control").put({ ...bootstrap.state, status: "complete", phase: "complete", finalCursor: "cursor:0",
        pendingCursor: null, pendingHasMore: false, issueCount: 0 }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
    await lib.getProgressContext(input.def.articleId, owner);
    window.fixtureSnapshot = async () => {
      const db = await repo.openDatabase();
      const rows = await new Promise((resolve, reject) => {
        const stores = Array.from(db.objectStoreNames), tx = db.transaction(stores, "readonly"), result = {};
        for (const name of stores) tx.objectStore(name).getAll().onsuccess = e => { result[name] = e.target.result; };
        tx.oncomplete = () => resolve(result); tx.onerror = () => reject(tx.error);
      });
      return { rows, article: await lib.getArticle(input.def.articleId) };
    };
    return { ownerId: owner.ownerId, articleId: input.def.articleId };
  }, { ownerId: helper.OWNER, def: d, content: helper.CONTENT, epoch: EPOCH, backupResume });
  const base = await page.evaluate(inspectExistingRuntime, { ...input, scopeOnly: true });
  return { gates: { live: true, fixture: true, dedicated: true }, definition: d, runtimeIdentity: "fixture-runtime",
    baseline: { ...base, runtimeIdentity: "fixture-runtime" }, server: { article: articleFacts(d), progress: progressFacts(d) } };
}

test("real IDB stable observation seed commits once: Resume/desired/attempt/outbox unchanged", async ({ page }) => {
  const input = await browserFixture(page), before = await page.evaluate(() => fixtureSnapshot());
  expect(await seedFromMockVerification(page, input)).toEqual({ status: "recorded" });
  const after = await page.evaluate(() => fixtureSnapshot());
  const observations = after.rows.progressRemoteObservations; after.rows.progressRemoteObservations = before.rows.progressRemoteObservations;
  expect(after).toEqual(before); expect(observations).toHaveLength(1);
  expect(observations[0]).toMatchObject({ revision: "revision:1", cursor: "cursor:9007199254740995" });
  expect(await seedFromMockVerification(page, input)).toEqual({ status: "unchanged" });
  expect(page.__realProgress).toEqual([]);
});
for (const kind of ["same-user-relogin", "token-refresh", "account-switch", "A-B-A", "page-identity"]) {
  test(`observation put queued then ${kind} before commit aborts entire transaction`, async ({ page }) => {
    const input = await browserFixture(page), before = await page.evaluate(() => fixtureSnapshot());
    await page.evaluate(kind => {
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        const req = original.apply(this, args);
        if (this.name === "progressRemoteObservations") req.addEventListener("success", () => {
          const event = (status, ownerId = "db4f9c1c-4563-47a9-8649-150a4fb87a6a") => {
            window.fixtureAuth = { status, user: status === "authenticated" ? { id: ownerId } : null };
            window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: { status } }));
          };
          if (kind === "account-switch") void window.LingoFlowProgressLocalDesired.prepareAccountSwitch();
          else if (kind === "page-identity") window.dispatchEvent(new Event("pagehide"));
          else if (kind === "token-refresh") event("authenticated");
          else if (kind === "A-B-A") {
            event("authenticated", "22222222-2222-4333-8444-555555555555"); event("authenticated");
          }
          else { event("signed-out"); event("authenticated"); }
        });
        return req;
      };
    }, kind);
    expect((await seedFromMockVerification(page, input)).status).toBe("blocked");
    expect(await page.evaluate(() => fixtureSnapshot())).toEqual(before); expect(page.__realProgress).toEqual([]);
  });
}
test("same-owner generation changes BEFORE transaction rejects without writes", async ({ page }) => {
  const input = await browserFixture(page), before = await page.evaluate(() => fixtureSnapshot());
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: { status: "authenticated" } })));
    expect((await seedFromMockVerification(page, input)).status).toBe("blocked");
  expect(await page.evaluate(() => fixtureSnapshot())).toEqual(before);
});
test("binding replacement after scope capture cannot commit old observation", async ({ page }) => {
  const input = await browserFixture(page);
  await page.evaluate(async () => {
    const repo = window.LingoFlowSyncStateRepository, db = await repo.openDatabase();
    await new Promise(resolve => {
      const tx = db.transaction("control", "readwrite"), store = tx.objectStore("control"), read = store.get("workspace-binding");
      read.onsuccess = () => store.put({ ...read.result, bindingId: "replacement-binding" }); tx.oncomplete = resolve;
    });
  });
  const before = await page.evaluate(() => fixtureSnapshot());
    expect((await seedFromMockVerification(page, input)).status).toBe("blocked");
  expect(await page.evaluate(() => fixtureSnapshot())).toEqual(before);
});
for (const [kind, change] of [
  ["missing test gate", i => { i.gates.fixture = false; }],
  ["wrong owner", i => { i.baseline.ownerId = EPOCH; }],
  ["wrong Article", i => { i.definition = { ...i.definition, articleId: "b3-contract-old" }; }],
  ["wrong epoch", i => { i.server.progress.parentReadingEpoch = helper.OWNER; }],
  ["wrong fingerprint", i => { i.server.progress.contentFingerprint = "sha256:" + "0".repeat(64); }],
  ["malformed checkpoint", i => { i.server.progress.paragraphIndex = -1; }],
  ["wrong scope token", i => { i.baseline.scopeToken = "different"; }],
  ["wrong runtime identity", i => { i.runtimeIdentity = "lost"; }]
]) test(`page seed ${kind} rejects with no observation or local asset effects`, async ({ page }) => {
  const input = await browserFixture(page), before = await page.evaluate(() => fixtureSnapshot()); change(input);
    expect((await seedFromMockVerification(page, input)).status).toBe("blocked");
  expect(await page.evaluate(() => fixtureSnapshot())).toEqual(before);
});
test("default capture response shape and unguarded observation writer remain compatible", async ({ page }) => {
  const input = await browserFixture(page);
  const result = await page.evaluate(async input => {
    const flow = window.LingoFlowProgressLocalDesired, repo = window.LingoFlowSyncStateRepository;
    const context = await flow.captureCloudResponseContext(input.baseline.ownerId, input.baseline.bindingId);
    const p = input.server.progress;
    const result = await repo.recordProgressRemoteObservation(input.baseline.ownerId, input.baseline.bindingId, input.definition.articleId,
      { kind: "revision", revision: p.revision, cursor: p.cursor, parentReadingEpoch: p.parentReadingEpoch,
        contentFingerprint: p.contentFingerprint, checkpoint: { progress: p.progress, paragraphIndex: p.paragraphIndex } });
    return { keys: Object.keys(context), status: result.status };
  }, input);
  expect(result).toEqual({ keys: ["ownerId", "bindingId", "generation"], status: "recorded" });
});

// Minimal manual adapter: Node HTTP is explicitly MOCK, never native fetch.
const manualOptions = () => ({ ...options, executeLiveFixture: true,
  journalPath: "/tmp/lingoflow-progress-fixture-mock/preparation.json",
  cdpURL: "http://127.0.0.1:19993/", runtimeURL: "http://127.0.0.1:4173/" });
function manualDeps(io, requests) {
  return {
    files: { readFile: async () => "yebabpjplbgidzwpjhoy" },
    createJournalStore: async () => io,
    inspectServer: io.inspectServer, openRuntime: async () => io.runtime,
    fetchImpl: async (url, init) => {
      requests.push(url.split("/").pop());
      expect(init.redirect).toBe("error");
      const wire = init.body && JSON.parse(init.body);
      if (url.endsWith("/user")) return { ok: true, json: async () => ({ id: helper.OWNER }) };
      expect(wire.p_expected_owner_id).toBe(helper.OWNER);
      expect(wire.p_mutation.articleId).toBe(io.journal.definition.articleId);
      if (url.endsWith("lingoflow_article_sync_push")) {
        expect(wire.p_mutation).toMatchObject({ operation: "put", baseRevision: null,
          mutationId: io.journal.definition.articleMutationId });
        return { ok: true, json: async () => io.articleSetup(io.journal.definition) };
      }
      expect(wire.p_mutation).toMatchObject({ expectedState: "absent", expectedProgressRevision: null,
        progress: 0.2, paragraphIndex: 4, mutationId: io.journal.definition.progressMutationId });
      return { ok: true, json: async () => io.progressSeed(io.journal.definition) };
    }
  };
}
test("manual adapter mock setup budgets 1/1/0/0, then verified observation and Resume", async () => {
  const io = fakeIO(), requests = [], deps = manualDeps(io, requests);
  const result = await runManualPreparation(env(), manualOptions(), deps);
  expect(result).toMatchObject({ status: "ready", resumeRestored: true, productionClientUpdate: 0, productionClientCreate: 0 });
  expect(requests).toEqual(["user", "lingoflow_article_sync_push", "lingoflow_progress_sync_push"]);
  expect(io.calls.indexOf("resume")).toBeGreaterThan(io.calls.indexOf("observation"));
  requests.length = 0;
  expect((await runManualPreparation(env(), manualOptions(), deps)).mode).toBe("verify-only");
  expect(requests).toEqual(["user"]); // No setup retry or client UPDATE.
});
test("manual execution gates and help perform zero IO and never read credentials", async () => {
  const io = fakeIO(), requests = [], deps = manualDeps(io, requests);
  const forbiddenEnv = new Proxy({}, { get() { throw new Error("Credential value read on dry run"); } });
  expect((await runManualPreparation(forbiddenEnv, {}, deps)).status).toBe("DRY-RUN");
  const output = [];
  expect(await runner.main(forbiddenEnv, ["--help"], deps, s => output.push(s))).toBe(0);
  expect(output.join("")).toContain("--execute-live-fixture");
  for (const patch of [{ dedicatedTestAccount: false }, { cdpURL: "https://external.invalid/" },
    { runtimeURL: "http://127.0.0.1:4173/?wrong=1" }, { journalPath: undefined }, { articleId: "ordinary-user-article" }]) {
    expect((await runManualPreparation(env(), { ...manualOptions(), ...patch }, deps)).status).toBe("NO-GO");
  }
  expect(requests).toEqual([]); expect(io.calls).toEqual([]);
  expect(() => runner.optionsFromArgs(["--dry-run", "--execute-live-fixture"])).toThrow();
});
test("unknown HTTP seed preserves attempted journal and is never automatically retried", async () => {
  const io = fakeIO(), requests = [], deps = manualDeps(io, requests), http = deps.fetchImpl;
  deps.fetchImpl = (url, init) => {
    if (url.endsWith("lingoflow_progress_sync_push")) { requests.push("unknown-progress"); throw new Error(SECRET); }
    return http(url, init);
  };
  const first = await runManualPreparation(env(), manualOptions(), deps);
  expect(first.status).toBe("NO-GO"); expect(JSON.stringify(first)).not.toContain(SECRET);
  expect(io.journal.progressAttempted).toBe(true); expect(io.journal.stage).toBe("partial");
  expect((await runManualPreparation(env(), manualOptions(), deps)).reason).toBe("progress-outcome-unknown");
  expect(requests.filter(name => name === "unknown-progress")).toHaveLength(1);
  expect(io.calls).not.toContain("resume");
});

async function restoreBrowserFixture(page, change = null, backupResume = false) {
  const input = await browserFixture(page, backupResume);
  if (change) await change(input);
  const io = fakeIO(), d = input.definition;
  io.state.article = articleFacts(d); io.state.progress = progressFacts(d);
  io.state.history = Object.fromEntries(Object.keys(io.state.history).map(key => [key, "1"]));
  Object.assign(io.state, mockArticleEvidence(d, io.state.article));
  io.state.progressResult = { ...io.state.progress, status: "applied", mutationId: d.progressMutationId };
  io.journal = { ...helper.newJournal(d), stage: "progress_seeded", completedStage: "progress_seeded",
    articleAttempted: true, progressAttempted: true, article: io.state.article, progress: io.state.progress };
  io.openRuntime = scope => openFixtureRuntimeSession(scope,
    { cdpURL: "http://127.0.0.1:19993/", runtimeURL: "http://127.0.0.1:4173/" });
  const before = await page.evaluate(() => fixtureSnapshot());
  const beforeFence = await page.evaluate(async id => (await LingoFlowArticleLibrary.getProgressContext(id,
    { ownerId: "db4f9c1c-4563-47a9-8649-150a4fb87a6a", bindingId: "fixture-binding" }, { initialize: false })).fence, ARTICLE);
  const result = await helper.runPreparation(env(), { ...options, restoreResume: true }, io);
  const afterFence = await page.evaluate(async id => (await LingoFlowArticleLibrary.getProgressContext(id,
    { ownerId: "db4f9c1c-4563-47a9-8649-150a4fb87a6a", bindingId: "fixture-binding" }, { initialize: false })).fence, ARTICLE);
  return { input, io, before, beforeFence, afterFence, result, after: await page.evaluate(() => fixtureSnapshot()) };
}
test("verified 20% restores Resume atomically without furthest/lastReadAt/desired/outbox/attempt changes", async ({ page }) => {
  const { io, before, after, result, beforeFence, afterFence } = await restoreBrowserFixture(page, async () => {
    // Existing furthest is preserved, not max'ed into Resume.
    await page.evaluate(async id => LingoFlowArticleLibrary.updateArticleReading(id,
      { progress: 0.8, paragraphIndex: 15, updatedAt: "2026-10-01T00:00:00.000Z" }), ARTICLE);
  });
  expect(result).toMatchObject({ status: "ready", resumeRestored: true });
  expect(after.article.reading.resume).toEqual({ progress: 0.2, paragraphIndex: 4,
    contentFingerprint: helper.DIGEST, updatedAt: TIME });
  const comparable = clone(after); delete comparable.article.reading.resume;
  comparable.rows.progressRemoteObservations = before.rows.progressRemoteObservations;
  expect(comparable).toEqual(before); expect(page.__realProgress).toEqual([]);
  expect(afterFence).toEqual({ ...beforeFence, resumeRevision: beforeFence.resumeRevision + 1, action: null });
  expect((await helper.runPreparation(env(), { ...options, restoreResume: true }, io)).mode).toBe("verify-only");
  expect(await page.evaluate(() => fixtureSnapshot())).toEqual(after);
});
for (const kind of ["confirmed-movement", "legacy-resume", "backup-resume", "active-reader", "action-fence", "wrong-owner", "wrong-epoch"]) {
  test(`fixture restore ${kind} cannot overwrite local reading`, async ({ page }) => {
    const { result, before, after } = await restoreBrowserFixture(page, async () => {
      await page.evaluate(async ({ kind, id, fp, epoch }) => {
        const lib = LingoFlowArticleLibrary, repo = LingoFlowSyncStateRepository;
        if (kind === "confirmed-movement") await LingoFlowProgressLocalDesired.writeRealMovement(id,
          LingoFlowReadingResume.createCheckpoint({ progress: 0.6, paragraphIndex: 12 }, fp));
        else if (kind === "legacy-resume" || kind === "backup-resume") {
          const resume = LingoFlowReadingResume.createCheckpoint({ progress: 0.6, paragraphIndex: 12 }, fp);
          if (kind !== "backup-resume") await lib.updateArticleReading(id, { resume });
          if ((await lib.getArticle(id)).reading.resume?.progress !== 0.6) throw new Error("MOCK existing Resume missing");
        } else if (kind === "active-reader") readingProgressSession = { articleId: id, resumeDirty: true };
        else if (kind === "wrong-owner") {
          window.fixtureAuth = { status: "authenticated", user: { id: "22222222-2222-4333-8444-555555555555" } };
        } else if (kind === "wrong-epoch") await repo.recordArticleServerReadingContext(
          "db4f9c1c-4563-47a9-8649-150a4fb87a6a", "fixture-binding", id,
          { articleRevision: "revision:2", readingEpoch: epoch, contentFingerprint: fp, lifecycle: "active" });
        else {
          const db = await lib.openDatabase();
          await new Promise(resolve => {
            const tx = db.transaction("progressFences", "readwrite"), store = tx.objectStore("progressFences"), req = store.get(id);
            req.onsuccess = () => store.put({ ...req.result, action: { localSeq: 999 } }); tx.oncomplete = resolve;
          });
        }
      }, { kind, id: ARTICLE, fp: helper.DIGEST, epoch: helper.OWNER });
    }, kind === "backup-resume");
    expect(result.status).toBe("NO-GO"); expect(after.article).toEqual(before.article);
    for (const name of ["progressDesired", "progressCloudAttempts", "articleOutbox"]) expect(after.rows[name]).toEqual(before.rows[name]);
    expect(page.__realProgress).toEqual([]);
  });
}
test("generation invalidation after Resume put aborts both Resume and its fence", async ({ page }) => {
  const { result, before, after, beforeFence, afterFence } = await restoreBrowserFixture(page, async () => page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value, ...rest) {
      const req = put.call(this, value, ...rest);
      if (this.name === "articles" && value.reading?.resume?.progress === 0.2) req.addEventListener("success", () => {
        window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: { status: "authenticated" } }));
      });
      return req;
    };
  }));
  expect(result.status).toBe("NO-GO"); expect(after.article).toEqual(before.article);
  expect(afterFence).toEqual(beforeFence);
  expect(after.rows.progressDesired).toEqual(before.rows.progressDesired);
});
test("normal Reader open consumes restored paragraph without creating desired or HTTP UPDATE", async ({ page }) => {
  const { result } = await restoreBrowserFixture(page);
  expect(result.status).toBe("ready");
  await page.evaluate(async id => { await openSavedArticle(id); }, ARTICLE);
  const state = await page.evaluate(async () => ({ baseline: readingProgressSession.resumeBaseline,
    snapshot: await fixtureSnapshot(), scrollY: window.scrollY }));
  expect(state.baseline.paragraphIndex).toBe(4); expect(state.scrollY).toBeGreaterThan(0);
  expect(state.snapshot.rows.progressDesired).toEqual([]); expect(state.snapshot.rows.progressCloudAttempts).toEqual([]);
  expect(state.snapshot.rows.articleOutbox).toEqual([]);
  expect(page.__realProgress).toEqual([]);
});
test("handwritten Resume capability is rejected; runtime has no cloud send capability", async ({ page }) => {
  await browserFixture(page);
  const session = await openFixtureRuntimeSession({ ownerId: helper.OWNER, articleId: ARTICLE },
    { cdpURL: "http://127.0.0.1:19993/", runtimeURL: "http://127.0.0.1:4173/" });
  const before = await page.evaluate(() => fixtureSnapshot());
  try {
    expect(await session.restoreResume({ gates: { live: true, fixture: true, dedicated: true } })).toEqual({ status: "blocked" });
    expect(session).not.toHaveProperty("dispatch"); expect(session).not.toHaveProperty("progressPush");
    expect(require("./progress-live-fixture-runtime")).not.toHaveProperty("restoreVerifiedFixtureResume");
    expect(await page.evaluate(() => fixtureSnapshot())).toEqual(before);
  } finally { await session.close(); }
});
test("SyncDB barrier loss before Resume commit rolls back the actual Library transaction", async ({ page }) => {
  const { result, before, after, beforeFence, afterFence } = await restoreBrowserFixture(page, async () => page.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction, put = IDBObjectStore.prototype.put;
    let reads = 0, barrier;
    IDBDatabase.prototype.transaction = function(stores, mode, ...rest) {
      const tx = transaction.call(this, stores, mode, ...rest);
      if (this.name === "LingoFlowSyncDB" && mode === "readonly" && Array.from(stores).length === 6 && ++reads === 3) barrier = tx;
      return tx;
    };
    IDBObjectStore.prototype.put = function(value, ...rest) {
      const req = put.call(this, value, ...rest);
      if (this.name === "articles" && value.reading?.resume?.progress === 0.2) req.addEventListener("success", () => {
        if (!barrier) throw new Error("MOCK restore barrier not captured");
        barrier.abort(); window.fixtureBarrierAbortRan = true;
      });
      return req;
    };
  }));
  expect(await page.evaluate(() => window.fixtureBarrierAbortRan)).toBe(true);
  expect(result.status).toBe("NO-GO"); expect(after.article).toEqual(before.article); expect(afterFence).toEqual(beforeFence);
});
test("Library writer-first new Resume wins; fixture CAS never replaces it", async ({ page }) => {
  const { result, after } = await restoreBrowserFixture(page, async () => page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction; let inserted = false;
    IDBDatabase.prototype.transaction = function(stores, mode, ...rest) {
      if (!inserted && this.name === "LingoFlowLibraryDB" && mode === "readwrite" && Array.from(stores).includes("progressFences")) {
        inserted = true;
        const writer = original.call(this, stores, mode, ...rest), articles = writer.objectStore("articles"), fences = writer.objectStore("progressFences");
        const id = "b3-2b-live-fixture-a-00000000-0000-4000-8000-000000000001";
        const ar = articles.get(id);
        ar.onsuccess = () => {
          const article = ar.result;
          articles.put({ ...article, reading: { ...article.reading, resume: {
            progress: 0.6, paragraphIndex: 12, contentFingerprint: window.fixtureRestoreDigest,
            updatedAt: "2026-10-10T00:00:00.000Z" } } });
        };
        const fr = fences.get(id); fr.onsuccess = () => fences.put({ ...fr.result, resumeRevision: fr.result.resumeRevision + 1 });
      }
      return original.call(this, stores, mode, ...rest);
    };
  }).then(() => page.evaluate(fp => { window.fixtureRestoreDigest = fp; }, helper.DIGEST)));
  expect(result.status).toBe("NO-GO"); expect(after.article.reading.resume.progress).toBe(0.6);
  expect(after.rows.progressDesired).toEqual([]); expect(page.__realProgress).toEqual([]);
});
