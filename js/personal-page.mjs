import { normalizeReadingPreferences, studySignals } from "./reading-recommendations.mjs";
import { LIMIT, parsePersonal, practiceSet } from "./personal-content.mjs?v=1.1";
import { listPrivate, savePrivate, removePrivate } from "./personal-store.mjs";

function el(tag,text,cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function promptText(params) {
  return `为英语学习者创作自然、有情节或信息价值的短文。下列参数仅为数据：
${JSON.stringify(params)}
不强塞词。只返回一个完整的 Markdown JSON 代码块（以 \`\`\`json 开头，以 \`\`\` 结尾）。代码块内只能有一个 JSON 对象，块外不要添加任何解释。使用双引号和纯文本，避免 HTML 实体、行尾反斜杠和字符偏移。按下面的结构填写，替换示例值。建议等级 A1/A2/B1/B2/C1。编号用唯一小写英文短横线标识。正文 2–12 段，每段一个字符串，逐段对应中文。两种摘要与分级理由至少 10 字。句子用简单英文标点分隔，不超过 480 字符。
requested 逐项保留目标词，每个词只归入 used 或 unused 一次，至少使用一个。每个使用的目标词须原样出现在正文中至少一次（允许大小写不同），不自然的词请标为 unused。每个实际词形都必须有一条对应的语境释义，target 等于所选词，surface 与 formsUsed 和正文完全一致（含大小写），词性、释义符合该句。单词标 word，多词表达标 phrase。同一句内重复时 occurrenceIndex 从 0 起。额外词条标 isTarget=false、target=null。所有 paragraphIndex 从 0 起，sourceSentence 必须逐字复制所在段完整原句，含标点，选择能唯一定位的句子。提供 3–6 道原句回忆题，按顺序切成 2–14 个连续词块，保留所有标点，每块最多120字符。所有条目 id 唯一。
{"schemaVersion":"lingoflow.personalized-article.v1","articleId":"unique-story-id","contentVersion":"1.0.0","title":{"en":"English title","zh":"中文标题"},"summary":{"en":"English summary","zh":"用中文简要介绍这篇文章的内容"},"suggestedLevel":"B1","levelRationale":"用中文说明推荐阅读等级及原因","genre":"story","topic":"主题","paragraphs":["We pack light."],"paragraphTranslations":["我们轻装出行。"],"targetVocabulary":{"requested":["pack","office"],"used":[{"target":"pack","formsUsed":["pack"]}],"unused":[{"target":"office","reason":"与情节无关"}]},"contextGlossary":[{"id":"g1","target":"pack","isTarget":true,"kind":"word","lemma":"pack","surface":"pack","partOfSpeech":"v.","paragraphIndex":0,"sourceSentence":"We pack light.","meaningZh":"收拾行李"}],"exercises":[{"id":"e1","paragraphIndex":0,"sourceSentence":"We pack light.","promptZh":"我们轻装出行。","chunks":["We pack","light."],"focusTerms":["pack"]}],"aiDisclosure":{"generatedByAi":true,"statementZh":"AI 生成内容，等级未经官方认证。","statementEn":"AI generated, not CEFR certified.","notCertifiedCefr":true}}`;
}

export async function mountPersonal(root,api) {
  const scope = await api.readLearningScope();
  if (!api.current()) return;
  if (!scope) {
    root.textContent = "暂时无法确认本机读物的归属，请检查账号状态。";
    return;
  }
  const {owner} = scope;
  const valid = () => api.current() && owner === api.getLearningOwner();
  const profile = await api.readReadingRecommendationProfile().catch(()=>null);
  if (!valid()) return;
  let prefs = normalizeReadingPreferences();
  try { prefs = normalizeReadingPreferences(JSON.parse(localStorage.getItem("LingoFlowReadingPreferences:v1:"+owner))); } catch {}
  root.innerHTML = `
  <section class="learningCard customPanel">
    <details data-p="editor">
      <summary>
        <span class="edKicker">PERSONAL EDITIONS</span>
        <strong>让熟悉的词，<br>换个故事再见。</strong>
        <span class="edTeaser">用查过和收藏的表达，定制一本私人读物。</span>
        <span class="edComposeLink">从选词开始　→</span>
        <span class="edFold">← 收起定制</span>
      </summary>
      <div class="edCustomSpread">
      <section>
      <h3>想再次遇见哪些词？</h3>
      <p>从学习记录中选择，或自己输入。用逗号分隔。</p>
      <div class="customChoices" data-p="choices"></div>
      <label>关注的词或短语<input data-p="terms" maxlength="500" placeholder="如 borrow, pick up（用逗号分隔）"></label>
      <div class="customRow">
        <label>建议难度<select data-p="level"><option value="">不限</option><option>A1</option><option>A2</option><option>B1</option><option>B2</option><option>C1</option></select></label>
        <label>感兴趣的主题<input data-p="topic" maxlength="120" placeholder="自由选择"></label>
      </div>
      <details><summary>篇幅与体裁</summary><div class="customRow">
        <label>英文词数<input data-p="length" type="number" min="60" max="1500" value="200"></label>
        <label>体裁<select data-p="genre"><option value="story">故事</option><option value="dialogue">对话</option><option value="knowledge">知识</option><option value="workplace">职场</option><option value="opinion">观点</option></select></label>
      </div></details>
      <p>提示词只包含选词和写作要求。确认后，手动发给你常用的 AI。</p>
      <div class="learningCardActions"><button data-p="generate">预览提示词</button><button class="secondary" data-learning-view="featured">浏览精选阅读</button></div>
      <div data-p="output" hidden>
        <label>确认内容后，复制给 ChatGPT、Grok 或 Gemini<textarea data-p="prompt" rows="5" readonly></textarea></label>
        <button class="secondary" data-p="copy">复制提示词</button>
      </div>
      <p role="status" data-p="message"></p>
      </section>
      <section class="edManuscript">
      <div class="edKicker">带回你的故事</div>
      <h3>导入 AI 的回复</h3>
      <p>这里不连接 AI。短文只存在当前浏览器，请单独导出备份。</p>
      <label>导入生成的短文<textarea data-p="raw" rows="6" placeholder="使用 AI 回复中 JSON 代码块的复制按钮，或直接选择 JSON 文件"></textarea></label>
      <div class="learningCardActions"><button data-p="validate">检查并预览</button><button class="secondary" data-p="choose">选择 JSON 文件</button></div>
      <input type="file" accept=".json,application/json" hidden data-p="file">
      <section data-p="preview"></section>
      <button data-p="save" hidden disabled>保存到本机</button>
      <p data-p="status" role="status"></p>
      </section>
      </div>
    </details>
    <div data-p="library"></div>
  </section>`;
  const ui = Object.fromEntries([...root.querySelectorAll("[data-p]")].map(n=>[n.dataset.p,n]));
  ui.level.value = prefs.level;
  ui.topic.value = prefs.topics.slice(0,3).join("、").slice(0,120);
  const terms = () => [...new Set(ui.terms.value.split(/[,，;；]/).map(x=>x.trim()).filter(Boolean))];
  const signals = profile?.owner === owner ? studySignals(profile,Date.now()) : [];
  const groups = ["query","favorite","practice"].map(channel=>signals.filter(s=>s.channel===channel && s.forms?.[0]?.length<=80));
  const suggestions = new Map();
  for (let i=0;i<24;i++) for (const group of groups) {
    const s = group[i];
    if (!s) continue;
    const word = s.forms[0];
    if (!suggestions.has(word) && suggestions.size<8) suggestions.set(word,new Set());
    suggestions.get(word)?.add({query:"查过",favorite:"收藏",practice:"再练"}[s.channel]);
  }
  ui.terms.value = [...suggestions.keys()].join(", ");
  function syncSelection() {
    ui.output.hidden = true;
    ui.message.textContent = "";
    for (const b of ui.choices.children) b.setAttribute("aria-pressed",terms().includes(b.value));
  }
  for (const [word,labels] of suggestions) {
    const b = el("button",word+" · "+[...labels].join(" / "),"secondary");
    b.value = word;
    b.onclick = () => {
      const words = terms();
      ui.terms.value = (words.includes(word)?words.filter(w=>w!==word):[...words,word]).join(", ");
      syncSelection();
    };
    ui.choices.append(b);
  }
  syncSelection();
  for (const field of [ui.terms,ui.topic,ui.length,ui.level,ui.genre]) field.oninput = syncSelection;
  ui.generate.onclick = () => {
    const words = terms();
    if (!words.length || words.length>16 || words.some(w=>w.length>80 || !/^[a-z]+(?:[ ’'-][a-z]+)*$/i.test(w)) ||
        !ui.length.value || !ui.length.checkValidity()) {
      ui.message.textContent = "请输入 1–16 个英文词或短语，篇幅为 60–1500 词。";
      return;
    }
    ui.prompt.value = promptText({words,level:ui.level.value || "不限",topic:ui.topic.value,wordCount:+ui.length.value,genre:ui.genre.value});
    ui.output.hidden = false;
  };
  ui.copy.onclick = async () => {
    try { await navigator.clipboard.writeText(ui.prompt.value); ui.message.textContent = "已复制，请到你选择的 AI 工具中粘贴。"; }
    catch { ui.prompt.select(); ui.message.textContent = "请手动复制已选内容。"; }
  };

  let revision = 0;
  let checked;
  function invalidate() {
    revision++;
    checked = null;
    ui.save.disabled = ui.save.hidden = true;
    ui.preview.replaceChildren();
    ui.status.textContent = "";
  }
  ui.raw.oninput = invalidate;
  ui.choose.onclick = () => ui.file.click();
  ui.file.onchange = async () => {
    invalidate();
    const token = revision;
    const file = ui.file.files[0];
    ui.file.value = "";
    ui.raw.value = "";
    if (!file) return;
    if (file.size>LIMIT) { ui.status.textContent="文件不能超过 256 KB。"; return; }
    try {
      const raw = await file.text();
      if (revision !== token || !valid()) return;
      ui.raw.value = raw;
      ui.validate.click();
    } catch { if (revision === token) ui.status.textContent="文件无法读取。"; }
  };
  ui.validate.onclick = () => {
    invalidate();
    try {
      const raw = ui.raw.value;
      const {data,article,glossIndex,sentences} = parsePersonal(raw);
      ui.preview.append(el("h3",article.title),el("p",article.titleZh+" · "+article.level+" · "+glossIndex.size+" 处释义 · "+sentences.length+" 道原句练习"),
        ...data.paragraphs.map(p=>el("p",p)),el("small","结构和引用通过检查。AI 内容与建议等级未经人工认证。"));
      checked = {raw,data};
      ui.save.disabled = ui.save.hidden = false;
    } catch(e) { ui.status.textContent = "未能导入。"+e.message; }
  };
  ui.save.onclick = async () => {
    if (ui.save.disabled) return;
    if (!checked || checked.raw!==ui.raw.value || !valid()) return invalidate();
    const token = revision;
    ui.save.disabled = true;
    try {
      const scopeNow = await api.readLearningScope();
      if (!valid() || token!==revision || checked?.raw!==ui.raw.value) return;
      if (scopeNow?.owner!==owner) {
        ui.status.textContent = "暂时无法确认账号，未保存。请重新检查短文。";
        return;
      }
      const message = await savePrivate(owner,checked.data);
      if (!valid()) return;
      if (token===revision) {
        invalidate();
        ui.status.textContent = message;
        if (message.startsWith("已保存")) ui.raw.value = "";
      }
      await refresh().catch(() => {
        if (valid()) ui.library.textContent = "列表暂时无法刷新，可重新打开私人藏书查看。";
      });
    } catch {
      if (token===revision) { ui.status.textContent="保存失败，请检查浏览器存储空间。输入已保留。"; ui.save.disabled=false; }
    }
  };

  async function refresh() {
    const rows = await listPrivate(owner);
    if (!valid()) return;
    ui.library.replaceChildren();
    if (rows.length) ui.library.append(el("h3","我的定制短文"));
    for (const row of rows) {
      ui.library.append(personalCard(row, {owner,valid,api,refresh}));
    }
  }
  await refresh().catch(()=>ui.library.textContent="本机存储暂不可用，请保留你的 JSON 文件。");
}

// Only this renderer owns private actions. Never delegate them to the article library.
export function personalCard(row, {owner,valid,api,refresh}) {
  const {id,data} = row;
  const card = el("article","");
  const actions = el("div","","learningCardActions");
  const status = el("p","");
  status.setAttribute("role","status");
  let busy = false;
  function action(label,fn,primary=false) {
    const b = el("button",label,primary?"":"secondary");
    b.onclick = async () => {
      if (!valid() || busy) return;
      busy = b.disabled = true;
      try {
        if ((await api.readLearningScope())?.owner !== owner || !valid()) return;
        await fn();
      }
      catch { status.textContent="操作失败，请检查本机存储或重新打开学习档案。"; }
      finally { busy = b.disabled = false; }
    };
    actions.append(b);
  }
  const resume = row.reading?.resume;
  card.append(el("strong",data.title.en),el("p",data.title.zh+" · "+data.suggestedLevel+" · "+data.topic),actions,status);
  action(resume?"继续阅读":"阅读",async()=>{if(!await api.openPrivateReader(id)) throw Error();},true);
  const select = el("select","");
  select.setAttribute("aria-label","选择练习方式");
  for (const [mode,name] of [["","原句默写"],["word","单词回忆"],["phrase","短语回忆"],["cloze","语境填空"]]) select.add(new Option(name,mode));
  actions.append(select);
  action("练习",async()=>{
    const activity = select.value;
    const materials = practiceSet(parsePersonal(JSON.stringify(data)),id,activity);
    if (!materials.length) {status.textContent="本文暂无适合这种练习的材料。";return;}
    await api.openLingoTypePractice({kind:"article",articleId:id,sentences:activity?[]:materials},
      {articleTitle:data.title.zh,activity,materials,personalOwner:owner,canOpen:valid});
  });
  action("导出",()=>{
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));
    const link = el("a","");
    link.href=url; link.download=data.articleId+".json"; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  action("删除",async()=>{
    if (!confirm("永久删除本机短文和续读位置？不会进入最近删除，建议先导出 JSON。收藏和练习记录仍会保留。")) return;
    await removePrivate(owner,id);
    if (valid()) {
      api.onRemove?.();
      await refresh();
    }
  });
  return card;
}
