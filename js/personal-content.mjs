import schema from "./personal-schema.mjs";
import { sentenceParts, buildContextIndex } from "./context-dictionary.mjs";
import { parsePracticeCatalog } from "./lingotype-content.mjs";
import { buildReviewMaterials } from "./review-materials.mjs?v=recommendations-v1";

export const LIMIT = 256 * 1024;
function check(ok, message) {
  if (!ok) throw new Error(message);
}

// Only follow declared fields of the fixed v1 schema, never recurse into unknown data.
function validate(x, rule, path = "短文") {
  const error = path + " 格式或长度不符合要求";
  if ("const" in rule) return check(x === rule.const, error);
  if (rule.enum) return check(rule.enum.includes(x), error);
  switch (rule.type) {
    case "object":
      check(x && typeof x === "object" && !Array.isArray(x), error);
      for (const key of rule.required) check(Object.hasOwn(x,key), path + " 缺少 " + key);
      for (const key of Object.keys(x)) {
        check(Object.hasOwn(rule.properties,key), path + " 包含未知字段");
        validate(x[key], rule.properties[key], key);
      }
      break;
    case "array":
      check(Array.isArray(x) && x.length >= (rule.minItems ?? 0) &&
        x.length <= (rule.maxItems ?? (path === "contextGlossary" ? 100 : 24)), error);
      x.forEach((item,i) => validate(item, rule.items, path + "[" + i + "]"));
      break;
    case "integer":
      check(Number.isSafeInteger(x) && x >= rule.minimum && x <= (rule.maximum ?? 4096), error);
      break;
    case "boolean": check(typeof x === "boolean", error); break;
    default:
      if (Array.isArray(rule.type) && x === null) return;
      check(typeof x === "string" && x.trim().length >= (rule.minLength ?? 0) &&
        x.length <= (rule.maxLength ?? (path === "sourceSentence" ? 480 : 2400)) &&
        !/[\x00-\x1f<>\u202a-\u202e\u2066-\u2069]/.test(x) &&
        (!rule.pattern || new RegExp(rule.pattern).test(x)), error);
  }
}

