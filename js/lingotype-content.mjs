import { normalizeSentence } from "./lingotype-sentence-practice.mjs";

const catalogUrl = new URL("../data/lingotype/sentences.json", import.meta.url);
const stableId = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
export const MAX_SENTENCE_LENGTH = 480;
export const ROUND_SIZES = Object.freeze([3, 5, 10]);

function validText(value, length = MAX_SENTENCE_LENGTH) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= length;
}

function optionalText(value, length) {
  if (value === undefined) return undefined;
  if (!validText(value, length)) throw new Error("Invalid practice metadata");
  return value.trim();
}

function textList(value = []) {
  if (!Array.isArray(value) || value.length > 24 || !value.every(item => validText(item, 120))) {
    throw new Error("Invalid practice word list");
  }
  return value.map(item => item.trim());
}

function sourceReference(value, articleId) {
  if (value === undefined) return undefined;
  if (!articleId || !Number.isSafeInteger(value?.paragraphIndex) || value.paragraphIndex < 0 ||
      (value.sentenceIndex !== undefined && (!Number.isSafeInteger(value.sentenceIndex) || value.sentenceIndex < 0))) {
    throw new Error("Invalid practice source reference");
  }
  return { paragraphIndex: value.paragraphIndex, sentenceIndex: value.sentenceIndex };
}

export function parsePracticeCatalog(payload) {
  const records = Array.isArray(payload) ? payload : payload?.schemaVersion === 1 ? payload.sentences : null;
  if (!Array.isArray(records)) throw new Error("Invalid practice catalog");

  const seen = new Set();
  return records.map(record => {
    const { id, english, chinese, articleId, contentVersion = 1 } = record ?? {};
    if (typeof id !== "string" || !stableId.test(id) || seen.has(id) ||
        !validText(english) || !normalizeSentence(english) || !validText(chinese) ||
        !Number.isSafeInteger(contentVersion) || contentVersion < 1 ||
        (articleId !== undefined && (typeof articleId !== "string" || !stableId.test(articleId)))) {
      throw new Error("Invalid or duplicate practice sentence");
    }
    seen.add(id);
    return {
      id, english: english.trim(), chinese: chinese.trim(),
      chunks: textList(record.chunks), keywords: textList(record.keywords),
      level: optionalText(record.level, 24), topic: optionalText(record.topic, 80),
      contentVersion, articleId, sourceRef: sourceReference(record.sourceRef, articleId)
    };
  });
}

export function preparePracticeSource(source = { kind: "builtin" }) {
  if (source?.kind === "builtin") return { kind: "builtin" };
  if (source?.kind === "sentences") {
    return { kind: "sentences", sentences: parsePracticeCatalog(source.sentences) };
  }
  if (source?.kind === "article" && typeof source.articleId === "string" && stableId.test(source.articleId)) {
    const sentences = source.sentences === undefined ? undefined : parsePracticeCatalog(source.sentences);
    if (sentences?.some(sentence => sentence.articleId !== source.articleId)) {
      throw new Error("Practice snapshot belongs to a different article");
    }
    return { kind: "article", articleId: source.articleId, sentences };
  }
  throw new Error("Invalid practice source");
}

export async function loadPracticeCatalog({ signal } = {}) {
  const response = await fetch(catalogUrl, { signal });
  if (!response.ok) throw new Error("Practice catalog is unavailable");
  return parsePracticeCatalog(await response.json());
}

export async function loadPracticeSentences(source, { signal } = {}) {
  if (source.sentences) return source.sentences;
  if (source.kind === "article") {
    const { loadPublicLearningContent } = await import("./public-content-store.mjs?v=public-retry-v1");
    const { sentences } = await loadPublicLearningContent({ signal });
    return sentences.filter(sentence => sentence.articleId === source.articleId);
  }
  return (await loadPracticeCatalog({ signal })).filter(sentence => !sentence.articleId);
}

export function selectPracticeRound(sentences, size, random = Math.random) {
  if (!ROUND_SIZES.includes(size)) throw new Error("Invalid practice round size");
  const round = [...sentences];
  for (let i = round.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [round[i], round[j]] = [round[j], round[i]];
  }
  return round.slice(0, size);
}
