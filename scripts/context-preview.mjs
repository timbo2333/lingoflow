// Local review only. Never write a publishable content package.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { parsePublicSnapshot } from "../js/public-content-format.mjs";
import { locateSentences, buildContextIndex } from "../js/context-dictionary.mjs";

export function utf16(text, point) {
  const chars = Array.from(text);
  assert(Number.isSafeInteger(point) && point >= 0 && point <= chars.length);
  return chars.slice(0, point).join("").length;
}

function convert(article, file, assets, lex, sentences) {
  const { id, contentVersion } = article;
  assert.equal(file.status, "candidate");
  assert.equal(article.status, "candidate");
  assert.equal(file.id, id);
  assert.equal(contentVersion, file.contentVersion);
  assert.equal(assets.contentVersion, contentVersion);
  assert.equal(article.content, file.processedText.content);
  assert.equal(article.source.attribution, file.source.attributionRequired);
  assert.equal(article.source.references[0].url, file.source.sourceUrl);
  assert.deepEqual(sentences.map(s => s.id), file.exerciseSentenceIds);
  const raw = file.originalText.paragraphs;
  const display = file.processedText.paragraphs;
  assert.equal(display.map(p => p.text).join("\n\n"), article.content);
  const body = display.filter(p => !p.text.startsWith("［编辑说明"));
  const remap = new Map(body.map((p, i) => [p.paragraphIndex, i]));
  article.content = body.map(p => p.text).join("\n\n");
  article.source.note = "本地候选 · 正文已整理，省略非正文及媒体提示，统一排版。" +
    (body.length !== display.length ? "标题与对话导语有修订，视频说明已移出正文。" : "") +
    "中文由 AI 辅助制作，未经人工专家审核。等级为 LingoFlow 建议，非官方 CEFR 认证。";
  if (article.source.rights.includes("CC BY")) {
    article.source.references.push({ title: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" });
  } else {
    article.source.references.push({ title: "VOA Learning English · 内容使用说明", url: "https://learningenglish.voanews.com/p/6861.html" });
  }
  const lines = locateSentences(article.content, true);
  function reference(old, sentence) {
    const paragraphIndex = remap.get(old);
    const p = body[paragraphIndex].text;
    const start = p.indexOf(sentence);
    assert(start >= 0 && start === p.lastIndexOf(sentence), sentence);
    const sentenceIndex = lines[paragraphIndex].findIndex(line => line.text === sentence);
    assert(sentenceIndex >= 0, sentence);
    return { paragraphIndex, sentenceIndex };
  }
  for (const s of sentences) {
    assert.equal(s.contentVersion, contentVersion);
    assert.equal(s.status, "candidate");
    assert(s.chunks.every(chunk => s.english.includes(chunk)));
    s.sourceRef = reference(s.sourceRef.paragraphIndex, s.english);
  }
  const occurrences = [];
  for (const o of [...lex.glossaryOccurrences, ...lex.phraseOccurrences]) {
    const i = o.paragraphIndex;
    assert.equal(o.articleId, id);
    const original = raw[i];
    const start = utf16(original, o.charStartInParagraph);
    assert.equal(original.slice(start, utf16(original, o.charEndInParagraph)), o.surfaceForm);
    const relative = utf16(o.sentenceOriginal, o.charStartInSentence);
    assert.equal(o.sentenceOriginal.slice(relative, utf16(o.sentenceOriginal, o.charEndInSentence)), o.surfaceForm);
    const sentenceStart = start - relative;
    assert(original.startsWith(o.sentenceOriginal, sentenceStart));
    assert.equal(display[i].paragraphIndex, i);
    if (o.displayPresent === false) {
      assert(!remap.has(i));
      continue;
    }
    const p = display[i].text;
    const sentence = o.sentenceDisplay ?? o.sentenceOriginal;
    assert.equal(display[i].sentences[o.sentenceIndex].text, sentence);
    if (!o.displayOffsets) assert.equal(p, original);
    const at = o.displayOffsets ?? o;
    const position = utf16(p, at.charStartInParagraph);
    assert.equal(p.slice(position, utf16(p, at.charEndInParagraph)), o.surfaceForm);
    const ref = reference(i, sentence);
    const offset = position - p.indexOf(sentence);
    assert.equal(sentence.slice(offset, offset + o.surfaceForm.length), o.surfaceForm);
    const verb = o.senseId === "verb_reason";
    occurrences.push({
      kind: o.assetType === "idiom_or_phrase" ? "phrase" : "word",
      expression: o.term, partOfSpeech: o.partOfSpeech, meaningZh: o.meaningZh,
      credit: verb ? o.contextualGlossSource : (o.literalDefinitionEn ? "英文为字面义，本文指记忆方法。 " : "") + o.originalDefinitionSource,
      definition: verb ? "" : o.originalDefinitionEn,
      context: { ...ref, form: o.surfaceForm, sentence, offset }
    });
  }
  assets.occurrences = occurrences;
  for (const { context } of assets.vocabulary) {
    Object.assign(context, reference(context.paragraphIndex, context.sentence));
  }
  assets.phrases = assets.phrases.map(({ lemma, meaningZh }) => ({
    expression: lemma, meaningZh, context: occurrences.find(o => o.expression === lemma)?.context
  }));
  assets.paragraphTranslations = body.map(({paragraphIndex: i}, paragraphIndex) => {
    assert.equal(assets.paragraphTranslations[i].paragraphIndex, i);
    return { ...assets.paragraphTranslations[i], paragraphIndex };
  });
  assets.sourceNote = article.source.note;
  assets.references = article.source.references.map(ref => ({ ...ref, paragraphIndex: 0 }));
  assert.equal(buildContextIndex(article, assets).size, occurrences.length);
  return { article, assets, sentences };
}

export async function previewSnapshot(root, base) {
  const json = async path => JSON.parse(await readFile(join(root, path + ".json"), "utf8"));
  const read = name => json("articles/" + name + ".candidate");
  const catalog = await read("catalog");
  const log = await json("revision-log");
  const { sources } = await json("sources/sources");
  const lex = await read("occurrence-lexicon");
  const assets = await read("learning-assets");
  const practice = await read("sentences");
  assert.equal(log.status, "candidate");
  assert.equal(lex.offsetConvention.unit, "Unicode code points");
  const bundles = [];
  for (const id of ["lf-p2-voa-spread-too-thin", "lf-p2-voa-memory-palace", "lf-p2-bc5-sixth-sense-intuition"]) {
    const file = await json("articles/" + id);
    assert(log.articles.some(item => item.articleId === id));
    assert(["sources/voa-learning-english/spread-too-thin.html", "sources/voa-learning-english/memory-palace.html",
      "sources/bc-reads/reader5.xhtml"].includes(file.source.rawFile));
    const source = await readFile(join(root, file.source.rawFile));
    assert.equal(createHash("sha256").update(source).digest("hex"), file.source.rawFileSha256);
    const linked = item => item.articleId === id;
    assert.equal(sources.find(linked).rawFileSha256, file.source.rawFileSha256);
    const sentences = practice.sentences.filter(linked);
    assert.equal(sentences.length, 6);
    bundles.push(convert(catalog.articles.find(a => a.id === id), file, assets.articles.find(linked),
      lex.articles.find(linked), sentences));
  }
  const snapshot = { schemaVersion: 1, status: "candidate", articles: [...base.articles, ...bundles] };
  parsePublicSnapshot(snapshot);
  return snapshot;
}
