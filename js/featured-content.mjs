const catalogUrl = new URL("../data/featured/catalog.json", import.meta.url);
const articleId = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/;
export const FEATURED_LEVELS = Object.freeze(["A1", "A2", "B1", "B2", "C1", "C2"]);

function text(value, limit) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > limit) {
    throw new Error("Invalid featured article text");
  }
  return value.trim();
}

function parseReferences(value = []) {
  if (!Array.isArray(value) || value.length > 12) throw new Error("Invalid featured references");
  return value.map(reference => {
    const url = new URL(text(reference?.url, 512));
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Invalid featured reference URL");
    }
    return { title: text(reference.title, 180), url: url.href };
  });
}

function parseTags(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 24) throw new Error("Invalid featured tags");
  return [...new Set(value.map(tag => text(tag, 60)))].sort();
}

export function parseFeaturedCatalog(payload) {
  if (payload?.schemaVersion !== 1 || !Array.isArray(payload.articles)) {
    throw new Error("Invalid featured catalog");
  }
  const seen = new Set();
  return payload.articles.map(item => {
    if (!item || typeof item.id !== "string" || !articleId.test(item.id) || seen.has(item.id) ||
        !Number.isSafeInteger(item.contentVersion) || item.contentVersion < 1 ||
        !FEATURED_LEVELS.includes(item.level) ||
        !Number.isSafeInteger(item.minutes) || item.minutes < 1 || item.minutes > 120) {
      throw new Error("Invalid or duplicate featured article");
    }
    seen.add(item.id);
    return {
      id: item.id,
      contentVersion: item.contentVersion,
      titleEn: text(item.titleEn, 160),
      titleZh: text(item.titleZh, 160),
      summary: text(item.summary, 400),
      topic: text(item.topic, 60),
      level: item.level,
      minutes: item.minutes,
      tags: parseTags(item.tags),
      content: item.content === undefined ? undefined : text(item.content, 200_000),
      source: {
        attribution: text(item.source?.attribution, 240),
        rights: text(item.source?.rights, 240),
        note: item.source?.note === undefined || item.source.note === "" ? "" : text(item.source.note, 500),
        references: parseReferences(item.source?.references)
      }
    };
  });
}

export async function loadFeaturedCatalog({ signal } = {}) {
  const response = await fetch(catalogUrl, { signal });
  if (!response.ok) throw new Error("Featured catalog is unavailable");
  return parseFeaturedCatalog(await response.json());
}

export function filterFeaturedArticles(articles, { query, topic, level }) {
  const normalize = value => value.normalize("NFKC").trim().toLowerCase();
  const term = normalize(query);
  return articles.filter(article =>
    (!topic || article.topic === topic) &&
    (!level || article.level === level) &&
    (!term || normalize(article.titleEn).includes(term) || normalize(article.titleZh).includes(term))
  );
}
