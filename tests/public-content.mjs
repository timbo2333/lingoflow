import test from "node:test";
import assert from "node:assert/strict";
import fixture from "./public-content-fixture.js";
import {
  assertReleaseUpdate, matchPublicVocabulary, MAX_PUBLIC_CONTENT_BYTES, parsePublicSnapshot, readPublicRelease
} from "../js/public-content-format.mjs";
import { createPublicContentStore } from "../js/public-content-store.mjs";
import { fetchPublicRelease, hasPublicReadKey, publicReleaseUrl, readReleaseResponse } from "../js/public-content-remote.mjs";
import { applyPublicContent, planPublicContent, readContentPackage } from "../scripts/publish-public-content.mjs";

const { contentBundle } = fixture;
const snapshot = (...articles) => parsePublicSnapshot({ schemaVersion: 1, articles });
const release = (revision, ...bundles) => ({ revision, payload: snapshot(...bundles) });
const bundled = await readContentPackage();
const base = {
  articles: bundled.snapshot.articles.map(bundle => bundle.article),
  sentences: [...bundled.builtin, ...bundled.snapshot.articles.flatMap(bundle => bundle.sentences)],
  exerciseLoadFailed: false
};
const pack = (bundle, status = "approved") => ({ status, batchId: "mock-batch", snapshot: snapshot(bundle) });
const endpoint = publicReleaseUrl("http://127.0.0.1:54321/");
const testSecret = "sb_secret_fake";

test("approved Batch 001 keeps its five articles, 30 exercises and 18 built-ins; reimport is a no-op", () => {
  assert.equal(bundled.snapshot.articles.length, 5);
  assert.equal(base.sentences.length, 48);
  assert.equal(bundled.builtin.length, 18);
  const plan = planPublicContent({ incoming: bundled, bundled });
  assert.ok(plan.changes.every(change => change.action === "unchanged"));
  assert.equal(plan.nextRevision, null);
  assert.equal(plan.digest, null);
});


test("first publication seeds explicitly supplied bundled articles and retains reviewed learning context", () => {
  const additional = contentBundle();
  additional.assets.summaryEn = "A small garden story.";
  additional.assets.vocabulary[0].context = {
    form: "grows", sentence: additional.sentences[0].english, paragraphIndex: 0, sentenceIndex: 0
  };
  const normalized = snapshot(...bundled.snapshot.articles, additional);
  const plan = planPublicContent({ incoming: { ...bundled, snapshot: normalized }, bundled });
  assert.equal(plan.nextRevision, 1);
  assert.equal(plan.changes.filter(change => change.action === "unchanged").length, 5);
  assert.equal(plan.snapshotArticles, 6);
  assert.equal(plan.snapshotExercises, 31);
  const published = plan.payload.articles.find(bundle => bundle.article.id === additional.article.id);
  assert.equal(published.assets.summaryEn, additional.assets.summaryEn);
  assert.deepEqual(published.assets.vocabulary[0].context, additional.assets.vocabulary[0].context);
  additional.assets.vocabulary[0].context.sentenceIndex = 1;
  assert.throws(() => snapshot(additional), /Invalid vocabulary or phrase context/);
});

test("rejects duplicated, detached, stale or partial exercises and inconsistent asset records", () => {
  for (const corrupt of [
    bundle => bundle.sentences.push(bundle.sentences[0]),
    bundle => { bundle.sentences[0].articleId = "another-article"; },
    bundle => { bundle.sentences[0].english = "grows herbs"; },
    bundle => { bundle.sentences[0].sourceRef.sentenceIndex = 4; },
    bundle => { bundle.sentences[0].contentVersion = 2; },
    bundle => { bundle.assets.paragraphTranslations[0].paragraphIndex = 2; },
    bundle => { bundle.assets.paragraphTranslations = []; },
    bundle => { bundle.article.source.references = [{ title: "Invalid", url: "http://example.invalid" }]; },
  ]) {
    const bundle = contentBundle();
    corrupt(bundle);
    assert.throws(() => snapshot(bundle));
  }
  const other = contentBundle({ id: "other" });
  other.sentences[0].id = contentBundle().sentences[0].id;
  assert.throws(() => snapshot(contentBundle(), other), /duplicate/);
  assert.throws(() => snapshot(contentBundle(), contentBundle()), /duplicate/);
  assert.throws(() => readPublicRelease([{ revision: 0, payload: snapshot() }]));
  assert.throws(() => readPublicRelease([{ revision: 1, payload: { schemaVersion: 2, articles: [] } }]));
});

test("accepts the dictionary's resolved headword for article and sentence vocabulary lookup", () => {
  const payload = snapshot(contentBundle());
  assert.deepEqual(matchPublicVocabulary(payload, { surface: "grows" }), []);
  assert.deepEqual(matchPublicVocabulary(payload, { surface: "grows", headword: "grow" }), [
    { articleId: "mock-garden", vocabulary: ["grow"], sentenceIds: ["mock-garden-s1"] }
  ]);
});

