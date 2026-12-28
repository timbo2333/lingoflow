import { wordEvidence, practiceEvidence, practiceResult, publicEvidence, ranges } from "./word-evidence.mjs";
import { occurrenceQuestion, recallQuestion } from "./word-actions.mjs";
import { listAttempts } from "./learning-memory.mjs?v=recommendations-v1";
import { loadPublicReviewContent } from "./public-content-store.mjs?v=public-retry-v1";

const dates = new Intl.DateTimeFormat("zh-CN",{ year:"numeric", month:"short", day:"numeric" });
const date = value => value && Number.isFinite(Date.parse(value)) ? dates.format(new Date(value)) : "日期未知";
const tidy = text => (text || "").replace(/\\r\\n|\\n|\\r/g,"\n").trim();
const line = (...parts) => parts.filter(Boolean).join(" · ");
function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}
const note = text => node("p","wpNote",text);
function section(title) {
  const box = node("section","wpSection");
  box.append(node("h3","",title));
  return box;
}
function disclosure(title, draw) {
  const box = node("details","wpDetails");
  box.append(node("summary","",title));
  box.addEventListener("toggle", () => draw(box), { once:true });
  return box;
}
function batch(box, rows, draw, limit=5) {
  let cursor = 0;
  const more = node("button","quietTextButton","展开更多");
  more.type = "button";
  function next() {
    more.remove();
    for (const row of rows.slice(cursor,cursor+limit)) box.append(draw(row,cursor++));
    if (cursor < rows.length) {
      more.textContent = "展开更多（还有 " + (rows.length-cursor) + " 条）";
      box.append(more);
    }
  }
  more.onclick = next;
  next();
}
function quote(text, key, offset) {
  const p = node("blockquote","wpQuote");
  p.lang = "en";
  let previous = 0;
  for (const [start,end] of ranges(text,key)) {
    if (start < previous || (offset !== undefined && offset !== start)) continue;
    p.append(text.slice(previous,start),node("mark","",text.slice(start,end)));
    previous = end;
  }
  p.append(text.slice(previous));
  return p;
}
function header(profile, { selfRating, displayPhonetic }, choose) {
  const box = node("div","wpHead");
  const { matches, term, type, variants } = profile;
  const latest = profile.queries[0];
  const title = node("h3","wpTerm",term);
  title.lang = "en";
  box.append(title,note(line(type === "phrase" ? "短语" : "单词", displayPhonetic(term, matches[0]?.phonetic || latest?.phonetic),
    matches.length ? "已收藏" : "", matches.some(f => selfRating(f.id)) ? "自评已掌握" : "")));
  if (!profile.queries.length && !matches.length && (profile.summaries.length || profile.unknown.length)) {
    box.append(note("仅留有旧词条，无法确认当时查的是哪种写法。"));
  }
  if (variants.size > 1) {
    const choices = node("div","wpForms");
    choices.append(note("分开查看相关写法"));
    for (const [key,name] of variants) {
      const b = node("button","secondary",name);
      b.type = "button";
      b.setAttribute("aria-pressed",String(key === profile.key));
      b.onclick = () => choose(key);
      choices.append(b);
    }
    box.append(choices);
  }
  if (!matches.length && latest?.meaning) {
    const meaning = tidy(latest.meaning);
    if (meaning.length > 100 || meaning.split("\n").length > 3) {
      box.append(disclosure("最近查词时的释义", d => d.append(node("p","wpText",meaning))));
    } else box.append(node("p","wpText","最近查词　"+meaning));
  }
  for (const f of matches) {
    if (!f.displayText) box.append(note("按收藏词条展示，未保留原始写法。"));
    const meaning = tidy(f.meaning);
    if (meaning.length > 100 || meaning.split("\n").length > 3) {
      box.append(disclosure("收藏释义", d => d.append(node("p","wpText",meaning))));
    } else if (meaning) box.append(node("p","wpText",meaning));
    if (f.note?.length > 140) box.append(disclosure("收藏笔记", d => d.append(node("p","wpText",f.note))));
    else if (f.note) box.append(node("p","wpText","笔记　"+f.note));
    if (f.tags?.length) box.append(note(f.tags.map(tag => "#"+tag).join("　")));
  }
  return box;
}

function action(text,fn,kind) {
  const button = node("button","wpAction",text);
  button.dataset.wordAction = kind;
  button.type = "button";
  button.onclick = () => fn(button);
  return button;
}

function tools(profile,match,launch,history = false) {
  const row = node("div","wpActions");
  row.append(action(history ? "返回原文" : "读这篇文章", b => launch(b,match),"read"));
  const item = occurrenceQuestion(profile,match);
  if (item) row.append(action("填这句", b => launch(b,match,item),"cloze"));
  return row;
}

