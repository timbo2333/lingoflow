// Read-only projection. Keys are for this view only; never replace dictionary or favorite identities.
import { learningTokens, normalizeLearningText } from "./learning-text.mjs";
import { scopedQueryEvents } from "./learning-memory.mjs?v=recommendations-v1";
import { buildContextIndex, locateSentences } from "./context-dictionary.mjs";

const fold = text => normalizeLearningText(text || "").trim().replace(/\s+/gu, " ");
const visibleForm = item => item.displayText?.trim() || item.text;
const newest = (a,b) => (b.at || "").localeCompare(a.at || "");

// Work in UTF-16 offsets, as in Reader. No partial words or phrases across punctuation.
export function ranges(text, form, tokens = learningTokens(text)) {
  const parts = form.split(" ");
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    if (!parts.every((part, j) => {
      const t = tokens[i+j], previous = tokens[i+j-1];
      return t && fold(t[0]) === part && (!j ||
        /^\s+$/u.test(text.slice(previous.index + previous[0].length, t.index)));
    })) continue;
    const end = tokens[i+parts.length-1];
    hits.push([tokens[i].index, end.index + end[0].length]);
  }
  return hits;
}

export function practiceResult(item) {
  const aids = [item.hintCount && "字母提示", item.usedContext && "语境提示", item.heardOriginal && "朗读提示"].filter(Boolean);
  const other = {
    revealed:"查看答案", skipped:"已跳过", ended:"主动结束",
    "in-progress":"尚未完成", interrupted:"中途离开"
  };
  const knownAids = Number.isInteger(item.hintCount) && typeof item.usedContext === "boolean" &&
    typeof item.heardOriginal === "boolean";
  const label = item.result !== "matched" ? other[item.result] || "结果未知"
    : aids.length ? "借助提示完成" : !knownAids ? "完成匹配，辅助记录不全"
    : item.firstCheck === "different" ? "自行改对"
    : item.firstCheck === "matched" ? "首次检查匹配，未用提示" : "完成匹配，首检未知";
  return { label, aids };
}

export function wordEvidence({ queryEvents, baselines, favorites, project }, scope, trigger, selected) {
  const events = scopedQueryEvents(queryEvents, scope);
  const active = scope.includeWorkspace ? favorites.filter(f => !f.deletedAt) : [];
  const saved = trigger.favoriteId ? active.find(f => f.id === trigger.favoriteId) : null;
  if (trigger.favoriteId && !saved) return null;
  const type = saved?.type || "word";
  const old = scope.includeWorkspace && baselines.length ? Object.values(project([],baselines)) : [];
  const variants = new Map();
  if (saved) {
    variants.set(fold(visibleForm(saved)), visibleForm(saved));
    if (type === "word" && fold(saved.text) !== fold(visibleForm(saved))) {
      variants.set(fold(saved.text),saved.text);
    }
  } else {
    // A projected query row can group several surfaces under a single provider key.
    const bucket = events.filter(e => e.word === trigger.word).sort((a,b) => b.timestamp.localeCompare(a.timestamp));
    const legacy = old.filter(r => r.word === trigger.word);
    if (!bucket.length && !legacy.length) return null;
    for (const row of bucket) {
      const spelling = row.displayWord?.trim() || row.word;
      if (!variants.has(fold(spelling))) variants.set(fold(spelling), spelling);
    }
    if (legacy.length && !variants.has(fold(trigger.word))) variants.set(fold(trigger.word),trigger.word);
  }
  const key = selected ?? variants.keys().next().value;
  if (!key || !variants.has(key)) return null;

  const matches = active.filter(f => f.type === type && fold(visibleForm(f)) === key);
  const queries = [], unknown = [], summaries = [];
  if (type === "word") {
    for (const event of events) {
      if (event.displayWord?.trim()) {
        if (fold(event.displayWord) === key) queries.push(event);
      } else if (fold(event.word) === key || (!saved && event.word === trigger.word)) unknown.push(event);
    }
    queries.sort((a,b) => b.timestamp.localeCompare(a.timestamp));
    // A baseline is an aggregate, even when it has a sample displayWord.
    for (const row of old) {
      if (fold(row.word) === key || (!saved && row.word === trigger.word)) summaries.push(row);
    }
  }
  const contexts = new Map();
  function add(sentence, id, title, kind, at) {
    if (!sentence?.trim()) return;
    const identity = JSON.stringify([id || null, title || null, sentence]);
    const item = contexts.get(identity) || { sentence, id, title, at, kinds:new Set() };
    if (!item.at || at > item.at) item.at = at;
    item.kinds.add(kind);
    contexts.set(identity,item);
  }
  for (const f of matches) add(f.context,f.origin?.articleId,f.origin?.articleTitleSnapshot,"收藏",f.createdAt);
  for (const q of queries) {
    const c = q.readerContext;
    if (c) add(c.sentence,c.articleId,c.title,"查词",q.timestamp);
  }
  return { key, term:variants.get(key), type, variants, matches, queries, unknown, summaries,
    contexts:[...contexts.values()].sort(newest) };
}

