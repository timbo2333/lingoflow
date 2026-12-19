import { learningTokens, normalizeLearningText } from "./learning-text.mjs";
import { normalizeSentence } from "./lingotype-sentence-practice.mjs";

export const READING_LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const READ_SOURCE = "featured:";
const RECENT_DAYS = 30 * 24 * 60 * 60 * 1000;
const COMMON_WORDS = new Set("a an the and or but at by for from in of on to with i you he she it we they is are was were be been have has had do did this that".split(" "));
const SOURCE_LIMITS = { query: 6, favorite: 8, practice: 6 };
const identity = value => normalizeLearningText(value).trim().replace(/\s+/g, " ");

function expression(value) {
  if (typeof value !== "string" || value.length > 160) return "";
  const term = identity(value);
  return /^[a-z]+(?:['-][a-z]+)*(?: [a-z]+(?:['-][a-z]+)*)*$/u.test(term) ? term : "";
}

export function normalizeReadingPreferences(value) {
  const topics = Array.isArray(value?.topics) ? value.topics : [];
  return {
    topics: [...new Set(topics.filter(topic => typeof topic === "string" && topic.trim() && topic.length <= 60))].slice(0, 50),
    level: READING_LEVELS.includes(value?.level) ? value.level : ""
  };
}

export function studySignals({ queries, favorites, attempts }, now) {
  const signals = [];
  const cutoff = now - RECENT_DAYS;
  const recent = timestamp => {
    const date = Date.parse(timestamp);
    return date >= cutoff && date <= now;
  };
  function add(channel, terms, weight) {
    const forms = [...new Set(terms.map(expression).filter(Boolean))];
    if (forms.length) signals.push({ channel, forms, weight });
  }
  for (const row of queries.filter(row => recent(row.lastSeen)).slice(0, 24)) {
    const surface = row.displayWord || row.word;
    add("query", row.dictionaryFound === true ? [surface, row.word] : [surface],
      2 + Math.min(2, Math.max(0, (row.count || 1) - 1)));
  }
  for (const row of favorites.filter(row => !row.deletedAt && ["word", "phrase"].includes(row.type)).slice(0, 24)) {
    add("favorite", [row.displayText || row.text, row.text], 4);
  }

  const seen = new Set();
  for (const record of attempts.filter(record => recent(record.at))) {
    const needsReview = record.result === "revealed" || record.firstCheck === "different" ||
      record.hintCount > 0 || record.heardOriginal || record.usedContext;
    const key = JSON.stringify([record.activity, record.sentenceId, record.contentVersion]);
    if (seen.has(key) || (!needsReview && record.result !== "matched")) continue;
    seen.add(key);
    if (needsReview && record.activity) add("practice", [record.english], 3);
    else if (needsReview) {
      const targets = [...new Set(record.differences.filter(change => change.type !== "insertion")
        .map(change => expression(change.expected)).filter(term => term && !COMMON_WORDS.has(term)))];
      for (const term of targets.slice(0, 4)) add("practice", [term], 3);
      if (!targets.length) signals.push({ channel: "practice", sentence: normalizeSentence(record.english), weight: 3 });
    }
    if (seen.size >= 24) break;
  }
  return signals;
}