function contexts(profile, material, launch) {
  const box = section("重温留下的原句");
  if (!profile.contexts.length) box.append(note("暂时没有留存原句。"));
  batch(box, profile.contexts, entry => {
    const block = node("div","wpPassage");
    const match = material?.verified.get(entry);
    const caption = note(line([...entry.kinds].join(" / "),entry.title || match?.title || "出处未记录"));
    caption.append(node("span","wpDate",date(entry.at)));
    block.append(caption,quote(entry.sentence,profile.key));
    if (match) {
      block.append(node("div","wpVerified",line("当前正文已定位",match.gloss?.partOfSpeech,match.gloss?.meaningZh)));
      block.append(tools(profile,match,launch,true));
    } else if (material && entry.id) block.append(note("原句快照 · 目前无法唯一定位"));
    return block;
  },3);
  return box;
}

function publicRows(profile,{ examples, references, mentions, locations },launch,api) {
  // Inspect only the visible titles, using the existing source index.
  const statuses = new Map();
  function caption(article) {
    const text = line(article.titleEn,article.level);
    const label = note(text);
    if (!statuses.has(article)) statuses.set(article,api.bookStatus(article).catch(() => "阅读情况未知"));
    statuses.get(article).then(status => {
      if (!api.signal.aborted && label.isConnected) label.textContent = line(text,status);
    });
    return label;
  }
  const box = section("换个语境认识它");
  if (examples.length || references.length || mentions.length) box.append(note("以下为精选材料。读过文章不代表学过这个词，同一写法也可能有不同含义。"));
  else box.append(note("当前可用目录中没有其他匹配材料。"));
  batch(box,[...examples,...references],match => {
    const { article, gloss } = match;
    const block = node("div","wpPassage");
    block.append(node("div","wpSense",gloss ? line(gloss.partOfSpeech,gloss.meaningZh) : "原句可核对 · 词义未标注"),
      quote(gloss?.sentence || match.sentence,profile.key,gloss?.context.offset),
      caption(article),tools(profile,match,launch));
    return block;
  },2);
  if (mentions.length) {
    box.append(disclosure("仅匹配拼写的文章 · " + mentions.length, d => {
      d.append(note("正文含相同写法，未确认该处含义。"));
      batch(d,mentions,a => action(line(a.titleEn,a.level)+" →", b => launch(b,locations.get(a)),"read"));
    }));
  }
  return box;
}

function practice(records,profile,material,launch) {
  const box = section("试着再想起它");
  const recall = recallQuestion(profile,material);
  const cloze = [...material.verified.values(),...material.examples].find(m => occurrenceQuestion(profile,m));
  const row = node("div","wpActions wpStart");
  if (recall) row.append(action(profile.type === "word" ? "单词回忆" : "短语回忆",
    b => launch(b,recall.match,recall.item),profile.type));
  if (cloze) row.append(action("原句填空",b => launch(b,cloze,occurrenceQuestion(profile,cloze)),"cloze"));
  if (row.childElementCount) box.append(row,note("一次一题，按原文或目标表达核对。"));
  else box.append(note("暂时没有足够的材料出题。"));
  box.append(node("h4","","练习记录"));
  if (!records) { box.append(note("练习记录暂时无法读取。")); return box; }
  const { direct,related } = practiceEvidence(records,profile);
  const source = { query:"查词",favorite:"收藏",public:"精选阅读",personal:"私人读物" };
  const mode = { word:"单词回忆",phrase:"短语回忆",cloze:"语境填空" };
  if (!direct.length) box.append(note("还没有以这个表达为目标的练习记录。"));
  batch(box,direct,item => {
    const row = node("div","wpRecord");
    const { label,aids } = practiceResult(item);
    row.append(node("strong","",label),note(line(mode[item.activity],source[item.materialSource],...aids,
      item.firstCheck === "different" && label !== "自行改对" ? "首次检查有差异" : "",item.articleTitle,date(item.at))));
    return row;
  },3);
  if (related.length) box.append(disclosure("相关整句练习 · " + related.length,d => {
    d.append(note("原句包含这个表达。整句结果不计入词汇回忆。"));
    batch(d,related,item => {
      const entry = node("div","wpPassage");
      entry.append(quote(item.english,profile.key),note(line(item.articleTitle,date(item.at))));
      return entry;
    });
  }));
  return box;
}

