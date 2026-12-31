import { jacket } from "./edition-covers.mjs";
import { normalizeReadingPreferences, recommendReading, READING_LEVELS } from "./reading-recommendations.mjs";

export function createFeaturedRecommendations(panel, { getOwner, readScope, readProfile, openArticle }) {
  const ui = Object.fromEntries(Array.from(panel.querySelectorAll("[data-recommendation]"), element => [
    element.dataset.recommendation, element
  ]));
  const browser = panel.ownerDocument.defaultView;
  const create = tag => panel.ownerDocument.createElement(tag);
  const storageKey = owner => `LingoFlowReadingPreferences:v1:${owner}`;
  let generation = 0;
  let profile;
  let catalog;

  function readPreferences(owner) {
    try {
      return normalizeReadingPreferences(JSON.parse(browser.localStorage.getItem(storageKey(owner))));
    } catch {
      return normalizeReadingPreferences(null);
    }
  }

  function renderPreferences(preferences) {
    const topics = new Set(catalog.articles.map(article => article.topic));
    for (const topic of preferences.topics) topics.add(topic);
    ui.topics.replaceChildren(...Array.from(topics, topic => {
      const label = create("label");
      const input = create("input");
      input.type = "checkbox";
      input.name = "topic";
      input.value = topic;
      input.checked = preferences.topics.includes(topic);
      label.append(input, topic);
      return label;
    }));
    ui.level.replaceChildren(new browser.Option("不限", ""),
      ...READING_LEVELS.map(level => new browser.Option(level, level)));
    ui.level.value = preferences.level;
    ui.preferences.hidden = false;
  }

  function renderList(preferences) {
    const results = recommendReading({ catalog, profile, preferences });
    ui.empty.hidden = Boolean(results.length);
    ui.empty.textContent = profile.queries.length || profile.favorites.length || profile.attempts.length ||
      preferences.topics.length || preferences.level
      ? "当前目录还没有匹配你学习记录或偏好的文章。"
      : "查词、收藏表达或设置学习偏好后，可以在这里发现相关文章。";
    const owner = profile.owner;
    ui.list.replaceChildren(...results.map(({ article, read, evidence, topicMatch, levelMatch }) => {
      const card = ui.template.content.firstElementChild.cloneNode(true);
      card.prepend(jacket(article));
      const field = name => card.querySelector(`[data-recommendation-card="${name}"]`);
      field("english").textContent = article.titleEn;
      field("chinese").textContent = article.titleZh;
      field("meta").textContent = `${article.topic} · ${article.level} · 约 ${article.minutes} 分钟`;
      const reasons = [];
      const name = terms => terms.map(term => `“${term.length > 64 ? term.slice(0, 63) + "…" : term}”`).join("、");
      // Merge only identical matches in this article, after ranking.
      const both = evidence.query.filter(term => evidence.favorite.includes(term));
      const queried = evidence.query.filter(term => !both.includes(term));
      const saved = evidence.favorite.filter(term => !both.includes(term));
      if (both.length) reasons.push(`正文含有近期查过并收藏的表达或其词形 ${name(both)}。`);
      if (queried.length) reasons.push(`正文含有近期查过的词或词形 ${name(queried)}。`);
      if (saved.length) reasons.push(`正文含有收藏表达或其词形 ${name(saved)}。`);
      if (evidence.practice.length) reasons.push(`正文含有你用过提示或未能独立回忆的表达 ${name(evidence.practice)}。`);
      if (topicMatch && levelMatch) reasons.push("符合感兴趣的主题和偏好难度。");
      else if (topicMatch) reasons.push("符合感兴趣的主题。");
      else if (levelMatch) reasons.push("符合偏好难度。");
      for (const reason of reasons) {
        const row = create("li");
        row.textContent = reason;
        field("reasons").append(row);
      }
      const button = field("read");
      button.textContent = read ? "再次阅读" : "开始阅读";
      button.addEventListener("click", () => {
        if (profile?.owner === owner && getOwner() === owner) void openArticle(button, article);
      });
      return card;
    }));
  }

  function clear() {
    generation++;
    profile = undefined;
    catalog = undefined;
    panel.hidden = true;
    ui.preferences.hidden = true;
    ui.preferences.open = false;
    ui.topics.replaceChildren();
    ui.level.replaceChildren();
    ui.list.replaceChildren();
    ui.notice.textContent = "";
    ui.save.disabled = false;
  }

  async function refresh(nextCatalog, signal) {
    const request = ++generation;
    const updatePreferences = catalog !== nextCatalog || profile?.owner !== getOwner();
    if (catalog && catalog !== nextCatalog) ui.list.replaceChildren();
    let nextProfile;
    try { nextProfile = await readProfile(); } catch { /* The public list remains usable. */ }
    if (signal.aborted || request !== generation) return;
    if (!nextProfile || nextProfile.owner !== getOwner()) {
      clear();
      ui.empty.hidden = false;
      ui.empty.textContent = "暂时无法读取本机推荐，仍可浏览精选目录。";
      panel.hidden = false;
      return;
    }
    catalog = nextCatalog;
    profile = nextProfile;
    const preferences = readPreferences(profile.owner);
    if (updatePreferences) renderPreferences(preferences);
    renderList(preferences);
    ui.save.disabled = false;
    panel.hidden = false;
  }

  function mount(signal) {
    ui.form.addEventListener("submit", async event => {
      event.preventDefault();
      const owner = profile?.owner;
      if (!owner || owner !== getOwner()) return;
      const saving = generation;
      const current = () => !signal.aborted && generation === saving && getOwner() === owner;
      const data = new browser.FormData(ui.form);
      const preferences = normalizeReadingPreferences({ topics: data.getAll("topic"), level: data.get("level") });
      ui.save.disabled = true;
      ui.notice.textContent = "";
      try {
        const scope = await readScope();
        if (!current()) return;
        if (scope?.owner !== owner) {
          ui.notice.textContent = "当前学习档案暂不可用，偏好未保存。";
          return;
        }
        browser.localStorage.setItem(storageKey(owner), JSON.stringify(preferences));
        renderList(preferences);
        const details = ui.preferences;
        details.querySelector("summary").focus({ preventScroll: true });
        details.open = false;
        ui.notice.textContent = "学习偏好已保存。";
      } catch {
        if (current()) ui.notice.textContent = "暂时无法保存学习偏好。";
      } finally {
        if (current()) ui.save.disabled = false;
      }
    }, { signal });
  }

  return { clear, mount, refresh };
}
