import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReadingPreferences, recommendReading } from "../js/reading-recommendations.mjs";

const now = Date.parse("2026-12-11T08:00:00Z");
const at = new Date(now - 1000).toISOString();
const article = (id, content, details = {}) => ({ id, content, topic: "日常生活", level: "A2", contentVersion: 1, ...details });
const query = (word, extras = {}) => ({ word, count: 1, lastSeen: at, ...extras });
const phrase = text => ({ type: "phrase", text });
function rank(articles, profile = {}, preferences = {}, learningAssets = []) {
  return recommendReading({ catalog: { articles, learningAssets },
    profile: { queries: [], favorites: [], attempts: [], localArticles: [], ...profile }, preferences, now });
}

test("has a natural empty result without matching evidence or preferences", () => {
  const articles = [article("a", "The accessibility trial is over.")];
  assert.deepEqual(rank(articles), []);
  assert.deepEqual(rank(articles, { queries: [query("access"), query("trial", { lastSeen: "2020-12-01" })] }), []);
  assert.deepEqual(normalizeReadingPreferences({ level: "C2", topics: ["商业", "商业", ""] }),
    { level: "", topics: ["商业"] });
});

test("matches the recorded surface, a trusted headword, and a body-attested approved form", () => {
  const articles = [article("a", "This trial is still running."), article("b", "We held two trials."),
    article("c", "A trialist spoke."), article("d", "Only the trials are visible."), article("e", "A court meets here.")];
  const learningAssets = ["d", "e"].map(articleId => ({
    articleId, contentVersion: 1, vocabulary: [{ term: "test", context: { form: "trials" } }]
  }));
  const verified = rank(articles, { queries: [query("trial", { displayWord: "trials", dictionaryFound: true })] });
  assert.deepEqual(verified.map(item => [item.article.id, item.evidence.query[0]]), [["a", "trial"], ["b", "trials"], ["d", "trials"]]);
  const unverified = rank(articles, { queries: [query("trial", { displayWord: "trials" })] });
  assert.deepEqual(unverified.map(item => item.article.id), ["b", "d"]);
  assert.deepEqual(rank(articles, { queries: [query("test")] }, {}, learningAssets)
    .map(item => [item.article.id, item.evidence.query[0]]), [["d", "trials"]]);
  assert.deepEqual(rank([article("d", "The trials restarted.", { contentVersion: 2 })],
    { queries: [query("test")] }, {}, learningAssets), []);
});

test("requires a complete phrase and an attested inflected phrase", () => {
  const articles = [article("a", "She takes a break."), article("b", "Take\na break together."),
    article("c", "Take. A break follows."), article("d", "Take\n\na break."), article("e", "Take a breakfast.")];
  const assets = [{ articleId: "a", contentVersion: 1, phrases: [{ expression: "take a break", context: { form: "takes a break" } }] }];
  assert.deepEqual(rank(articles, { favorites: [phrase("TAKE A BREAK")] }, {}, assets)
    .map(item => [item.article.id, item.evidence.favorite[0]]), [["a", "takes a break"], ["b", "Take a break"]]);
});

test("uses real assistance and recall differences without treating skipped items as difficult", () => {
  const base = { at, contentVersion: 1, hintCount: 0, result: "ended", firstCheck: null, differences: [] };
  const attempts = [
    { ...base, sentenceId: "ended", english: "forage", activity: "word" },
    { ...base, sentenceId: "skip", english: "stroll", activity: "word", result: "skipped" },
    { ...base, sentenceId: "phrase", english: "miss a train", activity: "phrase", usedContext: true },
    { ...base, sentenceId: "train", english: "We board the train.", firstCheck: "different", differences: [
      { type: "deletion", expected: "board" }, { type: "insertion", expected: "", entered: "drive" }
    ] },
    { ...base, sentenceId: "retry", english: "forage", activity: "word", result: "matched" },
    { ...base, sentenceId: "retry", english: "forage", activity: "word", result: "matched", hintCount: 1 },
    { ...base, sentenceId: "sentence", english: "Water boils slowly.", hintCount: 1 }
  ];
  const articles = [article("a", "You could miss a train if you stroll."), article("b", "We can board at the station."),
    article("c", "Water boils slowly. Do not drive, stroll or forage."), article("d", "We drive, stroll and forage.")];
  const results = rank(articles, { attempts }).map(item => [item.article.id, item.evidence.practice]);
  assert.deepEqual(results, [["a", ["miss a train"]], ["b", ["board"]], ["c", ["Water boils slowly."]]]);
});

test("combines signals and preferences, prioritizes unread articles, and keeps rereading available", () => {
  const articles = [article("a", "Please go to the shop."), article("b", "The shop opens.", { level: "B1", topic: "商业" }),
    article("c", "Please go to the shop.", { level: "B1" }), article("d", "The shop closes.", { level: "B1" })];
  const localArticles = [
    { sourceType: "library", sourceId: "featured:c", reading: { resume: { progress: 40 } } },
    { sourceType: "library", sourceId: "featured:d", deletedAt: at }
  ];
  const profile = { queries: [query("shop", { count: 10 })], favorites: [phrase("go to the shop")], localArticles };
  const [preferred, other, reread] = rank(articles, profile, { topics: ["商业"], level: "B1" });
  assert.equal(preferred.article.id, "b");
  assert.equal(preferred.topicMatch, true);
  assert.equal(preferred.levelMatch, true);
  assert.equal(other.article.id, "a");
  assert.equal(other.levelMatch, false);
  assert.equal(reread.article.id, "c");
  assert.equal(reread.read, true);
  assert.equal(rank(articles, profile)[0].article.id, "a");
});

test("considers all titles in a growing directory, even beyond the first 15", () => {
  const initial = Array.from({ length: 15 }, (_, index) => article(`initial-${index}`, "No match in this text."));
  const additions = Array.from({ length: 15 }, (_, index) => article(`new-${index}`, index === 14 ? "Study a narrow path." : "More text."));
  const profile = { queries: [query("narrow")] };
  assert.deepEqual(rank(initial, profile), []);
  assert.deepEqual(rank([...initial, ...additions], profile).map(item => item.article.id), ["new-14"]);
});

test("reading preferences preserve every offered level and recommend matching articles", () => {
  const levels = ["A1", "A2", "B1", "B2", "C1"];
  const articles = levels.map(level => article(level, "A short story.", { level }));
  for (const level of levels) {
    assert.equal(normalizeReadingPreferences({ level }).level, level);
    assert.deepEqual(rank(articles, {}, { level }).map(item => item.article.level), [level]);
  }
});
