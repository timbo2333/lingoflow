// One verified occurrence or a direct dictionary entry, never a search by lemma.
import { buildReviewItem } from "./review-materials.mjs?v=word-target";
import { ranges } from "./word-evidence.mjs";
import { normalizeLearningText } from "./learning-text.mjs";

const key = text => normalizeLearningText(text).trim().replace(/\s+/gu," ");

export function occurrenceQuestion(profile, match, activity = "cloze") {
  const { source, gloss, span } = match;
  if (!gloss || gloss.phrase !== (profile.type === "phrase") ||
      key(gloss.surface) !== profile.key || ranges(gloss.sentence,profile.key).length !== 1) return;
  // A meaning alone cannot distinguish an inflected form from its lemma.
  const base = gloss.lemma || gloss.term || gloss.expression;
  if (activity !== "cloze" && (!base || key(base) !== profile.key)) return;
  const [start,end] = span.split(":").map(Number);
  if (source.content.slice(start,end) !== gloss.surface) return;
  const version = source.featured?.contentVersion;
  const item = buildReviewItem(activity, {
    answer:gloss.surface, meaning:gloss.meaningZh, sentence:gloss.sentence,
    source:source.private ? "personal" : "public", articleId:source.publicId || source.id,
    articleTitle:source.title, contentVersion:Number.isSafeInteger(version) ? version : 1,
    translation:match.translation
  });
  if (!item || key(item.english) !== profile.key || !item.context ||
      ranges(item.context,profile.key).length || item.context.split("____").length !== 2) return;
  item.chinese = [gloss.partOfSpeech,item.chinese].filter(Boolean).join(" · ");
  if (ranges(item.chinese,profile.key).length) return;
  // The existing attempt format uses an integer revision. Keep a private
  // article's semantic version in its material ID, not in a new record field.
  const edition = source.private && typeof version === "string" ? "@" + version : "";
  const id = item.id + edition + "@" + span;
  if (id.length > 128) return;
  return { ...item, id };
}

export function recallQuestion(profile, material) {
  for (const match of [...material.verified.values(), ...material.examples]) {
    const item = occurrenceQuestion(profile,match,profile.type);
    if (item) return { item, match };
  }
  // An alias, a historical total or a spelling-only public match has no trusted prompt.
  for (const record of [...profile.matches,...profile.queries]) {
    const favorite = !!record.type;
    if (favorite ? key(record.text) !== profile.key :
      (!record.dictionaryFound || key(record.word) !== profile.key)) continue;
    const item = buildReviewItem(profile.type,{
      answer:profile.term, meaning:[record.pos,record.meaning].filter(Boolean).join(" "), source:favorite ? "favorite" : "query"
    });
    if (item && key(item.english) === profile.key) return { item };
  }
}
