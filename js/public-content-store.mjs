import { loadFeaturedCatalog } from "./featured-content.mjs";
import { loadPracticeCatalog, parsePracticeCatalog } from "./lingotype-content.mjs?v=public-retry-v1";
import { assertReleaseUpdate, parsePublicSnapshot } from "./public-content-format.mjs";
import { createPublicContentCache } from "./public-content-cache.mjs";
import { fetchPublicRelease, hasPublicReadKey, publicReleaseUrl } from "./public-content-remote.mjs?v=1";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const RETRY_INTERVAL_MS = 30 * 1000;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const EMPTY_BASE = Object.freeze({ articles: [], sentences: [], exerciseLoadFailed: true });
const sortSentences = sentences => [...sentences].sort((a, b) => a.id.localeCompare(b.id));

function mergeContent(base, release) {
  if (!release) return base;
  const articles = new Map(base.articles.map(article => [article.id, article]));
  const exercises = new Map();
  const learningAssets = [];
  for (const sentence of base.sentences) {
    if (!exercises.has(sentence.articleId)) exercises.set(sentence.articleId, []);
    exercises.get(sentence.articleId).push(sentence);
  }
  for (const { article, sentences, assets } of release.payload.articles) {
    const bundled = articles.get(article.id);
    if (bundled?.contentVersion > article.contentVersion) continue;
    if (bundled?.contentVersion === article.contentVersion) {
      const sameSentences = base.exerciseLoadFailed ||
        same(sortSentences(exercises.get(article.id) ?? []), sortSentences(sentences));
      if (!same(bundled, article) || !sameSentences) {
        throw new Error("Public content conflicts with the bundled version");
      }
    }
    articles.set(article.id, article);
    exercises.set(article.id, sentences);
    learningAssets.push(assets);
  }
  return { ...base, articles: [...articles.values()], sentences: parsePracticeCatalog([...exercises.values()].flat()), learningAssets };
}

async function loadBase({ signal }) {
  const [articles, sentences] = await Promise.allSettled([
    loadFeaturedCatalog({ signal }), loadPracticeCatalog({ signal })
  ]);
  if (articles.status === "rejected") throw articles.reason;
  return {
    articles: articles.value, sentences: sentences.value ?? [], exerciseLoadFailed: sentences.status === "rejected"
  };
}

export function createPublicContentStore({ loadBundled = loadBase, loadRemote, cache, now = Date.now } = {}) {
  let lastRelease;
  let lastBundled;
  let refresh;
  let nextCheck = 0;
  let remoteUnavailable = false;

  async function checkRemote(base) {
    const cached = await cache?.read().catch(() => null);
    if (cached && (!lastRelease || cached.revision > lastRelease.revision)) {
      try {
        mergeContent(base, cached);
        lastRelease = cached;
      } catch {
        // The cache may have been written by an older bundled version.
      }
    }
    try {
      const remote = await loadRemote();
      if (remote) {
        assertReleaseUpdate(lastRelease, remote);
        mergeContent(base, remote);
        const saved = await cache?.remember(remote).catch(() => remote);
        lastRelease = saved ?? remote;
      }
      remoteUnavailable = !remote;
    } catch {
      remoteUnavailable = true;
    }
    nextCheck = now() + (remoteUnavailable ? RETRY_INTERVAL_MS : REFRESH_INTERVAL_MS);
  }

  return {
    async load({ signal, refreshRemote = false } = {}) {
      let bundledError;
      let base;
      try {
        base = await loadBundled({ signal });
        if (signal?.aborted) throw signal.reason;
        lastBundled = base;
      } catch (error) {
        if (signal?.aborted) throw signal.reason;
        bundledError = error;
        base = lastBundled;
      }
      if (loadRemote && (refresh || refreshRemote || now() >= nextCheck)) {
        refresh ??= checkRemote(base ?? EMPTY_BASE).finally(() => { refresh = undefined; });
        await refresh;
      }
      if (signal?.aborted) throw signal.reason;
      if (!base && !lastRelease?.payload.articles.length) throw bundledError;
      try {
        const content = mergeContent(base ?? EMPTY_BASE, lastRelease);
        return remoteUnavailable ? { ...content, publicFallback: lastRelease ? "cache" : "bundled" } : content;
      } catch (error) {
        if (base) return { ...base, publicFallback: "bundled" };
        throw error;
      }
    }
  };
}

function configuredStore(config) {
  if (config?.publicContentEnabled === true && hasPublicReadKey(config.publishableKey)) {
    try {
      const endpoint = publicReleaseUrl(config.projectUrl);
      return createPublicContentStore({
        loadRemote: () => fetchPublicRelease(endpoint, config.publishableKey),
        cache: createPublicContentCache(endpoint)
      });
    } catch {
      // An invalid optional endpoint leaves the bundled library available.
    }
  }
  return createPublicContentStore();
}

const store = configuredStore(globalThis.LingoFlowSupabaseConfig);
export const loadPublicLearningContent = options => store.load(options);

export async function loadPublicReviewContent({ signal } = {}) {
  const content = await loadPublicLearningContent({ signal });
  if (content.learningAssets?.length === content.articles.length) return content;
  const learningAssets = [...(content.learningAssets ?? [])];
  try {
    const response = await fetch(new URL("../data/featured/batch-001/learning-assets.json", import.meta.url), { signal });
    if (!response.ok) return { ...content, learningAssets };
    const file = await response.json();
    const missing = content.articles.flatMap(article => {
      if (learningAssets.some(assets => assets.articleId === article.id)) return [];
      const assets = file.articles.find(item => item.articleId === article.id && item.contentVersion === article.contentVersion);
      return assets ? [{ article, assets, sentences: content.sentences.filter(sentence => sentence.articleId === article.id) }] : [];
    });
    learningAssets.push(...parsePublicSnapshot({ schemaVersion: file.schemaVersion, articles: missing }).articles.map(bundle => bundle.assets));
  } catch (error) {
    if (signal?.aborted) throw error;
    // The personal questions remain useful when the optional public assets are unavailable.
  }
  return { ...content, learningAssets };
}
