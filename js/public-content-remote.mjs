import { MAX_PUBLIC_CONTENT_BYTES, readPublicRelease } from "./public-content-format.mjs";

const PUBLIC_READ_TIMEOUT_MS = 4000;

export function publicReleaseUrl(projectUrl) {
  const url = new URL(projectUrl);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (local && url.protocol === "http:")) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Expected an HTTPS project origin or a loopback development origin");
  }
  const endpoint = new URL("/rest/v1/lingoflow_public_content", url);
  endpoint.search = "id=eq.1&select=revision,payload";
  return endpoint;
}

function isJwt(key) {
  return /^[-\w]+\.[-\w]+\.[-\w]+$/.test(key);
}

export function hasPublicReadKey(key) {
  if (typeof key !== "string") return false;
  if (/^sb_publishable_[-\w]+$/.test(key)) return true;
  try {
    return isJwt(key) && JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "anon";
  } catch {
    return false;
  }
}

export function apiKeyHeaders(key) {
  return { apikey: key, ...(isJwt(key) ? { Authorization: `Bearer ${key}` } : {}) };
}

export async function readReleaseResponse(response) {
  if (!response.ok) throw new Error(`Public content HTTP ${response.status}`);
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing public content body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let json = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_PUBLIC_CONTENT_BYTES) throw new Error("Public content response exceeds the byte limit");
      json += decoder.decode(value, { stream: true });
    }
    return readPublicRelease(JSON.parse(json + decoder.decode()));
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function fetchPublicRelease(endpoint, key, { fetcher = fetch, timeoutMs = PUBLIC_READ_TIMEOUT_MS } = {}) {
  if (!hasPublicReadKey(key)) throw new Error("Public content reads require a public key");
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(endpoint, {
      headers: apiKeyHeaders(key), credentials: "omit", redirect: "error", cache: "no-store", signal: controller.signal
    });
    return await readReleaseResponse(response);
  } finally {
    clearTimeout(deadline);
  }
}
