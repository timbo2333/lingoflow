// Reader and DOM Range use UTF-16 offsets, zero-based, end exclusive.
// The candidate converter translates source code points before this step.
let segments;
const wordChar = /[\p{L}\p{N}]/u;
function boundary(text, at) {
  if (wordChar.test(text[at - 1] ?? "") && wordChar.test(text[at] ?? "")) return false;
  return !/[a-z]['’][a-z]/i.test(text.slice(Math.max(at - 2, 0), at + 1)) &&
    !/[a-z]['’][a-z]/i.test(text.slice(Math.max(at - 1, 0), at + 2));
}

// In curated dialogue a quoted exclamation and its reporting clause form one line.
export function sentenceParts(paragraph, dialogue = false) {
  segments ??= new Intl.Segmenter("en", { granularity: "sentence" });
  const result = [];
  for (const { segment, index } of segments.segment(paragraph)) {
    const previous = result.at(-1);
    if (dialogue && /[!?][”"]$/.test(previous?.text ?? "") && /^(?:he|she|they)\s/.test(segment)) {
      previous.text = paragraph.slice(previous.start, index + segment.trimEnd().length);
    } else {
      result.push({ text: segment.trim(), start: index + segment.length - segment.trimStart().length });
    }
  }
  return result;
}

export function locateSentences(text, dialogue = false) {
  return [...text.matchAll(/[^\r\n](?:[\s\S]*?)(?=\r?\n[^\S\r\n]*\r?\n|$)/g)].map(paragraph =>
    sentenceParts(paragraph[0], dialogue).map(line => ({ text: line.text, start: paragraph.index + line.start })));
}

export function buildContextIndex(article, assets) {
  const index = new Map();
  if (!article?.content || !assets || assets.articleId !== article.id ||
      assets.contentVersion !== article.contentVersion) return index;
  const paragraphs = locateSentences(article.content, !!assets.occurrences);
  function register(item, kind) {
    const c = item.context;
    if (!c?.form || !item.meaningZh) return;
    const line = paragraphs[c.paragraphIndex]?.[c.sentenceIndex];
    if (!line || (line.text !== c.sentence && line.text.replace(/[”"]$/, "") !== c.sentence)) return;
    const form = c.form;
    const candidates = [];
    const target = form.toLowerCase();
    for (let i = 0; i <= line.text.length - form.length; i++) {
      if (c.offset !== undefined && c.offset !== i) continue;
      const end = i + form.length;
      if (line.text.slice(i, end).toLowerCase() === target &&
          boundary(line.text, i) && boundary(line.text, end)) candidates.push(i);
    }
    if (candidates.length !== 1) return;
    const start = line.start + candidates[0];
    const end = start + form.length;
    const key = start + ":" + end;
    const surface = article.content.slice(start, end);
    const phrase = kind === "phrase" || /\s/.test(surface);
    index.set(key, index.has(key) ? null : {
      ...item, surface, phrase, sentence: line.text, source: article.source.attribution
    });
  }
  if (assets.occurrences) {
    for (const item of assets.occurrences) register(item, item.kind);
  } else {
    for (const item of assets.vocabulary) register(item, "word");
    for (const item of assets.phrases) register(item, "phrase");
  }
  for (const [key, value] of index) if (!value) index.delete(key);
  return index;
}
