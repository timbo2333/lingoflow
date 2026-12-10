import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseFeaturedCatalog, filterFeaturedArticles } from "../js/featured-content.mjs";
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
    [{ ...article, contentVersion: 0 }],
    [{ ...article, level: "B3" }],
    [{ ...article, content: " " }]
  ]) assert.throws(() => parseFeaturedCatalog({ schemaVersion: 1, articles: records }));
  assert.throws(() => parseFeaturedCatalog({ schemaVersion: 2, articles: [article] }));
});

test("title search composes with filters and accepts either language", () => {
  const articles = parseFeaturedCatalog(fixture.catalog);
  assert.deepEqual(filterFeaturedArticles(articles, { query: " 市集 ", topic: "日常生活", level: "A2" })
    .map(article => article.id), [fixture.editorial.id]);
  assert.deepEqual(filterFeaturedArticles(articles, { query: "ＴＩＤＥ", topic: "", level: "" })
    .map(article => article.id), [fixture.readOnly.id]);
  assert.deepEqual(filterFeaturedArticles(articles, { query: "market", topic: "", level: "C2" }), []);
});
