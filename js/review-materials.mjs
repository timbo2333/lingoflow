import { learningQueries, scopedQueryEvents } from "./learning-memory.mjs?v=recommendations-v1";
import { getHint } from "./lingotype-sentence-practice.mjs";
import { learningTokens as tokens, normalizeLearningText as normalized } from "./learning-text.mjs";

export const REVIEW_LABELS = Object.freeze({ word: "单词主动回忆", phrase: "短语主动回忆", cloze: "原文语境填空" });
const tidy = value => typeof value === "string" ? value.trim() : "";

// Match whole tokens while retaining the source's exact wording and character offsets.
function maskContext(text, forms) {
  const matches = tokens(text);
  const targets = [...new Set(forms.map(tidy).filter(Boolean))]
    .map(form => tokens(form).map(match => normalized(match[0])))
    .filter(target => target.length).sort((a, b) => b.length - a.length);
  let result = "";
  let previous = 0;
  let form;
  for (let index = 0; index < matches.length; index++) {
    const target = targets.find(words => words.every((word, offset) => {
      const next = matches[index + offset];
      if (!next || normalized(next[0]) !== word) return false;
      const before = matches[index + offset - 1];
      return !offset || /^\s+$/.test(text.slice(before.index + before[0].length, next.index));
    }));
    if (!target) continue;
    const start = matches[index].index;
    const last = matches[index + target.length - 1];
    const end = last.index + last[0].length;
    result += text.slice(previous, start) + "____";
    form ??= text.slice(start, end);
    previous = end;
    index += target.length - 1;
  }
  return { form, text: result + text.slice(previous) };
}

function chinesePrompt(value, forms) {
  const text = tidy(value).replace(/\\r\\n|\\r|\\n|\r\n?/g, "\n");
  const masked = maskContext(text, forms).text;
  return /\p{Script=Han}/u.test(masked) ? masked.slice(0, 600) : "";
}

function validAnswer(value, activity) {
  if (!/^[a-z]+(?:['’-][a-z]+)*(?:\s+[a-z]+(?:['’-][a-z]+)*)*$/i.test(value) || value.length > 96) return false;
  return activity === "cloze" || value.includes(" ") === (activity === "phrase");
}

export function buildReviewItem(activity, { answer, meaning, source, sentence, surface = answer, articleId = null, articleTitle = "", contentVersion = 1, translation }) {
  answer = tidy(answer).replace(/\s+/g, " ");
  surface = tidy(surface);
  const context = tidy(sentence);
  // Prefer the attested surface form. Only fall back to the headword if it occurs verbatim.
  const matched = maskContext(context, [surface]).form ?? maskContext(context, [answer]).form;
  const masked = matched && maskContext(context, activity === "cloze" ? [matched] : [matched, surface, answer]).text;
  const target = activity === "cloze" ? tidy(matched).replace(/\s+/g, " ") : answer;
  const chinese = chinesePrompt(meaning, [target, surface, answer]);
  if (!validAnswer(target, activity) || !chinese || (activity === "cloze" && !masked)) return;
  const key = normalized(target);
  return { id: `${activity}:${key}`, english: target, chinese, source, activity,
    articleId: tidy(articleId).length <= 128 ? articleId : null, articleTitle, contentVersion, context: masked || "",
    promptSourceTitle: maskContext(tidy(articleTitle), [target, surface, answer]).text,
    translation: chinesePrompt(translation, [target, surface, answer]) };
}


export function buildReviewMaterials(activity, data, scope, catalog = {}) {
  const materials = new Map();
  function add(input) {
    const item = buildReviewItem(activity, input);
    if (!item) return;
    const key = normalized(item.english);
    const existing = materials.get(key);
    if (existing && (existing.context || !item.context)) return;
    materials.set(key, item);
  }

  for (const record of data.favorites) {
    if (activity !== "cloze" && record.type !== activity) continue;
    add({ answer: record.text, meaning: record.meaning, source: "favorite", sentence: record.context,
      surface: record.displayText || record.text, articleId: record.origin?.articleId ?? null,
      articleTitle: record.origin?.articleTitleSnapshot });
  }
  if (activity === "word") {
    for (const row of learningQueries(data.queryEvents, data.baselines, scope, data.project)) {
      if (row.dictionaryFound !== true) continue;
      add({ answer: row.word, meaning: row.meaning, source: "query", surface: row.displayWord || row.word,
        sentence: row.context?.sentence, articleId: row.context?.articleId, articleTitle: row.context?.title });
    }
  }
  if (activity === "cloze") {
    const events = scopedQueryEvents(data.queryEvents, scope);
    for (const event of [...events].reverse()) {
      if (!event.dictionaryFound || !event.readerContext) continue;
      add({ answer: event.word, meaning: event.meaning, source: "query", surface: event.displayWord || event.word,
        sentence: event.readerContext.sentence, articleId: event.readerContext.articleId, articleTitle: event.readerContext.title });
    }
  }
  if (activity !== "word") {
    const articles = new Map(catalog.articles?.map(article => [article.id, article]));
    for (const assets of catalog.learningAssets ?? []) {
      const article = articles.get(assets.articleId);
      if (article?.contentVersion !== assets.contentVersion) continue;
      const entries = activity === "phrase" ? assets.phrases : [...assets.vocabulary, ...assets.phrases];
      for (const entry of entries) {
        const context = entry.context;
        add({ answer: entry.expression || entry.term, meaning: entry.meaningZh, source: "public",
          sentence: context?.sentence, surface: context?.form, articleId: article.id, articleTitle: article.titleZh,
          contentVersion: article.contentVersion, translation: assets.paragraphTranslations[context?.paragraphIndex]?.chinese });
      }
    }
  }
  return [...materials.values()];
}

export function reviewLetterHint(value, level) {
  return value.split(/\s+/).map(word => {
    if (word.length === 1) return "·";
    const hint = getHint(word, level);
    // Keep the answer hidden even for short words at the second level.
    return (hint.includes("_") ? hint : getHint(word, 1)).replaceAll(" ", "").replaceAll("_", "·");
  });
}
