import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parsePracticeCatalog } from "../js/lingotype-content.mjs";
import { assertBundleUpdate, parsePublicSnapshot } from "../js/public-content-format.mjs";
import {
  apiKeyHeaders, fetchPublicRelease, hasPublicReadKey, publicReleaseUrl, readReleaseResponse
} from "../js/public-content-remote.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const readJson = async file => JSON.parse(await readFile(file, "utf8"));
const MAX_PUBLISH_BYTES = 2 * 1024 * 1024;
const packaged = {
  catalog: "data/featured/catalog.json",
  sentences: "data/lingotype/sentences.json",
  assets: "data/featured/batch-001/learning-assets.json",
  notes: "docs/content-lab/batch-001"
};

function buildSnapshot(catalog, practice, assets) {
  if (catalog?.schemaVersion !== 1 || !Array.isArray(catalog.articles) || !catalog.articles.length ||
      assets?.schemaVersion !== 1 || !Array.isArray(assets.articles) ||
      !["candidate", "approved"].includes(assets.status) || typeof assets.batchId !== "string" ||
      !assets.batchId.trim() || assets.batchId.length > 120) {
    throw new Error("Invalid Content Lab package");
  }
  const ids = new Set(catalog.articles.map(article => article?.id));
  if (assets.articles.length !== ids.size || new Set(assets.articles.map(asset => asset?.articleId)).size !== ids.size ||
      assets.articles.some(asset => !asset || !ids.has(asset.articleId)) || practice.some(sentence => !ids.has(sentence.articleId))) {
    throw new Error("Package contains duplicate or unlinked material");
  }
  return parsePublicSnapshot({
    schemaVersion: 1,
    articles: catalog.articles.map(article => {
      const related = assets.articles.find(asset => asset.articleId === article.id);
      return {
        article: {
          ...article,
          source: {
            ...article.source,
            note: article.source?.note ?? related.sourceNote,
            references: article.source?.references ?? related.references
          }
        },
        sentences: practice.filter(sentence => sentence.articleId === article.id),
        assets: related
      };
    })
  });
}

export async function readContentPackage(directory) {
  const paths = directory ? {
    catalog: path.join(directory, "catalog.json"),
    sentences: path.join(directory, "sentences.json"),
    assets: path.join(directory, "learning-assets.json"),
    notes: directory
  } : Object.fromEntries(Object.entries(packaged).map(([key, file]) => [key, path.join(root, file)]));
  const [catalog, sentenceFile, assets, rights, review] = await Promise.all([
    readJson(paths.catalog), readJson(paths.sentences), readJson(paths.assets),
    readFile(path.join(paths.notes, "sources-and-rights.txt"), "utf8"),
    readFile(path.join(paths.notes, "quality-review.txt"), "utf8")
  ]);
  if (!rights.trim() || !review.trim()) throw new Error("Missing rights or review notes");
  const sentences = parsePracticeCatalog(sentenceFile);
  const builtin = directory ? [] : sentences.filter(sentence => !sentence.articleId);
  return {
    batchId: assets.batchId, status: assets.status, builtin,
    reviewDigest: createHash("sha256").update(JSON.stringify([rights, review])).digest("hex"),
    snapshot: buildSnapshot(catalog, directory ? sentences : sentences.filter(sentence => sentence.articleId), assets)
  };
}

function effectiveBundles(bundled, remote) {
  const byId = new Map(bundled.snapshot.articles.map(bundle => [bundle.article.id, bundle]));
  for (const bundle of remote?.payload.articles ?? []) {
    const old = byId.get(bundle.article.id);
    if (old?.article.contentVersion > bundle.article.contentVersion) continue;
    if (old) assertBundleUpdate(old, bundle);
    byId.set(bundle.article.id, bundle);
  }
  return byId;
}

