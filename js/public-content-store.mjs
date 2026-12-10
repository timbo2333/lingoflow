import { loadFeaturedCatalog } from "./featured-content.mjs";
import { loadPracticeCatalog, parsePracticeCatalog } from "./lingotype-content.mjs";
import { assertReleaseUpdate } from "./public-content-format.mjs";
import { createPublicContentCache } from "./public-content-cache.mjs";
import { fetchPublicRelease, hasPublicReadKey, publicReleaseUrl } from "./public-content-remote.mjs";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const RETRY_INTERVAL_MS = 30 * 1000;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const EMPTY_BASE = Object.freeze({ articles: [], sentences: [], exerciseLoadFailed: true });
const sortSentences = sentences => [...sentences].sort((a, b) => a.id.localeCompare(b.id));

function mergeContent(base, release) {
  if (!release) return base;
  const articles = new Map(base.articles.map(article => [article.id, article]));
  const exercises = new Map();
  for (const sentence of base.sentences) {
    if (!exercises.has(sentence.articleId)) exercises.set(sentence.articleId, []);
    exercises.get(sentence.articleId).push(sentence);
  }
  for (const { article, sentences } of release.payload.articles) {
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
  }
  return { ...base, articles: [...articles.values()], sentences: parsePracticeCatalog([...exercises.values()].flat()) };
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
      nextCheck = now() + (remote ? REFRESH_INTERVAL_MS : RETRY_INTERVAL_MS);
    } catch {
      nextCheck = now() + RETRY_INTERVAL_MS;
    }
  }

  return {
    async load({ signal } = {}) {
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
      if (loadRemote && (refresh || now() >= nextCheck)) {
        refresh ??= checkRemote(base ?? EMPTY_BASE).finally(() => { refresh = undefined; });
        await refresh;
      }
      if (signal?.aborted) throw signal.reason;
      if (!base && !lastRelease?.payload.articles.length) throw bundledError;
      try {
        return mergeContent(base ?? EMPTY_BASE, lastRelease);
      } catch (error) {
        if (base) return base;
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
