import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseFeaturedCatalog, filterFeaturedArticles } from "../js/featured-content.mjs";
import { parsePracticeCatalog } from "../js/lingotype-content.mjs";
import fixture from "./featured-fixture.js";

test("the shipped manifest validates and excludes preview identities", async () => {
  const path = new URL("../data/featured/catalog.json", import.meta.url);
  const shipped = parseFeaturedCatalog(JSON.parse(await readFile(path, "utf8")));
  const demoIds = new Set(fixture.catalog.articles.map(article => article.id));
  assert.ok(shipped.every(article => !demoIds.has(article.id)));
});

test("catalog rejects unsupported formats, duplicate IDs and incomplete source or reading metadata", () => {
  const article = fixture.editorial;
  for (const records of [
    [article, article],
    [{ ...article, id: "article:private" }],
    [{ ...article, source: { attribution: "Author" } }],
    [{ ...article, source: { ...article.source, references: [{ title: "Unsafe", url: "javascript:alert(1)" }] } }],
    [{ ...article, contentVersion: 0 }],
    [{ ...article, level: "B3" }],
    [{ ...article, content: " " }]
  ]) assert.throws(() => parseFeaturedCatalog({ schemaVersion: 1, articles: records }));
  assert.throws(() => parseFeaturedCatalog({ schemaVersion: 2, articles: [article] }));
});

test("approved Batch 001 keeps its translations, source notes and exercises aligned", async () => {
  const read = async relative => JSON.parse(await readFile(new URL(relative, import.meta.url)));
  const [catalog, practice, assets] = await Promise.all([
    read("../data/featured/catalog.json"), read("../data/lingotype/sentences.json"),
    read("../data/featured/batch-001/learning-assets.json")
  ]);
  const articles = parseFeaturedCatalog(catalog).filter(article => article.id.startsWith("lf-b001-"));
  const sentences = parsePracticeCatalog(practice);
  const batchSentences = sentences.filter(sentence => sentence.articleId?.startsWith("lf-b001-"));
  assert.equal(articles.length, 5);
  assert.equal(batchSentences.length, 30);
  assert.equal(assets.status, "approved");
  assert.equal(assets.articles.length, 5);
  assert.ok(!sentences.some(sentence => fixture.sentences.some(demo => demo.id === sentence.id)));
  for (const article of articles) {
    const paragraphs = article.content.split(/\n\s*\n/);
    const words = assets.articles.find(asset => asset.articleId === article.id);
    assert.equal(words.contentVersion, article.contentVersion);
    assert.equal(words.paragraphTranslations.length, paragraphs.length);
    assert.equal(words.sourceNote, article.source.note);
    assert.deepEqual(words.references.map(reference => reference.url), article.source.references.map(reference => reference.url));
    const linked = batchSentences.filter(sentence => sentence.articleId === article.id);
    assert.equal(linked.length, 6);
    for (const sentence of linked) {
      assert.equal(sentence.contentVersion, article.contentVersion);
      assert.ok(paragraphs[sentence.sourceRef.paragraphIndex]?.includes(sentence.english));
    }
  }
});

test("title search composes with filters and accepts either language", () => {
  const articles = parseFeaturedCatalog(fixture.catalog);
  assert.deepEqual(filterFeaturedArticles(articles, { query: " 市集 ", topic: "日常生活", level: "A2" })
    .map(article => article.id), [fixture.editorial.id]);
  assert.deepEqual(filterFeaturedArticles(articles, { query: "ＴＩＤＥ", topic: "", level: "" })
    .map(article => article.id), [fixture.readOnly.id]);
  assert.deepEqual(filterFeaturedArticles(articles, { query: "market", topic: "", level: "C2" }), []);
});
