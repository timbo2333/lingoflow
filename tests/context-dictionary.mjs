import test from "node:test";
import assert from "node:assert/strict";
import { contentBundle } from "./public-content-fixture.js";
import { buildContextIndex } from "../js/context-dictionary.mjs";
import { parsePublicSnapshot } from "../js/public-content-format.mjs";
import { utf16 } from "../scripts/context-preview.mjs";

function make(english, form) {
  const { article, assets } = contentBundle({ english });
  const context = { form, paragraphIndex: 0, sentenceIndex: 0, sentence: english };
  assets.vocabulary[0].context = context;
  return { article, assets, context };
}

test("old assets require the exact article, version, sentence and one whole form", () => {
  const { article, assets, context } = make("He grows herbs.", "grows");
  assert.equal(buildContextIndex(article, assets).get("3:8").meaningZh, "种植");
  for (const change of [{ id: "other" }, { contentVersion: 2 }, { content: "He grows a tree." }]) {
    assert.equal(buildContextIndex({ ...article, ...change }, assets).size, 0);
  }
  for (const change of [{ form: "grow" }, { paragraphIndex: 1 }, { sentenceIndex: 1 }, { form: "" }]) {
    assets.vocabulary[0].context = { ...context, ...change };
    assert.equal(buildContextIndex(article, assets).size, 0);
  }
});

test("repeated words require offsets, which are checked again after JSON roundtrip", () => {
  const b = contentBundle({ english: "🌱 A rose rose." });
  const context = { form: "rose", paragraphIndex: 0, sentenceIndex: 0, sentence: b.article.content };
  b.assets.vocabulary[0].context = context;
  assert.equal(buildContextIndex(b.article, b.assets).size, 0);
  b.assets.occurrences = [4, 9].map((point, i) => ({
    kind: "word", expression: "rose", partOfSpeech: i ? "v." : "n.", meaningZh: i ? "升起" : "玫瑰",
    credit: "fixture", context: { ...context, offset: utf16(b.article.content, point) }
  }));
  const parse = () => parsePublicSnapshot({schemaVersion: 1, articles: [b]});
  const [{ article, assets }] = parsePublicSnapshot(JSON.parse(JSON.stringify(parse()))).articles;
  const hits = buildContextIndex(article, assets);
  assert.equal(hits.get("5:9").partOfSpeech, "n.");
  assert.equal(hits.get("10:14").partOfSpeech, "v.");
  b.assets.occurrences[0].context.offset--;
  assert.throws(parse, /Invalid occurrence/);
});

test("CRLF, overlapping phrase and word, conflicting exact ranges", () => {
  const { article, assets, context } = make("We grow herbs.", "grow");
  article.content = "Hello.\r\n\r\n" + article.content;
  context.paragraphIndex = 1;
  assets.phrases[0].context = { ...context, form: "grow herbs" };
  const index = buildContextIndex(article, assets);
  assert.equal(index.get("13:17").phrase, false);
  assert.equal(index.get("13:23").phrase, true);
  assets.vocabulary.push({ ...assets.vocabulary[0], meaningZh: "冲突" });
  assert.equal(buildContextIndex(article, assets).size, 1);
});