export function planPublicContent({ incoming, bundled, remote = null, target = "bundled-only" }) {
  const baseline = effectiveBundles(bundled, remote);
  const next = new Map(remote?.payload.articles.map(bundle => [bundle.article.id, bundle]));
  const changes = incoming.snapshot.articles.map(bundle => {
    const { id, contentVersion } = bundle.article;
    const old = baseline.get(id);
    const from = old?.article.contentVersion ?? null;
    try {
      if (old) assertBundleUpdate(old, bundle);
      const action = !old ? "add" : from === contentVersion ? "unchanged" : "update";
      // A first release may explicitly include unchanged bundled articles.
      if (action !== "unchanged" || !remote) next.set(id, bundle);
      return { id, action, from, to: contentVersion, sentences: bundle.sentences.length };
    } catch (error) {
      return { id, action: "blocked", from, to: contentVersion, reason: error.message };
    }
  });

  const payload = parsePublicSnapshot({ schemaVersion: 1, articles: [...next.values()] });
  const effective = effectiveBundles(bundled, { payload });
  // Also reserve every built-in practice ID, including when its article is absent.
  parsePracticeCatalog([...bundled.builtin, ...[...effective.values()].flatMap(bundle => bundle.sentences)]);
  if (Buffer.byteLength(JSON.stringify(payload)) > MAX_PUBLISH_BYTES) {
    throw new Error("Public snapshot exceeds the 2 MiB publishing limit");
  }
  const blocked = changes.some(change => change.action === "blocked");
  const changed = changes.some(change => ["add", "update"].includes(change.action));
  const revision = remote?.revision ?? 0;
  if (changed && !Number.isSafeInteger(revision + 1)) throw new Error("Public release revision exhausted");
  const report = {
    batch: incoming.batchId, status: incoming.status, target, revision,
    nextRevision: changed && !blocked ? revision + 1 : null, changes, removed: 0,
    snapshotArticles: payload.articles.length,
    snapshotExercises: payload.articles.reduce((count, bundle) => count + bundle.sentences.length, 0)
  };
  const digest = !blocked && changed && createHash("sha256").update(JSON.stringify({
    target, revision, prior: remote?.payload ?? null,
    batch: incoming.batchId, status: incoming.status, reviewDigest: incoming.reviewDigest, payload
  })).digest("hex");
  return { ...report, payload, digest: digest || null };
}

export async function applyPublicContent({ endpoint, key, current, plan, approvedDigest, fetcher = fetch }) {
  if (plan.status !== "approved" || !plan.digest || plan.digest !== approvedDigest ||
      plan.target !== endpoint.origin || plan.revision !== (current?.revision ?? 0) || !plan.nextRevision) {
    throw new Error("Apply requires the current target, an approved package and a matching dry-run digest");
  }
  if (!/^sb_secret_[-\w]+$/.test(key ?? "")) throw new Error("Missing Supabase secret publisher key");
  const url = new URL(endpoint);
  if (current) url.searchParams.set("revision", `eq.${plan.revision}`);
  else url.searchParams.delete("id");
  let result;
  try {
    const response = await fetcher(url, {
      method: current ? "PATCH" : "POST",
      headers: { ...apiKeyHeaders(key), "Content-Type": "application/json", Prefer: "return=representation" },
      credentials: "omit", redirect: "error", signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ ...(current ? {} : { id: 1 }), revision: plan.nextRevision, payload: plan.payload })
    });
    if (response.status === 409) throw new Error("Concurrent publication");
    result = await readReleaseResponse(response);
  } catch {
    throw new Error("Publication could not be confirmed. Run a fresh read-only dry-run before taking any action.");
  }
  if (!result || result.revision !== plan.nextRevision ||
      JSON.stringify(result.payload) !== JSON.stringify(plan.payload)) {
    throw new Error("Publication could not be confirmed. Run a fresh read-only dry-run before taking any action.");
  }
  return result.revision;
}

async function main([directory, mode = "--dry-run", digest, ...extra]) {
  if (!directory || !["--dry-run", "--remote", "--apply"].includes(mode) || extra.length ||
      (mode === "--apply" ? !/^[a-f0-9]{64}$/.test(digest ?? "") : digest !== undefined)) {
    throw new Error("Usage: node scripts/publish-public-content.mjs <batch-directory|--bundled> [--dry-run | --remote | --apply <digest>]");
  }
  const [incoming, bundled] = await Promise.all([
    readContentPackage(directory === "--bundled" ? undefined : directory), readContentPackage()
  ]);
  const endpoint = mode === "--dry-run" ? null : publicReleaseUrl(process.env.LINGOFLOW_CONTENT_URL);
  const readKey = process.env.LINGOFLOW_CONTENT_READ_KEY;
  if (endpoint && !hasPublicReadKey(readKey)) throw new Error("Missing public read key");
  const current = endpoint ? await fetchPublicRelease(endpoint, readKey) : null;
  const plan = planPublicContent({ incoming, bundled, remote: current, target: endpoint?.origin });
  const { payload, ...report } = plan;
  console.log(JSON.stringify(report, null, 2));
  if (plan.changes.some(change => change.action === "blocked")) {
    throw new Error("Package conflicts with an existing publication. Review the reported IDs and versions.");
  }
  if (mode !== "--apply") return;
  const key = process.env.LINGOFLOW_CONTENT_PUBLISH_KEY;
  const revision = await applyPublicContent({ endpoint, key, current, plan, approvedDigest: digest });
  console.log(`Published revision ${revision}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