export function practiceEvidence(records, profile) {
  const direct = [], related = [];
  for (const item of records) {
    if (!item.activity) {
      if (ranges(item.english,profile.key).length) related.push(item);
    } else if (fold(item.english) === profile.key &&
        (item.activity === profile.type || item.activity === "cloze")) {
      direct.push(item);
    }
  }
  return { direct, related };
}

// Public objects are immutable catalogue snapshots. Discard the index when their identity changes.
const publicIndexes = new WeakMap();
function indexFor(article, assets) {
  const cached = publicIndexes.get(article);
  if (cached && cached.assets === assets) return cached;
  const tokens = learningTokens(article.content);
  const words = new Set(tokens.map(t => fold(t[0])));
  const glosses = typeof Intl.Segmenter === "function" ? buildContextIndex(article,assets) : new Map();
  const entry = { assets, tokens, words, glosses };
  publicIndexes.set(article,entry);
  return entry;
}

export function locateContext(entry, form, source) {
  if (!source?.content) return null;
  const { content, glosses, publicId } = source;
  const start = content.indexOf(entry.sentence);
  if (start < 0 || start !== content.lastIndexOf(entry.sentence)) return null;
  const hits = ranges(entry.sentence,form);
  if (hits.length !== 1) return null;
  const span = hits[0].map(i => start+i).join(":");
  // A clipped historical snippet must not match part of a longer token.
  const spans = source.spans ?? new Set(ranges(content,form).map(r => r.join(":")));
  if (!spans.has(span)) return null;
  const gloss = glosses?.get(span);
  return { span, publicId, gloss:gloss?.sentence === entry.sentence ? gloss : undefined, title:source.title };
}

export function publicEvidence(catalog, profile, localSources) {
  const articles = new Map(catalog.articles.map(a => [a.id,a]));
  const assets = new Map(catalog.learningAssets?.map(a => [a.articleId,a]));
  const verified = new Map(), used = new Set(), sources = new Map();
  for (const [id,source] of localSources) {
    if (!source?.content) continue;
    const book = articles.get(source.publicId);
    if (book && book.content !== source.content) continue;
    const publicBook = book && book.content === source.content;
    sources.set(id, {
      ...source, featured:publicBook ? book : source.featured, publicId:source.publicId,
      glosses:publicBook ? indexFor(book,assets.get(book.id)).glosses : source.glosses,
      spans:new Set(ranges(source.content,profile.key).map(r => r.join(":")))
    });
  }
  for (const entry of profile.contexts) {
    const match = locateContext(entry,profile.key,sources.get(entry.id));
    if (!match) continue;
    if (match.gloss && match.gloss.phrase !== (profile.type === "phrase")) match.gloss = undefined;
    verified.set(entry,{ ...match, source:sources.get(entry.id) });
    if (match.publicId) used.add(match.publicId + ":" + match.span);
  }
  const examples = [], references = [], mentions = [], locations = new Map();
  const exercises = new Map();
  for (const item of catalog.sentences || []) {
    if (!item.sourceRef || !item.english) continue;
    if (!exercises.has(item.articleId)) exercises.set(item.articleId,[]);
    exercises.get(item.articleId).push(item);
  }
  const first = profile.key.split(" ")[0];
  for (const article of articles.values()) {
    if (!article.content) continue;
    const { tokens, words, glosses } = indexFor(article,assets.get(article.id));
    if (!words.has(first)) continue;
    const hits = ranges(article.content,profile.key,tokens);
    if (!hits.length) continue;
    const source = { content:article.content, title:article.titleEn, publicId:article.id, featured:article, glosses };
    let annotated = false;
    for (const hit of hits) {
      const span = hit.join(":");
      const gloss = glosses.get(span);
      if (!gloss || gloss.phrase !== (profile.type === "phrase")) continue;
      annotated = true;
      if (!used.has(article.id + ":" + span)) examples.push({ article, gloss, source, span,
        translation:assets.get(article.id)?.paragraphTranslations?.[gloss.context.paragraphIndex]?.chinese });
    }
    if (annotated || hits.some(h => used.has(article.id + ":" + h.join(":")))) continue;
    // A referenced sentence proves its wording, not a dictionary sense.
    let lines, reference;
    if (typeof Intl.Segmenter === "function") for (const item of exercises.get(article.id) || []) {
      if (item.contentVersion !== article.contentVersion) continue;
      const spans = ranges(item.english,profile.key);
      if (spans.length !== 1) continue;
      lines ??= locateSentences(article.content,!!assets.get(article.id)?.occurrences);
      const {paragraphIndex,sentenceIndex} = item.sourceRef;
      const line = lines[paragraphIndex]?.[sentenceIndex];
      if (line?.text !== item.english) continue;
      const span = spans[0].map(n => n + line.start).join(":");
      if (!hits.some(hit => hit.join(":") === span)) continue;
      reference = { article, source, span, sentence:line.text };
      break;
    }
    if (reference) references.push(reference);
    else {
      mentions.push(article);
      locations.set(article,{ source, span:hits[0].join(":") });
    }
  }
  return { verified, examples, references, mentions, locations };
}
