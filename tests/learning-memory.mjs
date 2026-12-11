import test from "node:test";
import assert from "node:assert/strict";
import { difficultAttempts, recommendPractice, learningQueries } from "../js/learning-memory.mjs";

test("recommendations match whole words and dictionary headwords only", () => {
  const catalog = ["A ship arrived.", "The shop closed.", "The shopping centre is open."]
    .map((english, id) => ({ id, english, keywords: [] }));
  const rows = [
    { word: "shop", displayWord: "shops", dictionaryFound: true },
    { word: "ship", displayWord: "shipwreck", dictionaryFound: false },
    { word: "hop", displayWord: "hop", dictionaryFound: false }
  ];
  assert.deepEqual(recommendPractice("lookup", catalog, { queries: rows }),
    [{ sentence: catalog[1], reason: "匹配近期查过的 shops" }]);
});

test("skips do not erase prior difficulty, independent success does, and versions cannot be silently replaced", () => {
  const base = { sentenceId: "one", contentVersion: 1, firstCheck: null, hintCount: 0 };
  const different = { ...base, at: "2026-12-09", firstCheck: "different", result: "ended" };
  const skipped = { ...base, at: "2026-12-10", result: "skipped" };
  const matched = { ...base, at: "2026-12-11", result: "matched" };
  assert.deepEqual(difficultAttempts([different, skipped]), [different]);
  assert.deepEqual(difficultAttempts([different, skipped, matched]), []);
  assert.deepEqual(recommendPractice("retry", [{ id: "one", contentVersion: 2 }], { attempts: [different] }), []);
});

test("projection excludes other owners and preserves absence of legacy context", () => {
  const events = [
    { id: "guest", word: "one", learningOwner: "guest", timestamp: "2026-12-09" },
    { id: "signed", word: "two", learningOwner: "account:two" },
    { id: "legacy", word: "three" }
  ];
  function project(visible, baselines) {
    assert.equal(baselines.length, 0);
    return visible.map(({ word }) => ({ word }));
  }
  assert.deepEqual(learningQueries(events, [{}], { owner: "guest", includeWorkspace: false }, project),
    [{ word: "one", context: null }]);
});
