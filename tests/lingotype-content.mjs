import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parsePracticeCatalog, preparePracticeSource, selectPracticeRound } from "../js/lingotype-content.mjs";

const sample = { id: "sample-01", english: "The first bus arrived.", chinese: "第一班公交车到了。" };

test("the original 18-sentence catalog keeps its IDs and defaults to version one", async () => {
  const raw = JSON.parse(await readFile(new URL("../data/lingotype/sentences.json", import.meta.url)));
  const catalog = parsePracticeCatalog(raw).filter(sentence => !sentence.articleId);
  assert.equal(catalog.length, 18);
  assert.deepEqual(catalog.map(sentence => sentence.id),
    raw.sentences.filter(sentence => !sentence.articleId).map(sentence => sentence.id));
  assert.ok(catalog.every(sentence => sentence.contentVersion === 1));
});

test("versioned collections retain an exact article identity and use independent copies", () => {
  const source = { ...sample, articleId: "article:example", sourceRef: { paragraphIndex: 2 },
    contentVersion: 2, chunks: ["first bus"] };
  const result = preparePracticeSource({ kind: "sentences", sentences: { schemaVersion: 1, sentences: [source] } });
  source.chunks.push("another phrase");
  assert.deepEqual(result.sentences[0].chunks, ["first bus"]);
  assert.equal(result.sentences[0].articleId, "article:example");
  assert.equal(result.sentences[0].sourceRef.paragraphIndex, 2);
  assert.equal(result.sentences[0].contentVersion, 2);
});

test("malformed records, duplicate identities and unknown schemas are rejected", () => {
  for (const input of [
    { schemaVersion: 2, sentences: [sample] },
    [sample, sample],
    [{ ...sample, chinese: "" }],
    [{ ...sample, english: "..." }],
    [{ ...sample, articleId: "a b" }],
    [{ ...sample, sourceRef: { paragraphIndex: 0 } }],
    [{ ...sample, articleId: "article:example", sourceRef: { paragraphIndex: -1 } }],
    [{ ...sample, contentVersion: 0 }]
  ]) assert.throws(() => parsePracticeCatalog(input));
});

test("round sizes use distinct records and retain the original catalog order", () => {
  const records = Array.from({ length: 7 }, (_, index) => ({ ...sample, id: `sample-${index}` }));
  for (const [size, count] of [[3, 3], [5, 5], [10, 7]]) {
    const round = selectPracticeRound(records, size, () => 0);
    assert.equal(round.length, count);
    assert.equal(new Set(round.map(item => item.id)).size, count);
  }
  assert.equal(records[0].id, "sample-0");
  assert.throws(() => selectPracticeRound(records, 4));
});
