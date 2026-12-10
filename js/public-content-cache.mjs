import { assertReleaseUpdate, readPublicRelease } from "./public-content-format.mjs";

// Public data only. Keeping one record per endpoint bounds storage and lets a
// readwrite transaction prevent a late tab from replacing a newer revision.
export function createPublicContentCache(endpoint, indexedDB) {
  async function transact(mode, use) {
    const db = await new Promise((resolve, reject) => {
      const request = (indexedDB ?? globalThis.indexedDB).open("LingoFlowPublicContentCache", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("releases");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        request.onsuccess = () => request.result.close();
        reject(new Error("Public content cache is blocked"));
      };
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("releases", mode);
        const store = tx.objectStore("releases");
        const request = store.get(endpoint.href);
        let result;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error ?? new Error("Public content cache transaction aborted"));
        request.onsuccess = () => {
          let previous = null;
          try {
            if (request.result) previous = readPublicRelease([request.result]);
          } catch {
            // A damaged cache entry is never served and can be replaced.
          }
          try {
            result = use(store, previous);
          } catch (error) {
            reject(error);
            tx.abort();
          }
        };
      });
    } finally {
      db.close();
    }
  }

  return {
    read: () => transact("readonly", (_store, previous) => previous),
    remember: release => transact("readwrite", (store, previous) => {
      if (previous && previous.revision >= release.revision) return previous;
      assertReleaseUpdate(previous, release);
      store.put(release, endpoint.href);
      return release;
    })
  };
}
