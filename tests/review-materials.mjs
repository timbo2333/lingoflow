import test from "node:test";
import assert from "node:assert/strict";
import { buildReviewMaterials, reviewLetterHint } from "../js/review-materials.mjs";

const guest = { owner: "guest", includeWorkspace: true };
const project = events => Object.fromEntries(events.map(event => [event.word, event]));
const data = (queryEvents, favorites = []) => ({ queryEvents, favorites, baselines: [], project });
const query = { word: "shop", displayWord: "shops", dictionaryFound: true, meaning: "shops 商店\\nv. 购物",
  learningOwner: "guest", readerContext: { articleId: "local-article", title: "Old shops", sentence: "Two shops by the old shop are open." } };

test("cloze keeps the attested form and source while word recall uses the verified headword", () => {
  const [word] = buildReviewMaterials("word", data([query]), guest);
  assert.equal(word.english, "shop");
  assert.equal(word.context, "Two ____ by the old ____ are open.");
  assert.equal(word.chinese, "____ 商店\nv. 购物");
  const [gap] = buildReviewMaterials("cloze", data([query]), guest);
  assert.equal(gap.english, "shops");
  assert.equal(gap.context, "Two ____ by the old shop are open.");
  assert.equal(gap.promptSourceTitle, "Old ____");
  assert.equal(gap.articleTitle, "Old shops");
});

test("untrusted meanings, unrelated owners and substring matches don't create exercises", () => {
  assert.deepEqual(buildReviewMaterials("cloze", data([
    { ...query, readerContext: { ...query.readerContext, sentence: "The workshop is open." } },
    { ...query, meaning: "Only an English gloss" }, { ...query, learningOwner: "account:other" },
    { ...query, dictionaryFound: false }
  ]), guest), []);
  assert.deepEqual(buildReviewMaterials("phrase", data([], [{ type: "phrase", text: "look up", context: "Look up now." }]), guest), []);
});

test("public phrase sources keep their revision and translated context, and never cross article versions", () => {
  const article = { id: "public-a", titleZh: "短文", contentVersion: 2 };
  const asset = { articleId: article.id, contentVersion: 2, vocabulary: [],
    phrases: [{ expression: "look up", meaningZh: "查阅", context: { form: "Look up", sentence: "Look up the word.", paragraphIndex: 0 } }],
    paragraphTranslations: [{ chinese: "查一下这个单词。" }] };
  const catalog = { articles: [article], learningAssets: [asset] };
  const [phrase] = buildReviewMaterials("phrase", data([]), guest, catalog);
  assert.equal(phrase.english, "look up");
  assert.equal(phrase.source, "public");
  assert.equal(phrase.contentVersion, 2);
  assert.equal(buildReviewMaterials("cloze", data([]), guest, catalog)[0].translation, "查一下这个单词。");
  assert.deepEqual(buildReviewMaterials("phrase", data([]), guest, { ...catalog, articles: [{ ...article, contentVersion: 3 }] }), []);
});

test("progressive letters offer partial words and treat each phrase component separately", () => {
  assert.deepEqual(reviewLetterHint("look up", 1), ["l···", "u·"]);
  assert.deepEqual(reviewLetterHint("look up", 2), ["lo··", "u·"]);
  assert.deepEqual(reviewLetterHint("a bit", 2), ["·", "bi·"]);
});