test("plans additions and newer revisions, preserves absent articles, and blocks same-version edits and downgrades", () => {
  const remote = release(6, contentBundle(), contentBundle({ id: "other" }));
  const incoming = pack(contentBundle({ version: 2 }));
  const plan = planPublicContent({ incoming, bundled, remote, target: endpoint.origin });
  assert.equal(plan.nextRevision, 7);
  assert.equal(plan.changes[0].action, "update");
  assert.equal(plan.payload.articles.length, 2);
  assert.ok(plan.digest);
  assert.notEqual(planPublicContent({
    incoming: { ...incoming, reviewDigest: "updated-notes" }, bundled, remote, target: endpoint.origin
  }).digest, plan.digest);
  const added = planPublicContent({ incoming: pack(contentBundle({ id: "new" })), bundled, remote });
  assert.equal(added.changes[0].action, "add");
  assert.equal(added.removed, 0);
  const changed = planPublicContent({ incoming: pack(contentBundle({ english: "She grows rosemary." })), bundled, remote });
  assert.equal(changed.changes[0].action, "blocked");
  const oldAgainstNew = planPublicContent({ incoming: pack(contentBundle()), bundled, remote: release(7, contentBundle({ version: 2 })) });
  assert.equal(oldAgainstNew.nextRevision, null);
  assert.equal(oldAgainstNew.changes[0].action, "blocked");
  const renamed = contentBundle({ version: 2 });
  renamed.sentences[0].id = "another-sentence";
  assert.equal(planPublicContent({ incoming: pack(renamed), bundled, remote }).changes[0].action, "blocked");
});

test("approval and current plan digest are required; a publish uses a single compare-and-swap write", async () => {
  const incoming = pack(contentBundle({ version: 2 }));
  const current = release(4, contentBundle());
  const plan = planPublicContent({ incoming, bundled, remote: current, target: endpoint.origin });
  let writes = 0;
  const fetcher = async (url, options) => {
    writes++;
    assert.equal(url.searchParams.get("id"), "eq.1");
    assert.equal(url.searchParams.get("revision"), "eq.4");
    assert.equal(options.method, "PATCH");
    const body = JSON.parse(options.body);
    assert.deepEqual(JSON.parse(JSON.stringify(plan.payload)), body.payload);
    assert.equal(body.revision, 5);
    return Response.json([body]);
  };
  const params = { endpoint, current, plan, approvedDigest: plan.digest, key: testSecret, fetcher };
  await assert.rejects(applyPublicContent({ ...params, approvedDigest: "invalid" }), /matching dry-run/);
  await assert.rejects(applyPublicContent({ ...params, plan: { ...plan, status: "candidate" } }), /approved/);
  await assert.rejects(applyPublicContent({ ...params, key: "sb_publishable_fake" }), /secret publisher/);
  assert.equal(writes, 0);
  assert.equal(await applyPublicContent(params), 5);
  assert.equal(writes, 1);
  await assert.rejects(applyPublicContent({ ...params, fetcher: async () => Response.json([]) }), /could not be confirmed/);
});

test("first publication inserts a singleton and an uncertain result is not retried", async () => {
  const incoming = pack(contentBundle());
  const plan = planPublicContent({ incoming, bundled, target: endpoint.origin });
  let writes = 0;
  await assert.rejects(applyPublicContent({
    endpoint, current: null, plan, approvedDigest: plan.digest, key: testSecret,
    fetcher: async (url, options) => {
      writes++;
      assert.equal(options.method, "POST");
      assert.equal(url.searchParams.has("id"), false);
      const body = JSON.parse(options.body);
      assert.equal(body.id, 1);
      assert.equal(body.revision, 1);
      return new Response(null, { status: 409 });
    }
  }), /fresh read-only dry-run/);
  assert.equal(writes, 1);
});

test("browser fetch uses only the public key, blocks redirects, and bounds time and response bytes", async () => {
  const inbound = release(1, contentBundle());
  const result = await fetchPublicRelease(endpoint, "sb_publishable_fake", {
    fetcher: async (url, options) => {
      assert.equal(url.pathname, "/rest/v1/lingoflow_public_content");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      assert.deepEqual(options.headers, { apikey: "sb_publishable_fake" });
      return Response.json([inbound]);
    }
  });
  assert.deepEqual(result, inbound);
  assert.ok(!hasPublicReadKey(testSecret));
  await assert.rejects(fetchPublicRelease(endpoint, testSecret, {
    fetcher: () => assert.fail("A publisher key must never be sent by the reader")
  }), /public key/);
  assert.throws(() => publicReleaseUrl("http://public.example.invalid/"));
  assert.throws(() => publicReleaseUrl("https://user@example.invalid/"));
  await assert.rejects(readReleaseResponse(new Response(" ".repeat(MAX_PUBLIC_CONTENT_BYTES + 1))), /byte limit/);
  await assert.rejects(fetchPublicRelease(endpoint, "sb_publishable_fake", {
    timeoutMs: 10,
    fetcher: (_url, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)))
  }), /aborted/);
});

