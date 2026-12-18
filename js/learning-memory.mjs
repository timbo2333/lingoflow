const RESULTS = ["in-progress", "matched", "revealed", "skipped", "ended", "interrupted"];
const SOURCES = ["builtin", "article", "sentences", "lookup", "retry"];
const REVIEW_SOURCES = ["favorite", "query", "public", "personal"];
const ACTIVITIES = ["word", "phrase", "cloze"];
const validText = (text, maximum) => typeof text === "string" && text.trim() && text.length <= maximum;
const ownerId = /^(guest|account:[a-zA-Z0-9-]{1,120})$/;
const attemptId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const latestFirst = (a, b) => (b.at ?? "").localeCompare(a.at ?? "") || (b.id ?? "").localeCompare(a.id ?? "");
const sentenceKey = ({ id, contentVersion }) => JSON.stringify([id, contentVersion]);
const attemptKey = ({ sentenceId, contentVersion }) => sentenceKey({ id: sentenceId, contentVersion });

function attempt(value) {
  const { owner, id, sentenceId, contentVersion, english, source, articleId, articleTitle = null, firstCheck,
    result, answered, hintCount, heardOriginal, differences, at, activity, materialSource, usedContext } = value ?? {};
  const validActivity = activity === undefined ? materialSource === undefined && usedContext === undefined
    : source === "sentences" && ACTIVITIES.includes(activity) && REVIEW_SOURCES.includes(materialSource) && typeof usedContext === "boolean";
  if (typeof owner !== "string" || !ownerId.test(owner) || typeof id !== "string" || !attemptId.test(id) || !validText(sentenceId, 128) ||
      !Number.isSafeInteger(contentVersion) || contentVersion < 1 || !validText(english, 480) ||
      !SOURCES.includes(source) || !validActivity || !(articleId === null || validText(articleId, 128)) ||
      !(articleTitle === null || validText(articleTitle, 240)) ||
      ![null, "matched", "different"].includes(firstCheck) || !RESULTS.includes(result) ||
      typeof answered !== "boolean" || !Number.isSafeInteger(hintCount) || hintCount < 0 ||
      typeof heardOriginal !== "boolean" || !Array.isArray(differences) || differences.length > 40 ||
      typeof at !== "string" || !Number.isFinite(Date.parse(at)) || new Date(at).toISOString() !== at) {
    throw new Error("Invalid learning attempt");
  }
  return { owner, id, sentenceId, contentVersion, english, source, articleId, articleTitle, firstCheck, result,
    answered, hintCount, heardOriginal, ...(activity ? { activity, materialSource, usedContext } : {}), differences: differences.map(change => {
      const { type, expected, entered } = change ?? {};
      if (!["deletion", "insertion", "substitution"].includes(type) ||
          typeof expected !== "string" || expected.length > 100 || typeof entered !== "string" || entered.length > 100) {
        throw new Error("Invalid recall difference");
      }
      return { type, expected, entered };
    }), at };
}

function openMemory(create = true) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("LingoFlowLearningMemory", 1);
    let absent = false;
    request.onupgradeneeded = event => {
      if (!create && event.oldVersion === 0) {
        absent = true;
        request.transaction.abort();
        return;
      }
      request.result.createObjectStore("attempts", { keyPath: ["owner", "id"] }).createIndex("owner", "owner");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => absent ? resolve(null) : reject(request.error);
    request.onblocked = () => {
      request.onsuccess = () => request.result.close();
      reject(new Error("Learning archive unavailable"));
    };
  });
}

