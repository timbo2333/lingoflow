const http = require("node:http");
const { createReadStream } = require("node:fs");
const { readFile, stat } = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".txt": "text/plain; charset=utf-8", ".csv": "text/csv; charset=utf-8"
};
const paragraphs = text => text.trim().split(/\r?\n\s*\r?\n/);

async function loadBatch(directory) {
  const read = name => readFile(path.join(directory, name), "utf8");
  const [featured, practice, catalogText, sentencesText, assetsText, rights, quality, builtinText] = await Promise.all([
    import("../js/featured-content.mjs"), import("../js/lingotype-content.mjs"),
    read("catalog.json"), read("sentences.json"), read("learning-assets.json"),
    read("sources-and-rights.txt"), read("quality-review.txt"),
    readFile(path.join(root, "data/lingotype/sentences.json"), "utf8")
  ]);
  const articles = featured.parseFeaturedCatalog(JSON.parse(catalogText));
  const pack = JSON.parse(sentencesText);
  const sentences = practice.parsePracticeCatalog(pack);
  const assets = JSON.parse(assetsText);
  const existing = JSON.parse(builtinText);
  const previewIds = new Set(articles.map(article => article.id));
  const retained = (Array.isArray(existing) ? existing : existing.sentences)
    .filter(sentence => !previewIds.has(sentence.articleId));
  const merged = { schemaVersion: 1, sentences: [...retained, ...pack.sentences] };
  practice.parsePracticeCatalog(merged);

  if (!articles.length || !rights.trim() || !quality.trim() || assets.schemaVersion !== 1 ||
      !Array.isArray(assets.articles) || assets.articles.length !== articles.length ||
      articles.some(article => !article.content)) {
    throw new Error("The review batch is missing article content, learning assets or review records.");
  }

  const byId = new Map(articles.map(article => [article.id, article]));
  const assetsById = new Map(assets.articles.map(record => [record.articleId, record]));
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  for (const sentence of sentences) {
    const article = byId.get(sentence.articleId);
    if (!article?.content.includes(sentence.english)) throw new Error(`Missing source text for ${sentence.id}.`);
    if (!sentence.sourceRef) continue;
    const paragraph = paragraphs(article.content)[sentence.sourceRef.paragraphIndex];
    const at = sentence.sourceRef.sentenceIndex;
    const original = paragraph && Number.isSafeInteger(at)
      ? Array.from(segmenter.segment(paragraph), part => part.segment.trim())[at]
      : null;
    if (!article || !paragraph?.includes(sentence.english) ||
        (Number.isSafeInteger(at) && original !== sentence.english && original?.replace(/[”"]$/, "") !== sentence.english)) {
      throw new Error(`Source text does not match sentence ${sentence.id}.`);
    }
  }
  for (const article of articles) {
    const asset = assetsById.get(article.id);
    const translationCount = paragraphs(article.content).length;
    if (!asset || asset.contentVersion !== article.contentVersion || !Array.isArray(asset.paragraphTranslations) ||
        asset.paragraphTranslations.length !== translationCount ||
        !asset.paragraphTranslations.every((part, index) =>
          part.paragraphIndex === index && typeof part.chinese === "string" && part.chinese.trim()) ||
        !sentences.some(sentence => sentence.articleId === article.id)) {
      throw new Error(`Incomplete linked material for article ${article.id}.`);
    }
  }
  return {
    articles: articles.length,
    sentences: sentences.length,
    responses: new Map([
      ["/data/featured/catalog.json", catalogText],
      ["/data/lingotype/sentences.json", JSON.stringify(merged)],
      ["/__content-review/learning-assets.json", assetsText],
      ["/__content-review/sources-and-rights.txt", rights],
      ["/__content-review/quality-review.txt", quality],
      ["/js/supabase-config.js", 'window.LingoFlowSupabaseConfig = Object.freeze({ projectUrl: "https://content-review.invalid", publishableKey: "sb_publishable_content_review" });']
    ])
  };
}

async function serve({ responses }, port) {
  const localHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const server = http.createServer(async (request, response) => {
    if (!localHosts.has(request.headers.host)) return response.writeHead(403).end();
    if (!["GET", "HEAD"].includes(request.method)) return response.writeHead(405).end();
    try {
      const url = new URL(request.url, "http://127.0.0.1");
      const pathname = decodeURIComponent(url.pathname);
      const contentType = pathname === "/rest/v1/lingoflow_public_content"
        ? mimeTypes[".json"] : mimeTypes[path.extname(pathname)] ?? "application/octet-stream";
      const override = responses.get(pathname);
      if (override !== undefined) {
        response.writeHead(200, { "Content-Type": contentType, "Cache-Control": "no-store" });
        return response.end(request.method === "GET" ? override : undefined);
      }
      const name = pathname === "/" ? "/index.html" : pathname;
      if (!/^\/(?:index\.html$|favicon\.svg$|(?:css|js|data)\/)/.test(name) ||
          name.includes("\\") || name.split("/").includes("..")) {
        return response.writeHead(404).end();
      }
      const file = path.join(root, name);
      const entry = await stat(file);
      if (!entry.isFile()) return response.writeHead(404).end();
      if (name === "/index.html") {
        response.setHeader("Content-Security-Policy", "connect-src 'self'; script-src 'self' 'unsafe-inline'");
      }
      response.writeHead(200, { "Content-Type": mimeTypes[path.extname(file)] ?? contentType,
        "Content-Length": entry.size, "Cache-Control": "no-store" });
      if (request.method === "HEAD") return response.end();
      createReadStream(file).on("error", () => response.destroy()).pipe(response);
    } catch {
      if (!response.headersSent) response.writeHead(404).end();
      else response.destroy();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  console.log(`Local candidate preview: http://127.0.0.1:${port}/`);
}

(async () => {
  const [directory, option, portValue, revisionRoot] = process.argv.slice(2);
  const validateOnly = option === "--check";
  const mockPublicContent = option === "--public-content";
  const port = Number(option === "--port" || mockPublicContent ? portValue ?? 4182 : 4182);
  if (!directory || (option && !["--check", "--port", "--public-content"].includes(option)) ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Usage: node scripts/preview-content-batch.cjs <batch-directory> [--check | --port <port> | --public-content [<port> [<revision-root>]]]");
  }
  if (mockPublicContent) {
    const { readContentPackage } = await import("./publish-public-content.mjs");
    const { snapshot } = await readContentPackage(directory);
    const payload = revisionRoot
      ? await (await import("./context-preview.mjs")).previewSnapshot(revisionRoot, snapshot)
      : snapshot;
    // Keep personal services on an unreachable HTTPS origin. Only the local
    // public release fixture is served over loopback HTTP.
    const remote = await readFile(path.join(root, "js/public-content-remote.mjs"), "utf8");
    const localRemote = `export * from "./preview-remote.mjs";
      import { publicReleaseUrl as endpoint } from "./preview-remote.mjs";
      export const publicReleaseUrl = () => endpoint(location.origin);`;
    return serve({ responses: new Map([
      ["/js/preview-remote.mjs", remote],
      ["/js/public-content-remote.mjs", localRemote],
      ["/rest/v1/lingoflow_public_content", JSON.stringify([{ revision: 1, payload }])],
      ["/js/supabase-config.js", 'window.LingoFlowSupabaseConfig = Object.freeze({ projectUrl: "https://content-review.invalid", publishableKey: "sb_publishable_content_review", publicContentEnabled: true });']
    ]) }, port);
  }
  const batch = await loadBatch(directory);
  console.log(`Verified ${batch.articles} candidate articles and ${batch.sentences} linked sentences.`);
  if (!validateOnly) await serve(batch, port);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