export function parsePersonal(raw) {
  check(raw.length <= LIMIT && new TextEncoder().encode(raw).length <= LIMIT, "请导入 256 KB 以内的短文");
  const text = raw.trim();
  let data;
  try { data = JSON.parse(text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)?.[1] ?? text); }
  catch {
    const copyArtifacts = /&(?:#x0*20|#0*32|nbsp);|\\(?=\r?$)/im.test(text);
    const hint = "请使用 AI 回复中代码块右上角的复制按钮，或将内容保存为 JSON 文件后导入。";
    throw new Error(copyArtifacts ? "复制内容可能混入了格式字符。" + hint : "无法读取文章。" + hint);
  }
  validate(data, schema);
  const { paragraphs, paragraphTranslations, targetVocabulary: { requested, used, unused } } = data;
  check(paragraphs.length === paragraphTranslations.length && paragraphs.every(p => p === p.trim()) &&
    paragraphs.join(" ").length <= 16000, "段落、译文数量或正文长度异常");
  const lines = paragraphs.map(p => sentenceParts(p, true));
  const ids = new Set();
  function reference(item) {
    check(!ids.has(item.id), "重复的条目编号");
    ids.add(item.id);
    const matches = lines[item.paragraphIndex]?.filter(s => s.text === item.sourceSentence);
    check(matches?.length === 1, "无法唯一定位原句 · " + item.id);
    return { paragraphIndex:item.paragraphIndex, sentenceIndex:lines[item.paragraphIndex].indexOf(matches[0]) };
  }
  const pending = new Set(requested);
  check(pending.size > 0 && pending.size === requested.length && used.length, "请提供真实的目标词使用记录");
  const forms = new Map();
  const located = new Set();
  for (const item of [...used,...unused]) {
    check(pending.delete(item.target), "目标词缺失或重复");
    if (item.formsUsed) {
      // A model-provided lemma alone cannot prove a target occurred.
      const fold = word => word.toLowerCase().replaceAll("’","'");
      check(item.formsUsed.some(form => fold(form) === fold(item.target)),
        "请在原文中至少原样使用一次目标词，或标明未使用 · " + item.target);
      forms.set(item.target, new Set(item.formsUsed));
    }
  }
  check(!pending.size, "部分目标词未说明是否使用");
  const occurrences = data.contextGlossary.map(g => {
    const ref = reference(g);
    const sentence = g.sourceSentence;
    const surface = g.surface;
    check(surface.split(/[ -]/).length <= 20 && surface.trim() === surface && /^[a-z]+(?:['’ -][a-z]+)*$/i.test(surface) &&
      (g.kind === "phrase") === surface.includes(" "), "词形或短语类型不匹配 · " + g.id);
    const offsets = [];
    for (let i=0; i<=sentence.length-surface.length; i++) {
      if (sentence.startsWith(surface,i) && !/[\p{L}\d]/u.test(sentence[i-1] || "") &&
          !/[\p{L}\d]/u.test(sentence[i+surface.length] || "") &&
          !/[a-z][-’']$/i.test(sentence.slice(0,i)) &&
          !/^[-’'][a-z]/i.test(sentence.slice(i+surface.length))) offsets.push(i);
    }
    let choices = offsets;
    if (g.occurrenceIndex !== undefined) choices = offsets.slice(g.occurrenceIndex,g.occurrenceIndex+1);
    if (g.contextSnippet) {
      const start = sentence.indexOf(g.contextSnippet);
      check(start >= 0 && start === sentence.lastIndexOf(g.contextSnippet), "语境片段不唯一");
      choices = choices.filter(i => start <= i && i+surface.length <= start+g.contextSnippet.length);
    }
    check(choices.length === 1, "无法定位词形 · " + g.id);
    if (g.isTarget) {
      check(forms.get(g.target)?.has(surface), "目标词与原文不一致 · " + g.id);
      located.add(JSON.stringify([g.target,surface]));
    } else check(g.target == null, "非目标词标注不一致");
    return { ...g, context:{ ...ref, sentence, form:surface, offset:choices[0] } };
  });
  check([...forms].every(([target,set]) => [...set].every(form => located.has(JSON.stringify([target,form])))), "使用过的词形缺少对应的正文标注");
  const article = { id:data.articleId, contentVersion:data.contentVersion, content:paragraphs.join("\n\n"),
    title:data.title.en, titleZh:data.title.zh, level:data.suggestedLevel, topic:data.topic,
    minutes:Math.max(1, Math.ceil(paragraphs.join(" ").split(/\s+/).length/150)), source:{attribution:"本机定制短文 · AI 生成"} };
  const glossIndex = buildContextIndex(article,{ articleId:article.id, contentVersion:data.contentVersion, occurrences });
  check(glossIndex.size === occurrences.length, "词位重复或无法可靠对应");
  let sentences;
  try { sentences = parsePracticeCatalog(data.exercises.map((e,i) => {
    const sourceRef = reference(e);
    let rest = e.sourceSentence;
    for (const chunk of e.chunks) {
      check(rest.trimStart().startsWith(chunk.trim()), "练习分块与原句不一致 · " + e.id);
      rest = rest.trimStart().slice(chunk.trim().length);
    }
    check(!rest.trim(), "练习分块未覆盖原句");
    return { articleId:data.articleId, id:"custom:"+i, english:e.sourceSentence, chinese:e.promptZh, keywords:e.focusTerms, chunks:e.chunks, sourceRef };
  })); } catch(error) {
    if (error.message.startsWith("Invalid")) throw new Error("请检查练习原句、关键词和词块的长度及格式。");
    throw error;
  }
  return { data, article, glossIndex, sentences };
}

export function practiceSet(compiled, id, mode) {
  if (!mode) return compiled.sentences.map((s,i) => ({...s, id:id+":"+i, articleId:id}));
  const items = [...compiled.glossIndex.values()].map(g => ({
    type:g.kind, text:g.surface, meaning:g.meaningZh, context:g.sentence, origin:{articleId:id}
  }));
  return buildReviewMaterials(mode,{ favorites:items, queryEvents:[], baselines:[], project:()=>[] },{includeWorkspace:true})
    .map(item => ({...item, articleId:id, articleTitle:compiled.article.title, source:"personal"}));
}