function history(profile) {
  const { matches, queries, unknown, summaries, type } = profile;
  return disclosure("查询与收藏明细",box => {
    for (const f of matches) box.append(note(line("收藏于 "+date(f.createdAt),f.origin?.articleTitleSnapshot)));
    if (type === "phrase") box.append(note("短语选区没有逐次查词记录。"));
    else if (queries.length) box.append(note("相同写法 · "+queries.length+" 次查询"));
    else box.append(note("没有保留该写法的逐次查询。"));
    if (summaries.length || unknown.length) {
      box.append(node("p","wpText","旧记录仅按词典词条列出，未计入具体写法。"));
      for (const s of summaries) box.append(note(line(s.word,"历史汇总 "+s.count+" 次",
        s.firstSeen && "最早 "+date(s.firstSeen),s.lastSeen && "最近 "+date(s.lastSeen))));
      for (const event of unknown) box.append(note(line(event.word,"写法未记录",date(event.timestamp))));
    }
    batch(box,queries,event => {
      const row = node("div","wpRecord");
      row.append(note(line(date(event.timestamp),event.source === "article" ? "阅读查词" : "直接查词",
        event.readerContext?.title)),node("p","wpText",line(event.displayWord,tidy(event.meaning))));
      return row;
    });
  });
}

// Resolve only article IDs from surviving local evidence, never by title or by searching private books.
async function sourceFor(id,api) {
  if (id.startsWith("personal:")) {
    const { getPrivate } = await import("./personal-store.mjs");
    if (api.signal.aborted) return;
    const row = await getPrivate(api.scope.owner,id);
    if (!row || api.signal.aborted) return;
    const { parsePersonal } = await import("./personal-content.mjs?v=1.1");
    const { article,glossIndex } = parsePersonal(JSON.stringify(row.data));
    return { id, private:true, featured:article, title:article.title,content:article.content,glosses:glossIndex };
  }
  const book = await api.getBook(id);
  if (!book || book.deletedAt) return;
  const publicId = book.sourceType === "library" && book.sourceId?.startsWith("featured:")
    ? book.sourceId.slice("featured:".length) : null;
  return { id,title:book.title,content:book.content,publicId };
}

export async function showProfile(body,api) {
  let generation = 0;
  const { scope,trigger,signal } = api;
  let starting = false;
  const catalog = loadPublicReviewContent({ signal }).catch(() => null);

  async function render(selected, returning) {
    const token = ++generation;
    try {
      if (!await api.current() || token !== generation) return;
      const attempts = listAttempts(scope.owner,{ create:false }).catch(() => null);
      const profile = wordEvidence(api.read(),scope,trigger,selected);
      if (!profile) { body.textContent = "原记录已变化，请返回列表重新查看。"; return; }
      const local = contexts(profile);
      const materials = note("正在核对原文与精选目录…");
      const exercises = note("正在读取本机练习…");
      body.replaceChildren(header(profile,api,render),local,materials,exercises,history(profile));
      body.scrollTop = 0;
      if (selected && !returning) body.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      const ids = new Set(profile.contexts.map(c => c.id).filter(Boolean));
      const sources = Promise.all([...ids].map(async id => [id,await sourceFor(id,api).catch(() => null)]));
      const records = await attempts;
      if (!await api.current() || token !== generation) return;
      const [books,localBooks] = await Promise.all([catalog,sources]);
      if (!await api.current() || token !== generation) return;
      const material = publicEvidence(books || { articles:[] },profile,new Map(localBooks));
      async function launch(button,match,item) {
        if (starting || token !== generation || signal.aborted) return;
        starting = true;
        const position = body.scrollTop;
        try {
          const source = match?.source;
          const valid = async () => {
            if (token !== generation || !await api.current()) return false;
            if (source?.id) {
              const now = await sourceFor(source.id,api);
              if (!now || now.content !== source.content || now.publicId !== source.publicId ||
                  now.featured?.contentVersion !== (source.private ? source.featured.contentVersion : undefined)) return false;
            }
            return token === generation && button.isConnected && await api.current();
          };
          const ok = await api.visit({ match, item, valid, resume:status => render(profile.key,{ position, practice:!!item, status }) });
          if (!ok && token === generation && !signal.aborted) {
            button.replaceWith(note("来源已变化或暂时不可用，请重新打开档案。"));
          }
        } catch {
          if (button.isConnected) button.replaceWith(note("暂时无法打开，请重新核对来源。"));
        } finally {
          starting = false;
        }
      }
      local.replaceWith(contexts(profile,material,launch));
      materials.replaceWith(books ? publicRows(profile,material,launch,api) : note("精选目录暂不可用，已保留本机记录。"));
      const panel = practice(records,profile,material,launch);
      exercises.replaceWith(panel);
      if (returning) {
        if (returning.status.saveFailed) {
          const warning = note("本题记录可能未完整保存，请检查本机存储空间。");
          warning.setAttribute("role","alert");
          panel.querySelector("h3").after(warning);
        }
        body.scrollTop = returning.practice ? panel.offsetTop - body.offsetTop : returning.position;
      }
    } catch {
      if (!signal.aborted && token === generation) body.textContent = "词汇档案暂时无法读取，请重新打开。";
    }
  }
  await render();
}