test("the reader allows a slow response body beyond two seconds to finish and be validated", async () => {
  const inbound = release(1, contentBundle());
  const encoded = new TextEncoder().encode(JSON.stringify([inbound]));
  const received = await fetchPublicRelease(endpoint, "sb_publishable_fake", {
    fetcher: async (_url, { signal }) => new Response(new ReadableStream({
      start(controller) {
        const timer = setTimeout(() => {
          controller.enqueue(encoded);
          controller.close();
        }, 2200);
        signal.addEventListener("abort", () => {
          clearTimeout(timer);
          controller.error(signal.reason);
        }, { once: true });
      }
    }))
  });
  assert.deepEqual(received, inbound);
});

test("a manual refresh bypasses the failure cooldown and shares the one in-flight request", async () => {
  let requests = 0;
  const store = createPublicContentStore({
    loadBundled: async () => base,
    loadRemote: async () => {
      if (++requests === 1) throw new Error("offline");
      return release(1, contentBundle());
    },
    now: () => 0
  });
  assert.equal((await store.load()).publicFallback, "bundled");
  assert.equal((await store.load()).publicFallback, "bundled");
  assert.equal(requests, 1);
  const [first, second] = await Promise.all([store.load({ refreshRemote: true }), store.load({ refreshRemote: true })]);
  assert.equal(requests, 2);
  assert.equal(first.publicFallback, undefined);
  assert.deepEqual(first, second);
  assert.equal(first.articles.length, 6);
});

test("cache only remembers whole compatible releases and local data survives failures", async () => {
  const cached = release(3, contentBundle());
  let now = 0;
  let next = release(4, contentBundle({ version: 2 }));
  let saved = cached;
  let reads = 0;
  const store = createPublicContentStore({
    loadBundled: async () => base,
    loadRemote: async () => {
      reads++;
      if (next instanceof Error) throw next;
      return next;
    },
    cache: { read: async () => saved, remember: async next => { saved = next; return next; } },
    now: () => now
  });
  const [first] = await Promise.all([store.load(), store.load()]);
  assert.equal(reads, 1);
  assert.equal(first.articles.length, 6);
  assert.equal(first.sentences.length, 49);
  assert.equal(saved.revision, 4);
  now += 301_000;
  for (next of [new Error("offline"), cached, release(5), null, release(4, contentBundle({ version: 3 }))]) {
    const content = await store.load();
    assert.equal(content.publicFallback, "cache");
    assert.equal(content.articles.find(article => article.id === "mock-garden").contentVersion, 2);
    assert.equal(saved.revision, 4);
    now += 31_000;
  }
  assert.throws(() => assertReleaseUpdate(saved, release(5)), /Cannot remove/);
});

test("same-version bundled conflicts and practice ID collisions fall back to the five bundled articles", async () => {
  const changed = structuredClone(bundled.snapshot.articles[0]);
  changed.article.titleEn = "Other title";
  const collision = contentBundle();
  collision.sentences[0].id = bundled.builtin[0].id;
  for (const bundle of [changed, collision]) {
    const store = createPublicContentStore({
      loadBundled: async () => base,
      loadRemote: async () => release(1, bundle),
      cache: { read: async () => null, remember: () => assert.fail("must not write invalid snapshots") }
    });
    assert.deepEqual(await store.load(), { ...base, publicFallback: "bundled" });
  }
});

test("a cache failure does not disable public reads and an aborted caller cannot render a late result", async () => {
  let resolve;
  const controller = new AbortController();
  const store = createPublicContentStore({
    loadBundled: async () => base,
    loadRemote: () => new Promise(complete => { resolve = complete; }),
    cache: {
      read: async () => { throw new Error("broken cache"); },
      remember: async () => { throw new Error("quota"); }
    }
  });
  const context = store.load({ signal: controller.signal });
  const otherCaller = store.load();
  await new Promise(setImmediate);
  controller.abort();
  resolve(release(1, contentBundle()));
  await assert.rejects(context, /aborted/);
  assert.equal((await otherCaller).articles.length, 6);
});

test("a cached publication remains readable if static article resources also stop responding", async () => {
  const createStore = loadBundled => createPublicContentStore({
    loadBundled,
    loadRemote: async () => { throw new Error("offline"); },
    cache: { read: async () => release(1, contentBundle()) }
  });
  const cachedOnly = createStore(async () => { throw new Error("offline"); });
  assert.deepEqual((await cachedOnly.load()).articles.map(article => article.id), ["mock-garden"]);
  let bundledAvailable = true;
  const openDocument = createStore(async () => {
    if (!bundledAvailable) throw new Error("offline");
    return base;
  });
  assert.equal((await openDocument.load()).articles.length, 6);
  bundledAvailable = false;
  assert.equal((await openDocument.load()).articles.length, 6);
});