// Approved assets may supply another form of a term. The article body confirms each match.
function matchBody(body, signals, assets) {
  const matches = { query: new Map(), favorite: new Map(), practice: new Map() };
  if (!signals.length) return matches;
  const tokens = learningTokens(body);
  const folded = tokens.map(token => normalizeLearningText(token[0]));
  const offsets = new Map();
  folded.forEach((word, index) => {
    if (!offsets.has(word)) offsets.set(word, []);
    offsets.get(word).push(index);
  });
  const approved = new Map();
  for (const entry of [...(assets?.vocabulary ?? []), ...(assets?.phrases ?? [])]) {
    const term = expression(entry.term ?? entry.expression);
    const form = expression(entry.context?.form);
    if (term && form && term !== form) {
      if (!approved.has(term)) approved.set(term, new Set());
      approved.get(term).add(form);
    }
  }

  function matchForm(term) {
    const words = term.split(" ");
    for (const index of offsets.get(words[0]) ?? []) {
      const matched = words.every((word, offset) => {
        if (folded[index + offset] !== word) return false;
        if (!offset) return true;
        const before = tokens[index + offset - 1];
        const after = tokens[index + offset];
        return /^(?:[^\S\r\n]+|[^\S\r\n]*\r?\n[^\S\r\n]*)$/u
          .test(body.slice(before.index + before[0].length, after.index));
      });
      if (matched) {
        const last = tokens[index + words.length - 1];
        return body.slice(tokens[index].index, last.index + last[0].length).replace(/\s+/g, " ");
      }
    }
    return "";
  }

  const sentences = new Map();
  if (typeof Intl.Segmenter === "function" && signals.some(signal => signal.sentence)) {
    for (const { segment } of new Intl.Segmenter("en", { granularity: "sentence" }).segment(body)) {
      sentences.set(normalizeSentence(segment), segment.trim().replace(/\s+/g, " "));
    }
  }
  for (const signal of signals) {
    const forms = signal.forms?.flatMap(term => [term, ...(approved.get(term) ?? [])]);
    const found = forms?.map(matchForm).find(Boolean) || sentences.get(signal.sentence);
    if (!found) continue;
    const byChannel = matches[signal.channel];
    const key = identity(found);
    const previous = byChannel.get(key);
    if (!previous || previous.weight < signal.weight) byChannel.set(key, { text: found, weight: signal.weight });
  }
  return matches;
}

function readingStates(articles) {
  const saved = new Map();
  for (const article of articles) {
    if (article.sourceType !== "library" || !article.sourceId?.startsWith(READ_SOURCE)) continue;
    const key = article.sourceId.slice(READ_SOURCE.length);
    const previous = saved.get(key);
    if (previous === "read" || (previous === "unread" && article.deletedAt)) continue;
    const started = article.reading?.resume || article.reading?.furthest?.progress > 0 ||
      (article.lastReadAt && article.lastReadAt > article.createdAt);
    saved.set(key, article.deletedAt ? "deleted" : started ? "read" : "unread");
  }
  return saved;
}

export function recommendReading({ catalog, profile, preferences, now = Date.now() }) {
  const { topics, level } = normalizeReadingPreferences(preferences);
  const signals = studySignals(profile, now);
  if (!signals.length && !topics.length && !level) return [];

  const reading = readingStates(profile.localArticles);
  const assetsByArticle = new Map((catalog.learningAssets ?? []).map(assets => [assets.articleId, assets]));
  return catalog.articles.flatMap(article => {
    if (!article.content || reading.get(article.id) === "deleted") return [];
    const assets = assetsByArticle.get(article.id);
    const matches = matchBody(article.content, signals, assets?.contentVersion === article.contentVersion ? assets : null);
    const topicMatch = topics.includes(article.topic);
    const levelMatch = level === article.level;
    const preferenceScore = (topicMatch ? 3 : 0) + (levelMatch ? 2 : 0);
    const score = Object.entries(matches).reduce((total, [channel, values]) =>
      total + Math.min(SOURCE_LIMITS[channel], [...values.values()].reduce((sum, value) => sum + value.weight, 0)), preferenceScore);
    if (!score) return [];
    const evidence = Object.fromEntries(Object.entries(matches).map(([channel, values]) => [channel,
      [...values.values()].sort((a, b) => b.weight - a.weight).slice(0, 2).map(value => value.text)]));
    return [{ article, read: reading.get(article.id) === "read", score, topicMatch, levelMatch, evidence }];
  }).sort((a, b) => Number(a.read) - Number(b.read) || b.score - a.score || a.article.id.localeCompare(b.article.id))
    .slice(0, 3);
}
