import { sentenceParts } from "./context-dictionary.mjs";
import { parseFeaturedCatalog } from "./featured-content.mjs";
import { parsePracticeCatalog } from "./lingotype-content.mjs";

export const MAX_PUBLIC_CONTENT_BYTES = 3 * 1024 * 1024;
const MAX_ARTICLES = 250;
const MAX_EXERCISES_PER_ARTICLE = 100;
const paragraphs = content => content.split(/\r?\n[^\S\r\n]*\r?\n(?:[^\S\r\n]*\r?\n)*/);
const byId = (left, right) => left.id < right.id ? -1 : Number(left.id > right.id);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

function requireContent(condition, message) {
  if (!condition) throw new Error(message);
}

function text(value, max) {
  requireContent(typeof value === "string" && value.trim() && value.trim().length <= max,
    "Invalid learning asset text");
  return value.trim();
}

function list(value, max, mapper) {
  requireContent(Array.isArray(value) && value.length <= max, "Invalid learning asset list");
  return value.map(mapper);
}

function parseContext(value, sourceSentences) {
  if (value === undefined) return undefined;
  const { paragraphIndex, sentenceIndex } = value ?? {};
  const original = sourceSentences[paragraphIndex]?.[sentenceIndex];
  const form = text(value?.form, 160);
  const sentence = text(value.sentence, 480);
  requireContent(Number.isSafeInteger(paragraphIndex) && Number.isSafeInteger(sentenceIndex) &&
    (original === sentence || original?.replace(/[”"]$/, "") === sentence) &&
    sentence.toLowerCase().includes(form.toLowerCase()), "Invalid vocabulary or phrase context");
  return { form, sentence, paragraphIndex, sentenceIndex };
}

function parseAssets(value, article, sourceSentences) {
  const { id, contentVersion, source } = article;
  const paragraphCount = sourceSentences.length;
  requireContent(value?.articleId === id && value.contentVersion === contentVersion,
    `Learning assets must match ${id} and its version`);
  const paragraphTranslations = list(value.paragraphTranslations, paragraphCount, (part, index) => {
    requireContent(part?.paragraphIndex === index, `Invalid translation reference in ${id}`);
    return { paragraphIndex: index, chinese: text(part.chinese, 20_000) };
  });
  requireContent(paragraphTranslations.length === paragraphCount, `Missing translations in ${id}`);
  const references = list(value.references, 12, (reference, index) => {
    const canonical = source.references[index];
    requireContent(canonical && reference?.title === canonical.title &&
      new URL(reference.url).href === canonical.url && Number.isSafeInteger(reference.paragraphIndex) &&
      reference.paragraphIndex >= 0 && reference.paragraphIndex < paragraphCount, `Invalid reference in ${id}`);
    return { ...canonical, paragraphIndex: reference.paragraphIndex };
  });
  requireContent(references.length === source.references.length && (value.sourceNote ?? "") === source.note,
    `Source notes or references differ in ${id}`);
  requireContent(Number.isSafeInteger(value.wordCount) && value.wordCount > 0 && value.wordCount <= 200_000,
    `Invalid word count in ${id}`);
  return {
    articleId: id, contentVersion, genre: text(value.genre, 80), wordCount: value.wordCount,
    summaryEn: value.summaryEn === undefined ? undefined : text(value.summaryEn, 400),
    paragraphTranslations,
    vocabulary: list(value.vocabulary, 100, item => ({
      term: text(item?.term, 120), partOfSpeech: text(item.partOfSpeech, 40), meaningZh: text(item.meaningZh, 480),
      context: parseContext(item.context, sourceSentences)
    })),
    phrases: list(value.phrases, 100, item => ({
      expression: text(item?.expression, 160), meaningZh: text(item.meaningZh, 480),
      context: parseContext(item.context, sourceSentences)
    })),
    ...(value.occurrences === undefined ? {} : {
      occurrences: list(value.occurrences, 500, item => {
        const context = parseContext(item.context, sourceSentences);
        const offset = item.context.offset;
        requireContent(["word", "phrase"].includes(item.kind) && Number.isSafeInteger(offset) && offset >= 0 &&
          context.sentence.slice(offset, offset + context.form.length) === context.form, "Invalid occurrence");
        return {
          kind: item.kind, expression: text(item.expression, 160), context: { ...context, offset },
          meaningZh: text(item.meaningZh, 480), partOfSpeech: text(item.partOfSpeech, 40),
          credit: text(item.credit, 500), definition: item.definition ? text(item.definition, 1000) : ""
        };
      })
    }),
    sourceNote: source.note, references
  };
}

export function parsePublicSnapshot(payload) {
  requireContent(payload?.schemaVersion === 1 && Array.isArray(payload.articles) &&
    payload.articles.length <= MAX_ARTICLES, "Invalid public content snapshot");
  const articles = parseFeaturedCatalog({ schemaVersion: 1, articles: payload.articles.map(entry => entry?.article) });
  const allSentenceIds = new Set();

  const bundles = articles.map((article, index) => {
    const { id, content, contentVersion } = article;
    const entry = payload.articles[index];
    requireContent(content && Array.isArray(entry.sentences) && entry.sentences.length > 0 &&
      entry.sentences.length <= MAX_EXERCISES_PER_ARTICLE, `Missing original text or exercises for ${id}`);
    const parts = paragraphs(content);
    const sourceSentences = parts.map(part => sentenceParts(part, !!entry.assets?.occurrences).map(line => line.text));
    const sentences = parsePracticeCatalog(entry.sentences).sort(byId);
    for (const sentence of sentences) {
      const ref = sentence.sourceRef;
      const paragraph = ref ? sourceSentences[ref.paragraphIndex] : undefined;
      const originals = !ref ? sourceSentences.flat() :
        ref.sentenceIndex === undefined ? paragraph : [paragraph?.[ref.sentenceIndex]];
      requireContent(!allSentenceIds.has(sentence.id) && sentence.articleId === id &&
        sentence.contentVersion === contentVersion &&
        originals?.some(original => original === sentence.english || original?.replace(/[”"]$/, "") === sentence.english),
      `Invalid version, duplicate ID or source text for ${sentence.id}`);
      allSentenceIds.add(sentence.id);
    }
    return { article, sentences, assets: parseAssets(entry.assets, article, sourceSentences) };
  });
  return { schemaVersion: 1, articles: bundles.sort((a, b) => byId(a.article, b.article)) };
}

export function readPublicRelease(rows) {
  requireContent(Array.isArray(rows) && rows.length <= 1, "Invalid public content response");
  if (!rows.length) return null;
  const { revision, payload } = rows[0] ?? {};
  requireContent(Number.isSafeInteger(revision) && revision >= 1, "Invalid public content revision");
  return { revision, payload: parsePublicSnapshot(payload) };
}

export function assertBundleUpdate(previous, next) {
  const { id, contentVersion } = previous.article;
  requireContent(next?.article.id === id && next.article.contentVersion >= contentVersion,
    `Cannot remove or downgrade public article ${id}`);
  if (next.article.contentVersion === contentVersion) {
    requireContent(same(previous, next), `Increase the content version for changed article ${id}`);
    return;
  }
  const nextIds = new Set(next.sentences.map(sentence => sentence.id));
  requireContent(previous.sentences.every(sentence => nextIds.has(sentence.id)),
    `Cannot remove existing practice IDs from ${id}`);
}

export function assertReleaseUpdate(previous, next) {
  if (!previous) return;
  requireContent(next.revision >= previous.revision, "Public release moved backwards");
  if (next.revision === previous.revision) {
    requireContent(same(next.payload, previous.payload), "Public release changed without a new revision");
    return;
  }
  const nextById = new Map(next.payload.articles.map(bundle => [bundle.article.id, bundle]));
  for (const bundle of previous.payload.articles) {
    assertBundleUpdate(bundle, nextById.get(bundle.article.id));
  }
}

// Use the headword already resolved by the dictionary. This helper never performs a lookup.
export function matchPublicVocabulary(snapshot, { surface, headword = surface }) {
  const normalize = value => value.normalize("NFKC").trim().toLowerCase();
  const keys = new Set([normalize(surface), normalize(headword)]);
  const matches = value => keys.has(normalize(value));
  return snapshot.articles.flatMap(({ article, sentences, assets }) => {
    const vocabulary = assets.vocabulary.filter(({ term }) => matches(term)).map(({ term }) => term);
    const sentenceIds = sentences.filter(sentence => sentence.keywords.some(matches)).map(({ id }) => id);
    return vocabulary.length || sentenceIds.length ? [{ articleId: article.id, vocabulary, sentenceIds }] : [];
  });
}