async function transact(mode, work, create) {
  const db = await openMemory(create);
  if (!db) return [];
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("attempts", mode);
      let readResult;
      tx.oncomplete = () => resolve(readResult?.result);
      tx.onabort = () => reject(tx.error ?? new Error("Learning archive interrupted"));
      try {
        readResult = work(tx.objectStore("attempts"));
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally { db.close(); }
}

let pendingWrite = Promise.resolve();
export async function recordAttempt(value) {
  const record = attempt(value);
  const write = pendingWrite.catch(() => {}).then(() => transact("readwrite", store => store.put(record)));
  pendingWrite = write;
  return write;
}

export async function listAttempts(owner, { create = true } = {}) {
  if (!ownerId.test(owner)) throw new Error("Learning archive owner unavailable");
  await pendingWrite.catch(() => {});
  const records = await transact("readonly", store => store.index("owner").getAll(owner), create);
  return records.map(attempt).sort(latestFirst);
}

export async function exportAttempts(owner) {
  return { format: "LingoFlow Learning Practice", version: 1, owner, attempts: await listAttempts(owner) };
}

export async function importAttempts(owner, backup) {
  if (!ownerId.test(owner) || backup?.format !== "LingoFlow Learning Practice" || backup.version !== 1 ||
      backup.owner !== owner || !Array.isArray(backup.attempts) || backup.attempts.length > 20_000) {
    throw new Error("Backup does not belong to the current learning archive");
  }
  const records = backup.attempts.map(attempt);
  if (records.some(record => record.owner !== owner) || new Set(records.map(record => record.id)).size !== records.length) {
    throw new Error("Invalid practice backup ownership or duplicates");
  }
  let restored = 0;
  await pendingWrite.catch(() => {});
  await transact("readwrite", store => {
    for (const record of records) {
      const existing = store.get([owner, record.id]);
      existing.onsuccess = () => {
        if (existing.result) return;
        store.add(record);
        restored++;
      };
    }
  });
  return restored;
}

export function scopedQueryEvents(events, scope) {
  return events.filter(event => event.learningOwner === scope.owner ||
    (scope.includeWorkspace && event.learningOwner === undefined));
}

export function learningQueries(events, baselines, scope, project) {
  const visible = scopedQueryEvents(events, scope);
  const mostRecent = new Map();
  for (const event of visible) {
    if (!mostRecent.has(event.word) || event.timestamp >= mostRecent.get(event.word).timestamp) {
      mostRecent.set(event.word, event);
    }
  }
  return Object.values(project(visible, scope.includeWorkspace ? baselines : [])).map(row => ({
    ...row, context: mostRecent.get(row.word)?.readerContext ?? null
  })).sort((a, b) => (b.lastSeen ?? "").localeCompare(a.lastSeen ?? "") || a.word.localeCompare(b.word));
}

export function difficultAttempts(attempts) {
  const latest = new Map();
  const isDifficult = record => record.result === "revealed" || record.firstCheck === "different" ||
    record.hintCount > 0 || record.heardOriginal;
  for (const record of [...attempts].sort(latestFirst)) {
    if (record.activity) continue;
    if ((isDifficult(record) || record.result === "matched") && !latest.has(attemptKey(record))) {
      latest.set(attemptKey(record), record);
    }
  }
  return [...latest.values()].filter(isDifficult);
}

const normalizeWord = word => word.normalize("NFKC").toLowerCase().replace(/’/g, "'");
const words = value => normalizeWord(value).match(/[a-z]+(?:['-][a-z]+)*/g) ?? [];

export function recommendPractice(mode, catalog, profile) {
  if (mode === "retry") {
    const difficulty = new Map(difficultAttempts(profile.attempts).map(item => [attemptKey(item), item]));
    return catalog.filter(sentence => difficulty.has(sentenceKey(sentence))).map(sentence => ({
      sentence, reason: "此前检查与原句有差异，或用过提示、听过或查看过原句"
    }));
  }

  const recent = profile.queries.slice(0, 12).map(row => ({
    label: row.displayWord || row.word,
    surface: words(row.displayWord || row.word),
    // The dictionary's existing resolved headword is our only morphology source.
    headword: row.dictionaryFound ? words(row.word) : []
  })).filter(row => row.surface.length === 1);
  return catalog.flatMap(sentence => {
    const original = new Set(words(sentence.english));
    const keywords = new Set(sentence.keywords.flatMap(words));
    const matches = recent.filter(row => {
      const [surface] = row.surface, [headword] = row.headword;
      return original.has(surface) || (headword && (original.has(headword) || keywords.has(headword)));
    }).map(row => row.label);
    return matches.length ? [{ sentence, reason: `匹配近期查过的 ${[...new Set(matches)].join("、")}` }] : [];
  });
}
