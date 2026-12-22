import { homeShelf } from "./edition-shelf.mjs";
import { firstBook as starterId, jacket, fadeCover } from "./edition-covers.mjs";
import { FEATURED_LEVELS, filterFeaturedArticles, loadFeaturedCatalog } from "./featured-content.mjs";
import { loadPublicLearningContent } from "./public-content-store.mjs?v=public-retry-v1";
import { createFeaturedRecommendations } from "./featured-recommendations.mjs?v=editions-a";

import { buildContextIndex } from "./context-dictionary.mjs";

const material = new WeakMap();
export function readerGlosses(article) {
  return buildContextIndex(article, material.get(article));
}

const openedCatalogs = new Map();
const bundledCatalog = options => loadFeaturedCatalog(options).then(articles => {
  rememberArticles(articles);
  return articles;
});

function rememberArticles(articles, assets = []) {
  for (const article of articles) {
    const versions = openedCatalogs.get(article.id) ?? new Map();
    const asset = assets.find(item => item.articleId === article.id && item.contentVersion === article.contentVersion);
    if (asset) material.set(article, asset);
    if (asset || !versions.has(article.contentVersion)) versions.set(article.contentVersion, article);
    openedCatalogs.set(article.id, versions);
  }
}

export async function featuredReaderPresentation(saved) {
  if (saved.sourceType !== "library" || !saved.sourceId?.startsWith("featured:")) return null;
  const id = saved.sourceId.slice("featured:".length);
  const find = () => [...(openedCatalogs.get(id)?.values() ?? [])]
    .sort((a, b) => b.contentVersion - a.contentVersion).find(item => item.content === saved.content);
  const existing = find();
  if (existing) return existing;
  const config = globalThis.LingoFlowSupabaseConfig;
  const controller = new AbortController();
  const local = bundledCatalog({ signal: controller.signal });
  let timer;
  try {
    const cached = config?.publicContentEnabled ? Promise.all([
      import("./public-content-cache.mjs"), import("./public-content-remote.mjs?v=1")
    ]).then(async ([{ createPublicContentCache }, { publicReleaseUrl }]) => {
      const release = await createPublicContentCache(publicReleaseUrl(config.projectUrl)).read();
      rememberArticles(release?.payload.articles.map(bundle => bundle.article) ?? [], release?.payload.articles.map(bundle => bundle.assets));
    }) : null;
    // Optional labels must never hold up reopening one's local copy.
    await Promise.race([Promise.allSettled([local, cached]), new Promise(resolve => { timer = setTimeout(resolve, 400); })]);
    return find() ?? null;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

function publicAttribution(attribution) {
  return attribution === "LingoFlow Content Lab · 原创候选稿（AI 辅助创作）"
    ? "LingoFlow Content Lab · 原创（AI 辅助创作）"
    : attribution;
}

export function renderHomeFeatured(root, openArticle) {
  const list = root.querySelector("#homeFeaturedList");
  const status = root.querySelector("#homeFeaturedStatus");
  const start = root.querySelector("#startFromFeatured");
  const template = root.querySelector("#homeFeaturedItem");
  const shelf = homeShelf(root, open);
  const notice = root.querySelector("#homeStarterNotice");
  let opening = false;
  async function open(button, label, article) {
    if (!article || opening) return;
    opening = button.disabled = true;
    label.textContent = "";
    try {
      await openArticle(article);
    } catch (error) {
      label.textContent = error.message || "暂时无法打开文章。";
    } finally {
      opening = button.disabled = false;
    }
  }
  const bundled = bundledCatalog();
  const starter = bundled.then(articles => {
    const usable = articles.filter(article => article.content);
    const selected = usable.find(article => article.id === starterId) ?? usable.sort((a, b) =>
      FEATURED_LEVELS.indexOf(a.level) - FEATURED_LEVELS.indexOf(b.level) || a.minutes - b.minutes)[0];
    if (!selected) throw Error("Bundled article unavailable");
    shelf(usable, selected);
    return selected;
  }).catch(() => {
    start.hidden = true;
    root.querySelector("#homeExample").hidden = false;
    notice.textContent = "入门短文暂不可用，也可以使用示例文本。";
    return null;
  });
  const publicCatalog = loadPublicLearningContent().then(({ articles, learningAssets }) => {
    rememberArticles(articles, learningAssets);
    return articles;
  }).catch(() => []);
  void Promise.all([publicCatalog, starter]).then(([all, entry]) => { if (all.length) shelf(all, entry); });
  // Keep the home picks stable while the full public catalog loads in the background.
  void Promise.all([bundled.catch(() => publicCatalog), starter]).then(([articles, selected]) => {
    const readable = articles.filter(article => article.content && article.id !== (selected?.id ?? starterId));
    list.replaceChildren(...readable.slice(0, 2).map(article => {
      const row = template.content.firstElementChild.cloneNode(true);
      const button = row.querySelector("button");
      button.setAttribute("aria-label", `阅读精选文章：${article.titleZh}`);
      row.querySelector(".featuredHomeEnglish").textContent = article.titleEn;
      row.querySelector(".featuredHomeChinese").textContent = article.titleZh;
      row.querySelector(".featuredHomeMeta").textContent = `${article.level} · ${article.topic} · 约 ${article.minutes} 分钟`;
      button.addEventListener("click", () => void open(button, status, article));
      return row;
    }));
    list.hidden = !readable.length;
  });
}

export function createFeaturedPage(root, { openArticle, openPractice, getAccount, getOwner, readScope, readProfile }) {
  const ui = Object.fromEntries(Array.from(root.querySelectorAll("[data-featured]"), element => [
    element.dataset.featured, element
  ]));
  let lifecycle;
  let pending;
  let loading;
  let articles = [];
  let exercisesByArticle = new Map();
  let recommendationCatalog;
  let readerReturn;
  function rememberPosition(coverId) {
    if (lifecycle) readerReturn = { owner: getOwner(), top: window.scrollY, coverId };
  }
  const recommendations = createFeaturedRecommendations(ui.recommendations, {
    getOwner, readScope, readProfile, openArticle: (button, article) => act(button, article, openArticle)
  });

  function options(select, label, values) {
    const previous = select.value;
    const options = [new Option(label, ""), ...values.map(value => new Option(value, value))];
    select.replaceChildren(...options);
    if (values.includes(previous)) select.value = previous;
  }

  async function act(button, article, action) {
    if (pending) return;
    const current = new AbortController();
    pending = current;
    if (action === openArticle) {
      const cover = button.closest(".featuredArticle, .featuredRecommendation, .edDetail")?.querySelector(".edBook");
      fadeCover(cover);
    }
    button.disabled = true;
    ui.actionStatus.textContent = "";
    try {
      await action(article, current.signal);
    } catch (error) {
      if (!current.signal.aborted) ui.actionStatus.textContent = error.message || "暂时无法打开，请稍后重试。";
    } finally {
      if (pending === current) pending = undefined;
      button.disabled = false;
    }
  }

  function showDetail(card, article, sentences) {
    const body = ui.detailBody;
    const art = jacket(article, "neighbor");
    const label = card.querySelector(".edLabel").cloneNode(true);
    const description = card.querySelector(".edDescription").cloneNode(true);
    const actions = card.querySelector(".learningCardActions").cloneNode(true);
    const note = document.createElement("p");
    note.className = "edNote";
    note.textContent = [article.content && "开始阅读后加入私人藏书", sentences && `原句练习 · ${sentences.length} 句`]
      .filter(Boolean).join("　/　");
    for (const button of actions.querySelectorAll("button")) {
      button.onclick = () => {
        if (button.dataset.card === "read") {
          void act(button, article, openArticle);
          ui.dialog.close();
          return;
        }
        ui.dialog.close();
        card.querySelector(`[data-card="${button.dataset.card}"]`).click();
      };
    }
    body.replaceChildren(art, label, description, actions, note);
    ui.dialog.showModal();
    ui.dialog.scrollTop = 0;
  }

  function render(restoreCover) {
    ui.dialog.close();
    ui.detailBody.replaceChildren();
    const results = filterFeaturedArticles(articles, {
      query: ui.query.value, topic: ui.topic.value, level: ui.level.value
    });
    ui.count.textContent = results.length + " 本";
    ui.list.replaceChildren(...results.map(article => {
      const card = ui.template.content.firstElementChild.cloneNode(true);
      const set = (part, value) => { card.querySelector(`[data-card="${part}"]`).textContent = value; };
      set("english", article.titleEn);
      set("chinese", article.titleZh);
      set("summary", article.summary);
      set("level", article.level);
      set("meta", `${article.topic} · 约 ${article.minutes} 分钟`);
      set("attribution", publicAttribution(article.source.attribution));
      set("rights", article.source.rights);
      set("sourceNote", article.source.note);
      card.querySelector('[data-card="sourceNote"]').hidden = !article.source.note;
      const references = card.querySelector('[data-card="references"]');
      references.hidden = !article.source.references.length;
      for (const reference of article.source.references) {
        const item = root.ownerDocument.createElement("li");
        const link = root.ownerDocument.createElement("a");
        link.textContent = reference.title;
        link.href = reference.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
        references.append(item);
      }
      const read = card.querySelector('[data-card="read"]');
      const practice = card.querySelector('[data-card="practice"]');
      read.hidden = !article.content;
      const sentences = exercisesByArticle.get(article.id);
      practice.hidden = !sentences;
      const cover = card.querySelector('[data-card="cover"]');
      cover.append(jacket(article));
      if (article.id === restoreCover) cover.classList.add("edReturned");
      cover.setAttribute("aria-label", "查看详情：" + article.titleEn);
      cover.onclick = () => showDetail(card, article, sentences);
      read.addEventListener("click", () => act(read, article, openArticle));
      practice.addEventListener("click", () => act(practice, article, (selected, signal) => openPractice(selected, signal, sentences)));
      return card;
    }));
    ui.empty.hidden = Boolean(results.length);
    ui.empty.textContent = articles.length ? "没有符合条件的文章。" : "首批精选文章正在准备中。";
  }

  async function load(signal, refreshRemote = false, position) {
    if (signal.aborted || loading === signal) return;
    loading = signal;
    ui.status.textContent = refreshRemote ? "正在重新加载精选目录…" : "正在加载精选文章…";
    ui.retry.disabled = true;
    if (!refreshRemote) {
      ui.retry.hidden = true;
      ui.filters.hidden = true;
      ui.empty.hidden = true;
      ui.list.replaceChildren();
    }
    try {
      const content = await loadPublicLearningContent({ signal, refreshRemote });
      if (signal.aborted) return;
      const { articles: catalog, sentences, exerciseLoadFailed, publicFallback } = content;
      rememberArticles(catalog, content.learningAssets);
      exercisesByArticle = new Map();
      for (const sentence of sentences) {
        if (!sentence.articleId) continue;
        if (!exercisesByArticle.has(sentence.articleId)) exercisesByArticle.set(sentence.articleId, []);
        exercisesByArticle.get(sentence.articleId).push(sentence);
      }
      // Editorial display order only. Leave the recommendation catalog untouched.
      const front = ["lf-b002-last-train-home", "lf-b002-coffee-with-a-stranger", "lf-r2-a1-quiet-morning",
        "lf-b003-weekend-without-plans", "lf-r2-b2-products-feel-simple"];
      const rank = article => front.indexOf(article.id) < 0 ? front.length : front.indexOf(article.id);
      articles = catalog.filter(article => article.content || exercisesByArticle.has(article.id))
        .sort((a, b) => rank(a) - rank(b));
      options(ui.topic, "全部主题", [...new Set(articles.map(article => article.topic))]);
      options(ui.level, "全部难度", FEATURED_LEVELS.filter(level => articles.some(article => article.level === level)));
      ui.filters.hidden = !articles.length;
      const status = [];
      if (publicFallback) {
        const source = publicFallback === "cache" ? "已缓存的" : "内置的";
        status.push(`暂时无法获取最新目录，正在显示${source}精选文章。`);
      }
      if (exerciseLoadFailed) status.push("句子练习暂时无法加载。");
      if (refreshRemote && !status.length) status.push("精选目录已重新加载。");
      ui.status.textContent = status.join(" ");
      ui.retry.hidden = !publicFallback && !exerciseLoadFailed;
      const restoring = position && position.owner === getOwner();
      render(restoring ? position.coverId : undefined);
      recommendationCatalog = content;
      const ready = recommendations.refresh(content, signal);
      if (position && position.owner === getOwner()) {
        // The catalog is cleared on remount. Its scroll range only exists after render.
        window.scrollTo({ top: position.top, behavior: "instant" });
        const restored = window.scrollY;
        if (ui.suggest.getAttribute("aria-expanded") !== "true") return;
        await ready;
        if (!signal.aborted && position.owner === getOwner() && window.scrollY === restored &&
            ui.suggest.getAttribute("aria-expanded") === "true") {
          window.scrollTo({ top: position.top, behavior: "instant" });
        }
      }
    } catch {
      if (signal.aborted) return;
      ui.status.textContent = "精选文章暂时无法加载。";
      ui.retry.hidden = false;
    } finally {
      if (loading === signal) {
        loading = undefined;
        if (!signal.aborted) ui.retry.disabled = false;
      }
    }
  }

  function mount() {
    if (lifecycle) return;
    lifecycle = new AbortController();
    const { signal } = lifecycle;
    const browser = root.ownerDocument.defaultView;
    let account = getAccount();
    let owner = getOwner();
    recommendations.mount(signal);
    // Keep the search field and results live. Only the count acknowledges
    // typing; don't animate dozens of covers on every keystroke.
    function filter() {
      const previous = ui.count.textContent;
      render();
      if (ui.count.textContent !== previous) settle(ui.count);
    }
    function settle(node) {
      if (!node.animate || !node.getAnimations || browser.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          node.getAnimations().length) return;
      node.animate([{opacity:.68},{opacity:1}], {duration:150,easing:"ease-out"});
    }
    ui.layout.addEventListener("click", () => {
      const compact = root.classList.toggle("edCompact");
      ui.layout.setAttribute("aria-label", compact ? "切换至书架" : "切换至紧凑列表");
      settle(ui.list);
    }, { signal });
    ui.suggest.addEventListener("click", () => {
      ui.suggest.setAttribute("aria-expanded", String(ui.suggest.getAttribute("aria-expanded") !== "true"));
    }, { signal });
    ui.recommendations.addEventListener("submit", () => ui.suggest.setAttribute("aria-expanded", "true"), { signal });
    ui.reset.addEventListener("click", () => {
      ui.query.value = ui.topic.value = ui.level.value = "";
      filter();
    }, { signal });
    ui.query.addEventListener("input", filter, { signal });
    ui.topic.addEventListener("change", filter, { signal });
    ui.level.addEventListener("change", filter, { signal });
    ui.retry.addEventListener("click", () => load(signal, true), { signal });
    browser.addEventListener("lingoflow:auth-state", event => {
      const next = getAccount(event.detail);
      if (account !== next) pending?.abort();
      account = next;
      const nextOwner = getOwner(event.detail);
      if (owner !== nextOwner) recommendations.clear();
      owner = nextOwner;
      if (recommendationCatalog) void recommendations.refresh(recommendationCatalog, signal);
    }, { signal });
    browser.addEventListener("lingoflow:article-sync-status", event => {
      if (recommendationCatalog && event.detail?.syncStatus !== "syncing") {
        void recommendations.refresh(recommendationCatalog, signal);
      }
    }, { signal });
    browser.addEventListener("pagehide", unmount, { signal });
    void load(signal, false, readerReturn);
    readerReturn = undefined;
  }

  function unmount() {
    ui.dialog.close();
    ui.detailBody.replaceChildren();
    lifecycle?.abort();
    lifecycle = undefined;
    pending?.abort();
    pending = undefined;
    recommendationCatalog = undefined;
    recommendations.clear();
    ui.actionStatus.textContent = "";
  }

  return { mount, unmount, rememberPosition };
}
