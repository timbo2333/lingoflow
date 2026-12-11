import { difficultAttempts, exportAttempts, importAttempts, learningQueries, listAttempts } from "./learning-memory.mjs";
import { loadPublicLearningContent } from "./public-content-store.mjs";

const MAX_ROWS = 6;
const date = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });
const timestamp = value => value && Number.isFinite(Date.parse(value)) ? date.format(new Date(value)) : "时间未知";
const results = {
  "in-progress": "未结束", matched: "最终与原句一致", revealed: "查看了原句",
  skipped: "跳过", ended: "主动结束", interrupted: "离开时未完成"
};
const sourceLabels = {
  builtin: "内置例句", article: "文章配套练习", sentences: "指定句集",
  lookup: "按近期查词练习", retry: "困难句再练"
};

export function createLearningArchive(root, { readScope, getData, openPractice, download }) {
  const ui = Object.fromEntries([...root.querySelectorAll("[data-memory]")].map(element => [element.dataset.memory, element]));
  const browser = root.ownerDocument.defaultView;
  const lists = [ui.recent, ui.frequent, ui.favorites, ui.practice, ui.retry];
  let lifecycle;
  let generation = 0;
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
      button.textContent = "再练这句";
      button.addEventListener("click", () => void action(button));
      entry.append(button);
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

  function queryRow(row) {
    const original = row.displayWord || row.word;
    const label = original === row.word || !row.dictionaryFound ? original : `${original} · ${row.word}`;
    return item(label, `查询 ${row.count} 次 · ${timestamp(row.lastSeen)}`, [
      row.meaning || "暂无释义",
      row.context ? `出自《${row.context.title}》` : "原文出处未知",
      ...(row.context ? [row.context.sentence] : [])
    ]);
  }

  function favoriteRow(record) {
    return item(record.text, record.meaning || "收藏表达",
      [typeof record.context === "string" && record.context, record.note].filter(Boolean));
  }

  function practiceRow(record, action) {
    const details = [
      [sourceLabels[record.source], record.articleTitle || record.articleId].filter(Boolean).join(" · "),
      record.firstCheck === "different" ? "首次检查与原句有差异。"
        : record.firstCheck === "matched" ? "首次检查与原句一致。" : "未提交检查。",
      record.answered ? "本句作过答。" : "未作答。",
      `字母提示 ${record.hintCount} 次${record.heardOriginal ? " · 默写时听过原句" : ""}`
    ];
    if (record.differences.length) details.push(`与原句的差异：${record.differences.map(change =>
      change.type === "insertion" ? `多写 ${change.entered}` :
        change.type === "deletion" ? `漏写 ${change.expected}` :
          `${change.entered} → ${change.expected}`).join("，")}`);
    return item(record.english, `${results[record.result]} · ${timestamp(record.at)}`, details, action);
  }

  async function replay(record, button) {
    const initial = generation;
    const owner = scope?.owner;
    const signal = lifecycle?.signal;
    if (!owner || !signal || button.disabled) return;
    const current = () => initial === generation && !signal.aborted && scope?.owner === owner;
    button.disabled = true;
    try {
      const catalog = await loadPublicLearningContent({ signal });
      const liveScope = await readScope();
      if (!current() || liveScope?.owner !== owner) return;
      const sentence = catalog.sentences.find(row =>
        row.id === record.sentenceId && row.contentVersion === record.contentVersion && row.english === record.english);
      if (!sentence) {
        ui.notice.textContent = "这个版本的句子暂不可用，历史练习仍保留。";
        return;
      }
      await openPractice([sentence], new Map(catalog.articles.map(article => [article.id, article.titleZh])), current);
    } catch {
      if (current()) ui.notice.textContent = "暂时无法加载这句练习。";
    } finally { button.disabled = false; }
  }

  async function refresh(message = "") {
    const current = ++generation;
    scope = null;
    lists.forEach(list => list.replaceChildren());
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
      scope = next;
      display(ui.recent, rows, queryRow, "查过的单词会出现在这里。");
      display(ui.frequent, [...rows].sort((a, b) => b.count - a.count), queryRow, "多次查询后，可以在这里回顾。");
      display(ui.favorites, data.favorites, favoriteRow, "收藏的单词或短语会出现在这里。");
      display(ui.practice, attempts, record => practiceRow(record), "开始一次原句练习后，可以在这里回顾。");
      display(ui.retry, difficultAttempts(attempts), record => practiceRow(record, button => replay(record, button)),
        "用过提示或与原句有差异的句子，可以在这里再练。");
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
    if (lifecycle) return;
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
    lists.forEach(list => list.replaceChildren());
  }

  return { mount, unmount };
}
