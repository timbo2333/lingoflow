import { difficultAttempts, exportAttempts, importAttempts, learningQueries, listAttempts, recommendPractice } from "./learning-memory.mjs?v=recommendations-v1";
import { loadPublicLearningContent } from "./public-content-store.mjs?v=public-retry-v1";
import { REVIEW_LABELS } from "./review-materials.mjs?v=1.1";

const MAX_ROWS = 6;
const RECENT_QUERY_WINDOW = 30 * 24 * 60 * 60 * 1000;
const date = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });
const timestamp = value => value && Number.isFinite(Date.parse(value)) ? date.format(new Date(value)) : "时间未知";
const results = {
  "in-progress": "尚未完成", revealed: "查看了原句",
  skipped: "已跳过", ended: "主动结束", interrupted: "离开时未完成"
};
const sourceLabels = {
  builtin: "随心练习", article: "文章配套练习", sentences: "指定句集",
  lookup: "根据近期查词练习", retry: "温习困难句子", favorite: "我的收藏", query: "本机查词", personal: "定制短文", public: "精选阅读"
};

function reviewReason(record) {
  const original = record.activity ? "目标答案" : "原句";
  return [record.firstCheck === "different" && `首次作答与${original}有差异`,
    record.hintCount > 0 && "用过字母提示", record.usedContext && "看过语境提示", record.heardOriginal && `默写时听过${original}`,
    record.result === "revealed" && `查看了${original}`].filter(Boolean).join("、");
}

function practiceOutcome(record) {
  if (record.result === "matched") {
    return record.hintCount > 0 || record.heardOriginal || record.usedContext ? "使用提示后回忆成功" : "独立回忆成功";
  }
  if (record.result === "revealed" && record.activity) return "查看答案后完成";
  if (record.result === "in-progress" && record.firstCheck === "different") return record.activity ? "与目标答案有差异" : "与原句有差异";
  return results[record.result];
}

export function createLearningArchive(root, { readScope, getData, openPractice, dictionaryLines, download, openBook, openPrivateReader, getArticleReadingLabel }) {
  const ui = Object.fromEntries([...root.querySelectorAll("[data-memory]")].map(element => [element.dataset.memory, element]));
  const browser = root.ownerDocument.defaultView;
  const lists = [ui.recent, ui.frequent, ui.favorites, ui.practice, ui.retry];
  let lifecycle;
  let generation = 0;
  let practiceRequest = 0;
  let scope;
  let fileScope;

  function item(title, caption, lines = [], action) {
    const entry = root.ownerDocument.createElement("li");
    const details = root.ownerDocument.createElement("details");
    const summary = root.ownerDocument.createElement("summary");
    const label = root.ownerDocument.createElement("span");
    const meta = root.ownerDocument.createElement("small");
    label.textContent = title;
    meta.textContent = caption;
    summary.append(label, meta);
    details.append(summary);
    for (const text of lines) {
      const line = root.ownerDocument.createElement("p");
      line.textContent = text;
      details.append(line);
    }
    entry.append(details);
    if (action) {
      const button = root.ownerDocument.createElement("button");
      button.className = "secondary";
      button.type = "button";
      button.textContent = action.label;
      if (action.description) button.setAttribute("aria-label", action.description);
      const status = root.ownerDocument.createElement("p");
      status.className = "memoryActionStatus";
      status.setAttribute("role", "status");
      button.addEventListener("click", () => void action.run(button, status));
      entry.append(button, status);
    }
    return entry;
  }

  function display(list, records, render, empty) {
    if (records.length) list.replaceChildren(...records.slice(0, MAX_ROWS).map(render));
    else {
      const message = root.ownerDocument.createElement("li");
      message.className = "memoryEmpty";
      message.textContent = empty;
      list.replaceChildren(message);
    }
  }

  function definitionLines(record) {
    const meanings = dictionaryLines(record.meaning, "暂无释义");
    const pos = dictionaryLines(record.pos).filter(label => !meanings.some(line => line.startsWith(label)));
    return { pos, meanings };
  }

  function queryRow(row, showPractice = false) {
    const original = row.displayWord || row.word;
    const label = original === row.word || !row.dictionaryFound ? original : `${original} · ${row.word}`;
    const { pos, meanings } = definitionLines(row);
    return item(label, `查询 ${row.count} 次 · ${timestamp(row.lastSeen)}`, [
      ...pos, ...meanings,
      row.context ? `出自《${row.context.title}》` : "原文出处未知",
      ...(row.context ? [row.context.sentence] : [])
    ], showPractice ? {
      label: "练习相关原句", description: `练习 ${original} 的相关原句`,
      run: (button, status) => launchPractice(button, status, catalog => {
        const matches = recommendPractice("lookup", catalog.sentences, { queries: [row] });
        return {
          sentences: matches.map(({ sentence }) => sentence),
          memorySource: "lookup", reason: matches[0]?.reason,
          empty: `当前题库没有与 ${original} 匹配的原句（0 句）。`
        };
      })
    } : undefined);
  }

  function favoriteRow(record) {
    const { pos, meanings: [first, ...rest] } = definitionLines(record);
    return item(record.text, first,
      [...pos, ...rest, typeof record.context === "string" && record.context, record.note].filter(Boolean));
  }

  function practiceRow(record, suggest = false) {
    const reason = reviewReason(record);
    const outcome = `${practiceOutcome(record)} · ${timestamp(record.at)}`;
    const details = [
      suggest && outcome,
      [REVIEW_LABELS[record.activity], sourceLabels[record.materialSource || record.source], record.articleTitle || record.articleId].filter(Boolean).join(" · "),
      !suggest && reason,
      !record.answered && "还没作答",
      record.hintCount > 0 && `用了 ${record.hintCount} 次字母提示`
    ].filter(Boolean);
    if (record.differences.length) details.push(`与${record.activity ? "目标答案" : "原句"}的差异：${record.differences.map(change =>
      change.type === "insertion" ? `多写 ${change.entered}` :
        change.type === "deletion" ? `漏写 ${change.expected}` :
          `${change.entered} → ${change.expected}`).join("，")}`);
    const caption = suggest ? `再练理由：${reason}` : outcome;
    return item(record.english, caption, details, suggest ? {
      label: "再练这句", run: (button, status) => launchPractice(button, status, catalog => ({
        sentences: catalog.sentences.filter(row => row.id === record.sentenceId &&
          row.contentVersion === record.contentVersion && row.english === record.english),
        memorySource: "retry", reason: `再练理由：${reason}`,
        empty: "这个版本的句子暂不可用，历史练习仍保留。"
      }), record.articleId)
    } : undefined);
  }

  async function launchPractice(button, status, select, articleId) {
    const initial = generation;
    const activeScope = scope;
    const signal = lifecycle?.signal;
    if (!activeScope || !signal || button.disabled) return;
    const request = ++practiceRequest;
    const current = () => initial === generation && request === practiceRequest && !signal.aborted;
    button.disabled = true;
    status.textContent = "正在查找原句…";
    try {
      const personal = articleId?.startsWith("personal:");
      let catalog;
      if (personal) {
        const { getPrivate } = await import("./personal-store.mjs");
        const { parsePersonal, practiceSet } = await import("./personal-content.mjs?v=1.1");
        const row = await getPrivate(activeScope.owner, articleId);
        catalog = row ? {
          sentences: practiceSet(parsePersonal(JSON.stringify(row.data)), articleId),
          articles: [{ id: articleId, titleZh: row.data.title.zh }]
        } : { sentences: [], articles: [] };
      } else catalog = await loadPublicLearningContent({ signal });
      const liveScope = await readScope();
      if (!current()) return;
      if (liveScope?.owner !== activeScope.owner || liveScope.includeWorkspace !== activeScope.includeWorkspace) {
        status.textContent = "本机档案已切换，请重新打开此页。";
        return;
      }
      const { sentences, memorySource, reason, empty } = select(catalog);
      if (!sentences.length) {
        status.textContent = empty;
        return;
      }
      const opened = await openPractice(sentences, {
        memorySource, reason, personalOwner: personal ? activeScope.owner : undefined, articleTitles: new Map(catalog.articles.map(article => [article.id, article.titleZh]))
      }, current);
      if (!opened && current()) status.textContent = "暂时无法打开练习。";
    } catch {
      if (current()) status.textContent = "暂时无法加载练习。";
    } finally {
      if (request !== practiceRequest) status.textContent = "";
      button.disabled = false;
    }
  }

  async function showBooks(active, current) {
    const [{ jacket }, { listPrivate }] = await Promise.all([import("./edition-covers.mjs"), import("./personal-store.mjs")]);
    const [ordinary, personal] = await Promise.all([
      active.includeWorkspace ? browser.LingoFlowArticleLibrary.listArticles() : [],
      listPrivate(active.owner)
    ]);
    const books = ordinary.filter(a => a.lastReadAt > a.createdAt || a.reading?.resume || a.reading?.updatedAt)
      .map(article => ({ article, at: article.lastReadAt, label: getArticleReadingLabel(article) }));
    for (const { id, reading, data } of personal) {
      if (!reading?.resume) continue;
      books.push({ article:{ id, title:data.title.en, titleZh:data.title.zh, level:data.suggestedLevel },
        at:reading.resume.updatedAt || reading.updatedAt, label:"定制短文 · 可续读", private:true });
    }
    const latest = await readScope();
    if (current !== generation || latest?.owner !== active.owner || latest.includeWorkspace !== active.includeWorkspace ||
        latest.bindingId !== active.bindingId) return;
    if (!books.length) ui.books.textContent = "打开一本精选读物，下一次从这里接着读。";
    for (const book of books.sort((a,b) => (Date.parse(b.at)||0)-(Date.parse(a.at)||0)).slice(0,3)) {
      const link = document.createElement("button");
      link.className = "homeTextButton";
      const name = document.createElement("span");
      name.textContent = book.article.title;
      const label = document.createElement("small");
      label.textContent = book.label;
      name.append(label);
      link.append(jacket(book.article),name);
      link.onclick = async () => {
        link.disabled = true;
        try {
          const check = await readScope();
          if (generation !== current || check?.owner !== active.owner || check.includeWorkspace !== active.includeWorkspace) return;
          if (book.private) await openPrivateReader(book.article.id);
          else await openBook(book.article.id, { isCurrent: () => generation === current });
        } catch { ui.notice.textContent = "暂时无法打开，请到私人藏书查看。"; }
        finally { link.disabled = false; }
      };
      ui.books.append(link);
    }
    return books.length;
  }

  async function refresh(message = "") {
    const current = ++generation;
    root.dataset.archiveState = "pending";
    scope = null;
    lists.forEach(list => list.replaceChildren());
    ui.overview.hidden = true;
    ui.welcome.hidden = true;
    ui.books.replaceChildren();
    ui.older.hidden = true;
    ui.older.onclick = null;
    ui.history.open = root.dataset.journal === "practice";
    ui.export.disabled = ui.import.disabled = true;
    ui.notice.textContent = "正在读取本机档案…";
    try {
      const next = await readScope();
      if (current !== generation) return;
      if (!next) {
        ui.notice.textContent = "暂时无法确认档案归属。请检查当前账号连接。";
        return;
      }
      const data = getData(next);
      const rows = learningQueries(data.queryEvents, data.baselines, next, data.project);
      const attempts = await listAttempts(next.owner);
      const latest = await readScope();
      if (current !== generation) return;
      if (latest?.owner !== next.owner || latest.includeWorkspace !== next.includeWorkspace) {
        ui.notice.textContent = "本机档案已切换，请重新打开此页。";
        return;
      }
      const hasActivity = Boolean(rows.length || data.favorites.length || attempts.length);
      let bookCount;
      if (root.dataset.journal === "review") {
        const books = showBooks(next, current).catch(() => {
          if (generation === current) ui.books.textContent = "暂时无法读取藏书。";
          return null;
        });
        // Existing collections and exercises need not wait for book storage.
        if (!hasActivity) {
          bookCount = await books;
          if (current !== generation) return;
          if (bookCount === undefined) {
            ui.notice.textContent = "本机档案已切换，请重新打开此页。";
            return;
          }
        }
      }
      scope = next;
      const recentCutoff = Date.now() - RECENT_QUERY_WINDOW;
      const frequent = rows.filter(row => Date.parse(row.lastSeen) >= recentCutoff).sort((a, b) => b.count - a.count);
      ui.queryCount.textContent = rows.reduce((total, row) => total + row.count, 0);
      ui.favoriteCount.textContent = data.favorites.length;
      ui.practiceCount.textContent = attempts.length;
      // A reader can have books without ever looking up a word. A failed
      // shelf read is also different from a confirmed empty library.
      const empty = !hasActivity && bookCount === 0;
      ui.overview.hidden = !hasActivity;
      ui.welcome.hidden = !empty;
      ui.books.hidden = empty;
      ui.booksTitle.textContent = empty ? "从一篇短文开始" : "翻过的书";
      display(ui.retry, difficultAttempts(attempts), record => practiceRow(record, true),
        "用过提示或与原句有差异的句子，可以在这里再练。");
      display(ui.frequent, frequent, row => queryRow(row, true), "近 30 天还没有查词记录。");
      display(ui.recent, rows, queryRow, "查过的单词会出现在这里。");
      display(ui.favorites, data.favorites, favoriteRow, "收藏的单词或短语会出现在这里。");
      display(ui.practice, attempts, record => practiceRow(record), "完成一次练习后，可以在这里回顾。");
      let count = MAX_ROWS;
      ui.older.hidden = attempts.length <= count;
      ui.older.onclick = () => {
        const more = attempts.slice(count, count + 12);
        ui.practice.append(...more.map(record => practiceRow(record)));
        count += more.length;
        ui.older.hidden = attempts.length <= count;
      };
      root.dataset.archiveState = empty ? "empty" : "ready";
      ui.notice.textContent = message;
      ui.export.disabled = ui.import.disabled = false;
    } catch {
      if (current === generation) ui.notice.textContent = "暂时无法读取本机档案。";
    }
  }

  async function exportBackup() {
    const initial = generation;
    const owner = scope?.owner;
    if (!owner) return;
    try {
      const data = await exportAttempts(owner);
      if ((await readScope())?.owner !== owner || initial !== generation) return;
      download(new Blob([JSON.stringify(data)], { type: "application/json" }), "lingoflow-practice-backup.json");
      ui.notice.textContent = "已导出本机练习备份。";
    } catch {
      if (initial === generation) ui.notice.textContent = "暂时无法导出练习备份。";
    }
  }

  async function restoreBackup() {
    const file = ui.file.files?.[0];
    const initial = fileScope?.generation;
    const owner = fileScope?.owner;
    ui.file.value = "";
    fileScope = undefined;
    if (!file || !owner || initial !== generation) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("File too large");
      const payload = JSON.parse(await file.text());
      if ((await readScope())?.owner !== owner || initial !== generation) return;
      const count = await importAttempts(owner, payload);
      if (initial === generation) await refresh(count ? `已恢复 ${count} 条练习。` : "没有需要新增的练习记录。");
    } catch {
      if (initial === generation) ui.notice.textContent = "无法导入。请确认文件格式和当前账号。";
    }
  }

  function mount() {
    // Back from the shelf may reuse a mounted journal after a book was deleted.
    if (lifecycle) return void refresh();
    lifecycle = new AbortController();
    const { signal } = lifecycle;
    browser.addEventListener("lingoflow:auth-state", () => void refresh(), { signal });
    browser.addEventListener("pagehide", unmount, { signal });
    ui.export.addEventListener("click", exportBackup, { signal });
    ui.import.addEventListener("click", () => {
      if (scope) {
        fileScope = { generation, owner: scope.owner };
        ui.file.click();
      }
    }, { signal });
    ui.file.addEventListener("change", restoreBackup, { signal });
    void refresh();
  }

  function unmount() {
    lifecycle?.abort();
    lifecycle = scope = fileScope = undefined;
    generation++;
    root.dataset.archiveState = "pending";
    ui.books.replaceChildren();
    ui.older.onclick = null;
    lists.forEach(list => list.replaceChildren());
    ui.overview.hidden = true;
  }

  return { mount, unmount, refresh };
}
