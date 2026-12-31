/* =========================
   V0.5.1 内置增强词库
   ========================= */

const basicDictionary = {
  apple: {
    phonetic: "/ˈæpəl/",
    pos: "noun",
    meaning: "苹果"
  },
  friend: {
    phonetic: "/frend/",
    pos: "noun",
    meaning: "朋友"
  },
  friends: {
    phonetic: "/frendz/",
    pos: "noun",
    meaning: "朋友；friend 的复数"
  },
  like: {
    phonetic: "/laɪk/",
    pos: "verb / prep.",
    meaning: "喜欢；像；类似于"
  },
  talk: {
    phonetic: "/tɔːk/",
    pos: "verb",
    meaning: "说话；交谈"
  },
  talking: {
    phonetic: "/ˈtɔːkɪŋ/",
    pos: "verb",
    meaning: "交谈；talk 的现在分词"
  },
  ask: {
    phonetic: "/æsk/",
    pos: "verb",
    meaning: "询问；请求"
  },
  asked: {
    phonetic: "/æskt/",
    pos: "verb",
    meaning: "询问；请求；ask 的过去式"
  },
  help: {
    phonetic: "/help/",
    pos: "verb / noun",
    meaning: "帮助；协助"
  },
  helped: {
    phonetic: "/helpt/",
    pos: "verb",
    meaning: "帮助；help 的过去式"
  },
  idea: {
    phonetic: "/aɪˈdɪə/",
    pos: "noun",
    meaning: "想法；主意"
  },
  ideas: {
    phonetic: "/aɪˈdɪəz/",
    pos: "noun",
    meaning: "想法；主意；idea 的复数"
  },
  little: {
    phonetic: "/ˈlɪtəl/",
    pos: "adj. / adv.",
    meaning: "小的；少量的；一点"
  },
  problem: {
    phonetic: "/ˈprɒbləm/",
    pos: "noun",
    meaning: "问题；困难"
  },
  solve: {
    phonetic: "/sɒlv/",
    pos: "verb",
    meaning: "解决；解答"
  },
  someone: {
    phonetic: "/ˈsʌmwʌn/",
    pos: "pronoun",
    meaning: "某人；有人"
  },
  some: {
    phonetic: "/sʌm/",
    pos: "determiner / pronoun",
    meaning: "一些；某些"
  },
  give: {
    phonetic: "/ɡɪv/",
    pos: "verb",
    meaning: "给；给予"
  },
  gave: {
    phonetic: "/ɡeɪv/",
    pos: "verb",
    meaning: "给；give 的过去式"
  },
  still: {
    phonetic: "/stɪl/",
    pos: "adv.",
    meaning: "仍然；依然"
  },
  feel: {
    phonetic: "/fiːl/",
    pos: "verb",
    meaning: "感觉；觉得"
  },
  felt: {
    phonetic: "/felt/",
    pos: "verb",
    meaning: "感觉；feel 的过去式"
  },
  might: {
    phonetic: "/maɪt/",
    pos: "modal verb",
    meaning: "可能；也许"
  },
  but: {
    phonetic: "/bʌt/",
    pos: "conjunction",
    meaning: "但是；可是"
  },
  their: {
    phonetic: "/ðeə/",
    pos: "determiner",
    meaning: "他们的；她们的；它们的"
  },
  me: {
    phonetic: "/miː/",
    pos: "pronoun",
    meaning: "我；宾格"
  },
  my: {
    phonetic: "/maɪ/",
    pos: "determiner",
    meaning: "我的"
  },
  the: {
    phonetic: "/ðə/ /ðiː/",
    pos: "article",
    meaning: "这；那；这些；那些（定冠词）"
  },
  a: {
    phonetic: "/ə/ /eɪ/",
    pos: "article",
    meaning: "一个；一（不定冠词）"
  },
  an: {
    phonetic: "/ən/ /æn/",
    pos: "article",
    meaning: "一个；一（用于元音音素前）"
  },
  and: {
    phonetic: "/ænd/",
    pos: "conjunction",
    meaning: "和；而且"
  },
  to: {
    phonetic: "/tuː/ /tə/",
    pos: "prep. / infinitive marker",
    meaning: "到；向；用于不定式"
  },
  for: {
    phonetic: "/fɔːr/",
    pos: "preposition",
    meaning: "为了；对于；给"
  },
  of: {
    phonetic: "/əv/",
    pos: "preposition",
    meaning: "……的；属于"
  },
  in: {
    phonetic: "/ɪn/",
    pos: "preposition",
    meaning: "在……里面；在……中"
  },
  on: {
    phonetic: "/ɒn/",
    pos: "preposition",
    meaning: "在……上；关于"
  },
  is: {
    phonetic: "/ɪz/",
    pos: "verb",
    meaning: "是；be 的第三人称单数"
  },
  was: {
    phonetic: "/wɒz/",
    pos: "verb",
    meaning: "是；be 的过去式"
  },
  i: {
    phonetic: "/aɪ/",
    pos: "pronoun",
    meaning: "我"
  },
  when: {
    phonetic: "/wen/",
    pos: "adv. / conjunction",
    meaning: "什么时候；当……的时候"
  },
  very: {
    phonetic: "/ˈveri/",
    pos: "adverb",
    meaning: "非常；很"
  },
  can: {
    phonetic: "/kæn/",
    pos: "modal verb",
    meaning: "能够；可以"
  },
  bring: {
    phonetic: "/brɪŋ/",
    pos: "verb",
    meaning: "带来；拿来"
  },
  protecting: {
    phonetic: "/prəˈtektɪŋ/",
    pos: "verb",
    meaning: "保护；protect 的现在分词"
  }
};

const ieltsDictionary = {
  nervous: {
    phonetic: "/ˈnɜːvəs/",
    pos: "adjective",
    meaning: "紧张的；焦虑的；不安的",
    ielts: "口语中非常常用。常见搭配：feel nervous、get nervous、be nervous about。近义表达有 anxious、uneasy。"
  },
  advice: {
    phonetic: "/ədˈvaɪs/",
    pos: "noun",
    meaning: "建议；忠告",
    ielts: "注意 advice 是不可数名词。不能说 an advice。可以说 a piece of advice。常见搭配：give advice、ask for advice、seek advice。"
  },
  trouble: {
    phonetic: "/ˈtrʌbəl/",
    pos: "noun / verb",
    meaning: "麻烦；困难；问题；使烦恼",
    ielts: "常见表达：have trouble doing something，意思是“做某事有困难”。"
  },
  suggestion: {
    phonetic: "/səˈdʒestʃən/",
    pos: "noun",
    meaning: "建议；提议",
    ielts: "常见搭配：make a suggestion、offer a suggestion。写作中可以用于提出解决方案。"
  },
  suggestions: {
    phonetic: "/səˈdʒestʃənz/",
    pos: "noun",
    meaning: "建议；suggestion 的复数",
    ielts: "常见搭配：make suggestions、provide suggestions。"
  },
  important: {
    phonetic: "/ɪmˈpɔːtənt/",
    pos: "adjective",
    meaning: "重要的",
    ielts: "雅思写作中不要反复使用 important。可根据语境替换为 significant、crucial、essential、vital。"
  },
  significant: {
    phonetic: "/sɪɡˈnɪfɪkənt/",
    pos: "adjective",
    meaning: "重要的；显著的；意义重大的",
    ielts: "雅思写作常用。常见搭配：significant impact、significant increase、significant difference。"
  },
  environment: {
    phonetic: "/ɪnˈvaɪrənmənt/",
    pos: "noun",
    meaning: "环境；周围状况",
    ielts: "环境类是雅思写作高频话题。常见搭配：protect the environment、environmental problems、natural environment。"
  },
  benefit: {
    phonetic: "/ˈbenɪfɪt/",
    pos: "noun / verb",
    meaning: "好处；益处；使受益",
    ielts: "写作高频词。常见表达：bring benefits、benefit from、be beneficial to。"
  },
  benefits: {
    phonetic: "/ˈbenɪfɪts/",
    pos: "noun",
    meaning: "好处；益处；benefit 的复数",
    ielts: "写作高频表达：bring significant benefits、provide benefits、long-term benefits。"
  },
  solution: {
    phonetic: "/səˈluːʃən/",
    pos: "noun",
    meaning: "解决办法；答案",
    ielts: "问题解决类作文常用。常见搭配：find a solution、effective solution、long-term solution、solution to a problem。"
  }
};

/* =========================
   语音
   ========================= */

let voices = [];
let currentSpokenWord = "";
let speechTimer = null;
let speechRequestId = 0;
const SPEECH_RATE_VALUES = new Set(["0.7", "0.85", "1", "1.15"]);

function normalizeSpeechRate(value) {
  const normalized = String(value ?? "1");
  return SPEECH_RATE_VALUES.has(normalized) ? normalized : "1";
}

function getSavedSpeechVoice() {
  const saved = getReadingPreferences().speechVoice;
  if (!saved || typeof saved !== "object" || !saved.name || !saved.lang) return null;

  return {
    name: String(saved.name),
    lang: String(saved.lang),
    voiceURI: String(saved.voiceURI || "")
  };
}

function getSpeechRate() {
  return normalizeSpeechRate(getReadingPreferences().speechRate);
}

function getVoiceStableId(voice) {
  return encodeURIComponent(JSON.stringify([
    voice?.name || "",
    voice?.lang || "",
    voice?.voiceURI || ""
  ]));
}

function getVoicePreference(voice) {
  return voice ? {
    name: voice.name || "",
    lang: voice.lang || "",
    voiceURI: voice.voiceURI || ""
  } : null;
}

function englishVoice(voice) {
  return /^en(?:[-_]|$)/i.test(voice.lang);
}

function savedVoiceMatch(preference, list) {
  if (!preference) return null;
  const matches = list.filter(v => v.name === preference.name &&
    v.lang.toLowerCase() === preference.lang.toLowerCase());
  return matches.find(v => v.voiceURI === preference.voiceURI) || matches[0] || null;
}

// Voice quality isn't standardized. Treat engine labels as hints, not guarantees.
// Keep effects available for explicit selection, never for automatic fallback.
const speechEffects = /\b(?:albert|bad[\s_-]*news|bahh|bells|boing|bubbles|cellos|deranged|good[\s_-]*news|hysterical|jester|junior|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|robot|novelty|sound[\s_-]*effects?)\b/i;

function voiceRank(voice) {
  const identity = voice.name + " " + voice.voiceURI;
  if (speechEffects.test(identity)) return -1;
  const enhanced = /\b(natural|neural|enhanced|premium|wavenet)\b|自然语音|增强型|优质/i.test(identity);
  const familiar = /\b(Samantha|Daniel|Karen|Moira|Tessa|Ava|Allison|Serena|Rishi|Alex)\b|Google .*English/i.test(voice.name);
  return (enhanced ? 100 : 0) + (familiar ? 30 : 0) +
    (voice.localService ? 8 : 0) + (voice.default ? 4 : 0) +
    (/^en[-_]US$/i.test(voice.lang) ? 2 : /^en[-_]GB$/i.test(voice.lang) ? 1 : 0);
}

function rankedEnglishVoices(list) {
  return list.filter(englishVoice)
    .map(voice => ({ voice, rank: voiceRank(voice) }))
    .filter(entry => entry.rank >= 0)
    .sort((a, b) => b.rank - a.rank)
    .map(entry => entry.voice);
}

function resolvePreferredVoice(preference, availableVoices = voices) {
  const list = Array.from(availableVoices || []);
  return savedVoiceMatch(preference, list.filter(englishVoice)) || rankedEnglishVoices(list)[0] || null;
}

function populateVoiceSelect(select, savedVoice, recommended) {
  if (!select) return;
  const selected = savedVoiceMatch(savedVoice, voices.filter(englishVoice));
  const automatic = recommended[0];
  const fallback = voices.some(englishVoice) ? "请手动选择" : "系统默认";
  const name = automatic?.name || fallback;
  select.replaceChildren(new Option("自动选择（推荐） · " + name, ""));
  if (savedVoice && !selected) {
    const missing = new Option(savedVoice.name + " 暂不可用 · " + name, "missing");
    missing.disabled = true;
    select.add(missing);
  }
  const other = voices.filter(v => englishVoice(v) && !recommended.includes(v));
  const toggle = document.getElementById(select.id + "More");
  toggle.hidden = !other.length;
  const all = toggle.getAttribute("aria-expanded") === "true";
  toggle.textContent = all ? "收起其他声音" : "显示其他声音（" + other.length + "）";
  function group(label, list) {
    if (!list.length) return;
    const options = document.createElement("optgroup");
    options.label = label;
    for (const voice of list) {
      options.append(new Option(voice.name + " (" + voice.lang + ")", getVoiceStableId(voice)));
    }
    select.append(options);
  }
  group("推荐声音", recommended);
  group("其他可用声音", all ? other : other.filter(v => v === selected));
  select.value = selected ? getVoiceStableId(selected) : savedVoice ? "missing" : "";
}

function toggleOtherVoices(button) {
  button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
  syncSpeechPreferenceControls();
}

function syncSpeechPreferenceControls() {
  const rate = getSpeechRate();
  ["speed", "settingsSpeechRate"].forEach(id => {
    const select = document.getElementById(id);
    if (select) select.value = rate;
  });

  const saved = getSavedSpeechVoice();
  const top = rankedEnglishVoices(voices).slice(0, 4);
  populateVoiceSelect(document.getElementById("voiceSelect"), saved, top);
  populateVoiceSelect(document.getElementById("settingsVoiceSelect"), saved, top);
}

function saveSpeechPreferences(patch) {
  window.LingoFlowLocalData.PreferenceData.patch(patch);
  syncSpeechPreferenceControls();
}

function handleSpeechVoiceChange(value) {
  const selectedVoice = value
    ? voices.find(voice => getVoiceStableId(voice) === value) || null
    : null;
  if (value && !selectedVoice) return;
  saveSpeechPreferences({ speechVoice: getVoicePreference(selectedVoice) });
}

function handleSpeechRateChange(value) {
  saveSpeechPreferences({ speechRate: normalizeSpeechRate(value) });
}

function applyAvailableVoices(availableVoices) {
  voices = Array.from(availableVoices || []);
  syncSpeechPreferenceControls();
}

function loadVoices() {
  const list = window.speechSynthesis?.getVoices?.() || [];
  if (list.length || voices.length) applyAvailableVoices(list);
}

function initializeSpeechPreferences() {
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();
}

function buildUtterance(word) {
  const selectedVoice = resolvePreferredVoice(getSavedSpeechVoice());
  // An implicit system choice could play the very effect we just excluded.
  if (!selectedVoice && voices.some(englishVoice)) return null;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.rate = Number(getSpeechRate());
  utterance.lang = selectedVoice?.lang || "en-US";
  if (selectedVoice) utterance.voice = selectedVoice;
  return utterance;
}

function previewSpeechSettings(button) {
  // A preview must not become the Reader's repeat target.
  const stop = playEnglishSpeech("Every word is a new beginning.", () => flashSpeechButton(button, false));
  if (stop) flashSpeechButton(button, true);
}

function flashSpeechButton(button, success = true) {
  if (!button) return;

  const label = button.querySelector(".speechControlLabel");
  clearTimeout(button.speechFeedbackTimer);
  const original = label ? (label.dataset.idleLabel ??= label.textContent) : "";
  if (label) label.textContent = success ? "播放中" : "播放失败";
  button.classList.toggle("speechFeedbackError", !success);
  button.setAttribute("aria-busy", String(success));
  button.disabled = !button.closest(".settingsPreviewItem, .readerSpeechSettings");

  button.speechFeedbackTimer = setTimeout(() => {
    if (label) label.textContent = original;
    button.classList.remove("speechFeedbackError");
    button.removeAttribute("aria-busy");
    button.disabled = false;
  }, success ? 850 : 1300);
}

function speakFavoriteWord(word, button) {
  if (!word) return;
  try {
    speakWord(word);
    flashSpeechButton(button, true);
  } catch (error) {
    console.error("Favorite speech error:", error);
    flashSpeechButton(button, false);
  }
}

function speakHistoryWord(word, button) {
  if (!word) return;
  try {
    speakWord(word);
    flashSpeechButton(button, true);
  } catch (error) {
    console.error("History speech error:", error);
    flashSpeechButton(button, false);
  }
}

function speakWord(word) {
  currentSpokenWord = word;
  playEnglishSpeech(word);
}

function cancelEnglishSpeech() {
  speechRequestId++;
  clearTimeout(speechTimer);
  speechTimer = null;
  try {
    window.speechSynthesis?.cancel();
  } catch (error) {
    console.warn("Speech cancel warning:", error);
  }
}

function playEnglishSpeech(text, onError) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    onError?.(new Error("Speech synthesis unavailable"));
    return null;
  }

  // 每次点击生成新的请求号；旧的延迟朗读会自动失效
  cancelEnglishSpeech();
  const requestId = speechRequestId;

  let speaking = true;
  // Some browsers populate getVoices asynchronously, sometimes without an
  // event. Resolve at playback time and allow a bounded first-load retry.
  function play(retries) {
    if (requestId !== speechRequestId) return;
    speechTimer = null;
    try {
      if (!voices.length) loadVoices();
      if (!voices.length && retries > 0) {
        speechTimer = setTimeout(() => play(retries - 1), 75);
        return;
      }
      const utterance = buildUtterance(text);
      if (!utterance) {
        speaking = false;
        onError?.(new Error("No standard English voice available"));
        return;
      }
      utterance.onerror = event => {
        speaking = false;
        if (requestId === speechRequestId && !["canceled", "interrupted"].includes(event.error)) onError?.(event.error);
      };
      utterance.onend = () => { speaking = false; };
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(utterance);
    } catch (error) {
      speaking = false;
      if (onError) onError(error);
      else console.error("Speech synthesis error:", error);
    }
  }
  // Buffer cancel → speak on Chrome/Windows. Only the last request may play.
  speechTimer = setTimeout(() => play(4), 55);
  return () => {
    if (!speaking || requestId !== speechRequestId) return;
    cancelEnglishSpeech();
  };
}

function repeatCurrentWord() {
  if (currentSpokenWord) speakWord(currentSpokenWord);
}

/* =========================
   ECDICT 本地数据库 + 词典查询
   ========================= */

const ECDICT_DB_NAME = "EnglishReaderECDICT";
const ECDICT_DB_VERSION = 2;
const DICTIONARY_MANIFEST_PATH = "data/dictionary/manifest.json";
const ECDICT_WRITE_BATCH_SIZE = 1500;
const LEMMA_WRITE_BATCH_SIZE = 2500;
const ECDICT_AUTO_VERSION_META = "auto_ecdict_dictionary_version";
const ECDICT_AUTO_CHUNKS_META = "auto_ecdict_completed_chunks";
const ECDICT_AUTO_RECORDS_META = "auto_ecdict_imported_records";
const ECDICT_AUTO_CHECKPOINT_KEYS = [
  ECDICT_AUTO_VERSION_META,
  ECDICT_AUTO_CHUNKS_META,
  ECDICT_AUTO_RECORDS_META
];
const DICTIONARY_GUIDE_DEFERRED_KEY = "EnglishReaderDictionaryGuideDeferred";
const DICTIONARY_WAS_READY_KEY = "EnglishReaderDictionaryWasReady";
let ecdictDbPromise = null;
let dictionaryInitializationPromise = null;
let dictionaryStartupCheckPromise = null;
let dictionaryAutoAbortController = null;
let dictionaryTaskState = "idle";
let dictionaryIntegritySnapshot = null;

function createDictionaryAbortError(message = "词库加载已暂停。") {
  try {
    return new DOMException(message, "AbortError");
  } catch {
    const error = new Error(message);
    error.name = "AbortError";
    return error;
  }
}

function isDictionaryAbortError(error) {
  return error?.name === "AbortError";
}

function throwIfDictionaryTaskAborted(signal) {
  if (signal?.aborted) throw createDictionaryAbortError();
}

function openECDICTDatabase() {
  if (ecdictDbPromise) return ecdictDbPromise;

  ecdictDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(ECDICT_DB_NAME, ECDICT_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("entries")) {
        db.createObjectStore("entries", { keyPath: "word" });
      }

      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta", { keyPath: "key" });
      }

      if (!db.objectStoreNames.contains("lemmas")) {
        db.createObjectStore("lemmas", { keyPath: "form" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return ecdictDbPromise;
}

async function hasExistingECDICTDatabase() {
  if (!("indexedDB" in window) || typeof indexedDB.databases !== "function") {
    return null;
  }

  try {
    const databases = await indexedDB.databases();
    return databases.some(database => database?.name === ECDICT_DB_NAME);
  } catch {
    return null;
  }
}

function createMissingLegacyDictionaryIntegrity(databasePresent = false) {
  return {
    databasePresent,
    ecdict: {
      complete: false,
      ready: false,
      recordedCount: 0,
      actualCount: 0,
      dictionaryVersion: "",
      source: "legacy"
    },
    lemma: {
      complete: false,
      ready: false,
      recordedCount: 0,
      actualCount: 0,
      dictionaryVersion: "",
      source: "legacy"
    }
  };
}

function idbRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getECDICTMeta(key) {
  const db = await openECDICTDatabase();
  const tx = db.transaction("meta", "readonly");
  return await idbRequest(tx.objectStore("meta").get(key));
}

async function getECDICTMetaValues(keys) {
  const db = await openECDICTDatabase();
  const tx = db.transaction("meta", "readonly");
  const store = tx.objectStore("meta");
  const values = await Promise.all(keys.map(key => idbRequest(store.get(key))));

  return Object.fromEntries(keys.map((key, index) => [key, values[index]?.value]));
}

async function setECDICTMeta(key, value) {
  const db = await openECDICTDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("meta", "readwrite");
    tx.objectStore("meta").put({ key, value });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Meta transaction aborted"));
  });
}

async function setECDICTMetaValues(values, keysToDelete = []) {
  const db = await openECDICTDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("meta", "readwrite");
    const store = tx.objectStore("meta");

    for (const [key, value] of Object.entries(values)) {
      store.put({ key, value });
    }

    for (const key of keysToDelete) store.delete(key);

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Meta transaction aborted"));
  });
}

async function countECDICTStore(storeName) {
  const db = await openECDICTDatabase();

  if (!db.objectStoreNames.contains(storeName)) {
    throw new Error(`本地词典数据库缺少 ${storeName}，无法在不升级数据库版本的情况下恢复。`);
  }

  const tx = db.transaction(storeName, "readonly");
  return Number(await idbRequest(tx.objectStore(storeName).count()));
}

async function clearECDICTEntries() {
  const db = await openECDICTDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("entries", "readwrite");
    tx.objectStore("entries").clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function writeECDICTBatch(batch) {
  const db = await openECDICTDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("entries", "readwrite");
    const store = tx.objectStore("entries");

    for (const item of batch) store.put(item);

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

async function deleteECDICTBatch(batch) {
  const db = await openECDICTDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("entries", "readwrite");
    const store = tx.objectStore("entries");

    for (const item of batch) store.delete(item.word);

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

async function getECDICTEntry(word) {
  const db = await openECDICTDatabase();
  const tx = db.transaction("entries", "readonly");
  return await idbRequest(tx.objectStore("entries").get(normalizeWord(word)));
}

function scoreSearchSuggestion(item, prefix) {
  const word = String(item.word || "").toLowerCase();
  const tag = String(item.tag || "").toLowerCase();
  const translation = String(item.translation || "").toLowerCase();

  let score = 0;

  // 考试/常用词标签优先
  const tagWeights = {
    "zk": 75,
    "gk": 90,
    "cet4": 120,
    "cet6": 110,
    "ky": 90,
    "toefl": 95,
    "ielts": 130,
    "gre": 70
  };

  for (const [name, weight] of Object.entries(tagWeights)) {
    if (tag.split(/\s+/).includes(name)) score += weight;
  }

  // 正常常用词优先于缩写、人名、药名、极生僻专名
  if (/\babbr\b|缩写/.test(translation)) score -= 110;
  if (/\[人名\]|\[地名\]|\[医\]|\[药\]|\[化\]|\[商标\]/.test(translation)) score -= 95;

  // 有正常中文释义、词性、音标时稍微加分
  if (item.translation) score += 15;
  if (item.pos) score += 8;
  if (item.phonetic) score += 6;

  // 和输入长度接近的候选更靠前，但不会压过常用词标签
  const extraLength = Math.max(0, word.length - prefix.length);
  score += Math.max(0, 34 - extraLength * 4);

  // 完全等于输入只小幅加分，避免 "deve" 这种缩写霸榜
  if (word === prefix) score += 18;

  // 纯英文字母的常规单词略优先
  if (/^[a-z]+$/.test(word)) score += 8;

  return score;
}

async function getECDICTPrefix(prefix, limit = 8) {
  const p = normalizeWord(prefix);
  if (!p) return [];

  const db = await openECDICTDatabase();
  const tx = db.transaction("entries", "readonly");
  const store = tx.objectStore("entries");
  const range = IDBKeyRange.bound(p, p + "\uffff");

  // 先多取一些候选，再在内存里做轻量排序。
  // 这样不需要改 77 万词的数据库结构，也不需要重新导入。
  const candidates = await new Promise((resolve, reject) => {
    const results = [];
    const request = store.openCursor(range);

    request.onsuccess = () => {
      const cursor = request.result;

      if (!cursor || results.length >= 80) {
        resolve(results);
        return;
      }

      results.push(cursor.value);
      cursor.continue();
    };

    request.onerror = () => reject(request.error);
  });

  return candidates
    .map(item => ({
      ...item,
      __searchScore: scoreSearchSuggestion(item, p)
    }))
    .sort((a, b) => {
      if (b.__searchScore !== a.__searchScore) {
        return b.__searchScore - a.__searchScore;
      }

      if ((a.word || "").length !== (b.word || "").length) {
        return (a.word || "").length - (b.word || "").length;
      }

      return String(a.word || "").localeCompare(String(b.word || ""));
    })
    .slice(0, limit);
}

async function clearLemmaEntries() {
  const db = await openECDICTDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("lemmas", "readwrite");
    tx.objectStore("lemmas").clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function writeLemmaBatch(batch) {
  const db = await openECDICTDatabase();
  const pendingByForm = new Map();

  for (const item of batch) {
    const form = normalizeWord(item?.form || "");
    const lemma = normalizeWord(item?.lemma || "");
    if (!form || !lemma) continue;

    const existing = pendingByForm.get(form);
    pendingByForm.set(form, mergeLemmaCandidateRecord(existing, {
      form,
      lemma,
      frequency: item.frequency,
      candidates: item.candidates
    }));
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction("lemmas", "readwrite");
    const store = tx.objectStore("lemmas");

    for (const item of pendingByForm.values()) {
      const request = store.get(item.form);
      request.onsuccess = () => {
        store.put(mergeLemmaCandidateRecord(request.result, item));
      };
    }

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Lemma transaction aborted"));
  });
}

async function getLemmaEntry(form) {
  const db = await openECDICTDatabase();
  const tx = db.transaction("lemmas", "readonly");
  return await idbRequest(tx.objectStore("lemmas").get(normalizeWord(form)));
}

function normalizeLemmaFrequency(value) {
  const frequency = Number(value);
  return Number.isFinite(frequency) && frequency > 0
    ? Math.trunc(frequency)
    : 0;
}

function mergeLemmaCandidateRecord(current, incoming) {
  const form = normalizeWord(incoming?.form || current?.form || "");
  const byLemma = new Map();

  const addCandidate = candidate => {
    const lemma = normalizeWord(
      typeof candidate === "string" ? candidate : candidate?.lemma || ""
    );
    if (!lemma) return;

    const frequency = normalizeLemmaFrequency(
      typeof candidate === "string" ? 0 : candidate?.frequency
    );
    const existing = byLemma.get(lemma);
    if (!existing || frequency > existing.frequency) {
      byLemma.set(lemma, { lemma, frequency });
    }
  };

  for (const record of [current, incoming]) {
    if (Array.isArray(record?.candidates)) {
      record.candidates.forEach(addCandidate);
    }
    if (record?.lemma) {
      addCandidate({ lemma: record.lemma, frequency: record.frequency });
    }
  }

  const candidates = Array.from(byLemma.values()).sort((left, right) => (
    right.frequency - left.frequency || left.lemma.localeCompare(right.lemma)
  ));
  const preferredLemma = normalizeWord(incoming?.lemma || current?.lemma || "") ||
    candidates[0]?.lemma || "";

  return { form, lemma: preferredLemma, candidates };
}

async function getLemmaCandidates(form) {
  const entry = await getLemmaEntry(form);
  if (!entry) return [];

  const candidates = Array.isArray(entry.candidates) && entry.candidates.length
    ? entry.candidates
    : [{ lemma: entry.lemma, frequency: entry.frequency }];

  return candidates
    .map(candidate => ({
      lemma: normalizeWord(
        typeof candidate === "string" ? candidate : candidate?.lemma || ""
      ),
      frequency: normalizeLemmaFrequency(
        typeof candidate === "string" ? 0 : candidate?.frequency
      )
    }))
    .filter(candidate => candidate.lemma)
    .sort((left, right) => (
      right.frequency - left.frequency || left.lemma.localeCompare(right.lemma)
    ));
}

function normalizeWord(word) {
  return word.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, "");
}

function findBuiltInBaseWord(word) {
  const w = normalizeWord(word);

  if (basicDictionary[w] || ieltsDictionary[w]) return w;

  const candidates = [];

  if (w.endsWith("ies") && w.length > 4) candidates.push(w.slice(0, -3) + "y");
  if (w.endsWith("es") && w.length > 3) candidates.push(w.slice(0, -2));
  if (w.endsWith("s") && w.length > 3) candidates.push(w.slice(0, -1));

  if (w.endsWith("ed") && w.length > 4) {
    candidates.push(w.slice(0, -2));
    candidates.push(w.slice(0, -1));
  }

  if (w.endsWith("ing") && w.length > 5) {
    candidates.push(w.slice(0, -3));
    candidates.push(w.slice(0, -3) + "e");
  }

  for (const c of candidates) {
    if (ieltsDictionary[c] || basicDictionary[c]) return c;
  }

  return w;
}

async function lookupWord(word) {
  const normalized = normalizeWord(word);
  const builtInBase = findBuiltInBaseWord(word);

  if (ieltsDictionary[builtInBase]) {
    return {
      ...ieltsDictionary[builtInBase],
      source: "IELTS 雅思增强词库",
      baseWord: builtInBase,
      queriedWord: normalized,
      relationText: builtInBase !== normalized ? `${normalized} → ${builtInBase}` : ""
    };
  }

  try {
    const direct = await getECDICTEntry(normalized);
    // The old local lemma store keeps one preferred parent. Neither spelling
    // can safely use that preference or the generic -s stripping fallback.
    const exactOnly = normalized === "lives" || normalized === "less";
    const lemmaHit = exactOnly ? null : await getLemmaEntry(normalized);

    // 0.5.1：即使变形词本身在 ECDICT 有条目，也优先补出原形信息。
    if (lemmaHit && lemmaHit.lemma && lemmaHit.lemma !== normalized) {
      const lemmaEntry = await getECDICTEntry(lemmaHit.lemma);

      if (lemmaEntry) {
        return {
          phonetic: direct?.phonetic || lemmaEntry.phonetic || "",
          pos: direct?.pos || lemmaEntry.pos || "",
          meaning: lemmaEntry.translation || direct?.translation || "暂无中文释义",
          surfaceMeaning: direct?.translation || "",
          exchange: lemmaEntry.exchange || "",
          ielts: ((lemmaEntry.tag || direct?.tag || "").split(/\s+/).includes("ielts"))
            ? "这个词在 ECDICT 中带有 IELTS 标签。"
            : "",
          source: "ECDICT + Lemma 词形还原",
          baseWord: lemmaEntry.word,
          queriedWord: normalized,
          relationText: `${normalized} → ${lemmaEntry.word}`
        };
      }
    }

    if (direct) {
      return {
        phonetic: direct.phonetic || "",
        pos: direct.pos || "",
        meaning: direct.translation || "暂无中文释义",
        surfaceMeaning: "",
        exchange: direct.exchange || "",
        ielts: (direct.tag || "").split(/\s+/).includes("ielts")
          ? "这个词在 ECDICT 中带有 IELTS 标签。"
          : "",
        source: "ECDICT 离线词库",
        baseWord: direct.word,
        queriedWord: normalized,
        relationText: ""
      };
    }

    if (exactOnly) return null;
    const candidates = [];
    if (normalized.endsWith("ies") && normalized.length > 4)
      candidates.push(normalized.slice(0, -3) + "y");
    if (normalized.endsWith("es") && normalized.length > 3)
      candidates.push(normalized.slice(0, -2));
    if (normalized.endsWith("s") && normalized.length > 3)
      candidates.push(normalized.slice(0, -1));
    if (normalized.endsWith("ed") && normalized.length > 4) {
      candidates.push(normalized.slice(0, -2));
      candidates.push(normalized.slice(0, -1));
    }
    if (normalized.endsWith("ing") && normalized.length > 5) {
      candidates.push(normalized.slice(0, -3));
      candidates.push(normalized.slice(0, -3) + "e");
    }

    for (const c of candidates) {
      const entry = await getECDICTEntry(c);
      if (entry) {
        return {
          phonetic: entry.phonetic || "",
          pos: entry.pos || "",
          meaning: entry.translation || "暂无中文释义",
          surfaceMeaning: "",
          exchange: entry.exchange || "",
          ielts: (entry.tag || "").split(/\s+/).includes("ielts")
            ? "这个词在 ECDICT 中带有 IELTS 标签。"
            : "",
          source: "ECDICT 离线词库（基础词尾还原）",
          baseWord: entry.word,
          queriedWord: normalized,
          relationText: `${normalized} → ${entry.word}`
        };
      }
    }
  } catch (error) {
    console.error("ECDICT lookup error:", error);
  }

  if (basicDictionary[builtInBase]) {
    return {
      ...basicDictionary[builtInBase],
      source: "内置基础词库",
      baseWord: builtInBase,
      queriedWord: normalized,
      relationText: builtInBase !== normalized ? `${normalized} → ${builtInBase}` : ""
    };
  }

  return null;
}

function formatExchange(exchange) {
  if (!exchange) return [];

  const labels = {
    p: "过去式",
    d: "过去分词",
    i: "现在分词",
    3: "第三人称单数",
    r: "比较级",
    t: "最高级",
    s: "复数",
    0: "原形"
  };

  return exchange.split("/").map(part => {
    const idx = part.indexOf(":");
    if (idx < 0) return null;
    const code = part.slice(0, idx);
    const value = part.slice(idx + 1);
    if (!value) return null;
    return `${labels[code] || code}：${value}`;
  }).filter(Boolean);
}

/* =========================
   流式 CSV 解析与导入
   ========================= */

class CSVStreamParser {
  constructor() {
    this.row = [];
    this.field = "";
    this.inQuotes = false;
    this.afterQuote = false;
    this.rowStarted = false;
  }

  feed(text, isFinal = false) {
    const completedRows = [];

    const finishField = () => {
      this.row.push(this.field);
      this.field = "";
    };

    const finishRow = () => {
      finishField();
      completedRows.push(this.row);
      this.row = [];
      this.rowStarted = false;
    };

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (this.inQuotes) {
        if (this.afterQuote) {
          if (ch === '"') {
            this.field += '"';
            this.afterQuote = false;
          } else {
            this.inQuotes = false;
            this.afterQuote = false;

            if (ch === ",") {
              finishField();
            } else if (ch === "\n") {
              finishRow();
            } else if (ch !== "\r") {
              throw new Error("CSV 格式错误：引号字段结束后出现了无效字符。");
            }
          }
        } else if (ch === '"') {
          this.afterQuote = true;
        } else {
          this.field += ch;
        }
      } else {
        if (ch === '"' && this.field.length === 0) {
          this.inQuotes = true;
          this.rowStarted = true;
        } else if (ch === ",") {
          this.rowStarted = true;
          finishField();
        } else if (ch === "\n") {
          finishRow();
        } else if (ch !== "\r") {
          this.rowStarted = true;
          this.field += ch;
        }
      }
    }

    if (isFinal) {
      if (this.afterQuote) {
        this.inQuotes = false;
        this.afterQuote = false;
      } else if (this.inQuotes) {
        throw new Error("CSV 格式错误：文件结束时仍有未闭合的引号字段。");
      }

      if (this.rowStarted || this.field.length || this.row.length) finishRow();
    }

    return completedRows;
  }
}

function setDictionaryProgress(percent, visible = true) {
  const progressWrap = document.getElementById("dictProgressWrap");
  const progressBar = document.getElementById("dictProgressBar");
  const value = Math.max(0, Math.min(100, Number(percent) || 0));

  progressWrap.style.display = visible ? "block" : "none";
  progressWrap.setAttribute("aria-valuenow", String(Math.round(value)));
  progressBar.style.width = value + "%";
}

function setDictionarySetupState(state, title, detail, options = {}) {
  const setup = document.getElementById("dictionarySetupStatus");
  const retryButton = document.getElementById("dictionaryRetryButton");
  const cancelButton = document.getElementById("dictionaryCancelButton");
  const manualButton = document.getElementById("dictionaryManualButton");
  const prepareButton = document.getElementById("dictionaryPrepareButton");
  const autoLoading = dictionaryTaskState === "auto-loading";

  setup.dataset.state = state;
  document.getElementById("dictionarySetupTitle").textContent = title;
  document.getElementById("dictionarySetupDetail").textContent = detail;
  retryButton.textContent = state === "paused" ? "继续加载" : "重试";
  retryButton.classList.toggle("show", Boolean(options.showRetry));
  cancelButton.classList.toggle(
    "show",
    options.showCancel ?? autoLoading
  );
  manualButton.classList.toggle(
    "show",
    options.showManual ?? autoLoading
  );
  prepareButton.classList.toggle("show", Boolean(options.showPrepare));
  retryButton.disabled = dictionaryTaskState !== "idle";
  cancelButton.disabled = !autoLoading || Boolean(dictionaryAutoAbortController?.signal.aborted);

  if (typeof options.progress === "number") {
    setDictionaryProgress(options.progress, true);
  } else if (options.hideProgress) {
    setDictionaryProgress(0, false);
  }
}

function setDictionaryGuideVisible(visible, manual = false, trigger = null) {
  const modal = document.getElementById("dictionaryGuideModal");
  const manualActions = document.getElementById("dictionaryGuideManualActions");
  if (!modal || !manualActions) return;

  manualActions.classList.toggle("show", visible && manual);
  if (visible) {
    openModal("dictionaryGuideModal", {
      trigger,
      initialFocus: manual ? "#dictionaryGuideManualActions button" : ".dictionaryGuideOption"
    });
  } else {
    closeModal("dictionaryGuideModal");
  }
}

function markDictionaryReadyLocally() {
  localStorage.setItem(DICTIONARY_WAS_READY_KEY, "1");
  localStorage.removeItem(DICTIONARY_GUIDE_DEFERRED_KEY);
  setDictionaryGuideVisible(false);
}

function getMissingDictionaryParts(integrity) {
  const missing = [];
  if (!integrity?.ecdict?.complete) missing.push("ECDICT");
  if (!integrity?.lemma?.complete) missing.push("Lemma");
  return missing;
}

function showDictionaryNeedsPreparation(integrity, options = {}) {
  const wasReady = localStorage.getItem(DICTIONARY_WAS_READY_KEY) === "1";
  const forceGuide = Boolean(options.forceGuide);
  const detail = integrity?.databasePresent === false || (integrity?.ecdict?.uninstalled && integrity?.lemma?.uninstalled)
    ? "完整离线词典未安装（可选）。约 68 MB，下载后断网也可查询更多词汇。"
    : integrity?.databasePresent === null
      ? "完整离线词典是可选项；可在设置中检查或下载，下载后支持更多离线查询。"
      : "完整离线词典尚未完整就绪（可选）；可在设置中恢复或重新导入。";

  if (wasReady) {
    localStorage.removeItem(DICTIONARY_GUIDE_DEFERRED_KEY);
    localStorage.removeItem(DICTIONARY_WAS_READY_KEY);
  }

  setDictionarySetupState(
    "optional",
    "在线词典已可使用",
    detail,
    {
      showManual: false,
      showPrepare: !forceGuide,
      hideProgress: true
    }
  );

  if (forceGuide) {
    setDictionaryGuideVisible(true, Boolean(options.manual));
  } else {
    setDictionaryGuideVisible(false);
  }
}

function openDictionaryGuide(trigger = null) {
  if (dictionaryIntegritySnapshot?.ecdict.complete && dictionaryIntegritySnapshot?.lemma.complete) {
    setDictionaryGuideVisible(false);
    return;
  }
  setDictionaryGuideVisible(true, false, trigger);
}

function deferDictionarySetup() {
  localStorage.setItem(DICTIONARY_GUIDE_DEFERRED_KEY, "1");
  setDictionaryGuideVisible(false);
  setDictionarySetupState(
    "optional",
    "在线词典已可使用",
    "完整离线词典是可选项；需要完整离线查询时可随时下载。",
    { showManual: false, showPrepare: true, hideProgress: true }
  );
}

async function showDictionaryManualChoices() {
  if (dictionaryTaskState === "auto-loading") {
    await cancelAutomaticDictionarySetup();
  }

  if (dictionaryTaskState === "manual-importing") {
    setDictionarySetupState(
      "initializing",
      "正在手动导入词库…",
      "请等待当前文件导入完成。",
      { progress: Number(document.getElementById("dictProgressWrap")?.getAttribute("aria-valuenow") || 0) }
    );
    return;
  }

  setDictionaryGuideVisible(true, true);
}

async function requestManualDictionaryFile(kind, closeSettingsFirst = false) {
  if (closeSettingsFirst) closeModal("settingsModal");

  if (dictionaryTaskState === "auto-loading") {
    await cancelAutomaticDictionarySetup();
    setDictionaryGuideVisible(true, true);
    return;
  }

  if (dictionaryTaskState !== "idle") {
    setDictionarySetupState(
      "initializing",
      "词库任务正在进行…",
      "请等待当前词库任务安全结束后再选择文件。",
      { hideProgress: true }
    );
    return;
  }

  const input = document.getElementById(kind === "lemma" ? "lemmaFileInput" : "dictFileInput");
  setDictionaryGuideVisible(false);
  input?.click();
}

function normalizeCSVHeader(row) {
  return row.map((value, index) => {
    const text = String(value || "");
    return (index === 0 ? text.replace(/^\uFEFF/, "") : text).trim().toLowerCase();
  });
}

function getECDICTColumnIndexes(headers) {
  const indexes = {
    word: headers.indexOf("word"),
    phonetic: headers.indexOf("phonetic"),
    translation: headers.indexOf("translation"),
    pos: headers.indexOf("pos"),
    tag: headers.indexOf("tag"),
    exchange: headers.indexOf("exchange")
  };

  if (indexes.word < 0 || indexes.translation < 0) {
    throw new Error("没有识别到 ECDICT 的 CSV 表头。");
  }

  return indexes;
}

function makeECDICTEntry(row, indexes) {
  const rawWord = row[indexes.word] || "";
  const word = rawWord.trim().toLowerCase();
  if (!word) return null;

  return {
    word,
    phonetic: indexes.phonetic >= 0 ? (row[indexes.phonetic] || "") : "",
    translation: indexes.translation >= 0 ? (row[indexes.translation] || "") : "",
    pos: indexes.pos >= 0 ? (row[indexes.pos] || "") : "",
    tag: indexes.tag >= 0 ? (row[indexes.tag] || "") : "",
    exchange: indexes.exchange >= 0 ? (row[indexes.exchange] || "") : ""
  };
}

function headersMatch(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

async function importECDICTReadableStream(readable, options = {}) {
  if (!readable?.getReader) throw new Error("浏览器没有提供可读取的词典下载流。");

  const parser = new CSVStreamParser();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const reader = readable.getReader();
  let headers = null;
  let indexes = null;
  let batch = [];
  let imported = 0;
  let recordCount = 0;
  let bytesRead = 0;

  const flushBatch = async () => {
    if (!batch.length) return;
    throwIfDictionaryTaskAborted(options.signal);
    const pending = batch;
    batch = [];
    if (!options.validateOnly) {
      await (options.batchWriter || writeECDICTBatch)(pending);
    }
    throwIfDictionaryTaskAborted(options.signal);
    imported += pending.length;
    await new Promise(resolve => setTimeout(resolve, 0));
  };

  const consumeRows = async rows => {
    for (const row of rows) {
      if (!headers) {
        headers = normalizeCSVHeader(row);
        indexes = getECDICTColumnIndexes(headers);

        if (options.expectedHeader && !headersMatch(headers, options.expectedHeader)) {
          throw new Error("词典分片的 CSV 表头与其他分片不一致。");
        }
        continue;
      }

      recordCount++;
      const entry = makeECDICTEntry(row, indexes);
      if (entry) batch.push(entry);

      if (batch.length >= ECDICT_WRITE_BATCH_SIZE) await flushBatch();
    }
  };

  try {
    while (true) {
      throwIfDictionaryTaskAborted(options.signal);
      const { value, done } = await reader.read();
      throwIfDictionaryTaskAborted(options.signal);

      if (done) {
        await consumeRows(parser.feed(decoder.decode(), true));
        break;
      }

      bytesRead += value.byteLength;
      await consumeRows(parser.feed(decoder.decode(value, { stream: true }), false));
      options.onProgress?.({ bytesRead, imported: imported + batch.length, recordCount });
    }
  } catch (error) {
    try { await reader.cancel(); } catch {}
    throw error;
  }

  await flushBatch();

  if (!headers) throw new Error("没有读取到 ECDICT CSV 表头。");
  if (Number.isFinite(options.expectedRecordCount) && recordCount !== options.expectedRecordCount) {
    throw new Error(
      `词典分片记录数不一致：应为 ${options.expectedRecordCount.toLocaleString()} 条，` +
      `实际读取 ${recordCount.toLocaleString()} 条。`
    );
  }

  options.onProgress?.({ bytesRead, imported, recordCount });
  return { headers, imported, recordCount, bytesRead };
}

async function importECDICTCsv(file) {
  const status = document.getElementById("dictImportStatus");

  status.textContent = "ECDICT：准备手动导入…";
  setDictionarySetupState(
    "initializing",
    "正在更新离线词典…",
    "正在读取你选择的 ECDICT 文件。",
    { progress: 0 }
  );

  await setECDICTMetaValues({ ready: false, count: 0 });
  await clearECDICTEntries();

  const result = await importECDICTReadableStream(file.stream(), {
    onProgress: ({ bytesRead, imported }) => {
      const percent = Math.min(99, Math.round(bytesRead / file.size * 100));
      setDictionaryProgress(percent, true);
      status.textContent =
        `ECDICT：正在导入 ${percent}%（约 ${imported.toLocaleString()} 条）`;
    }
  });

  const actualCount = await countECDICTStore("entries");
  if (actualCount !== result.imported) {
    throw new Error(
      `ECDICT 写入校验失败：处理 ${result.imported.toLocaleString()} 条，` +
      `数据库中实际有 ${actualCount.toLocaleString()} 条。`
    );
  }

  await setECDICTMetaValues({
    ready: true,
    count: actualCount,
    dictionaryVersion: "manual",
    importedAt: new Date().toISOString(),
    source: "manual",
    filename: file.name,
    source_file_size: file.size
  }, ECDICT_AUTO_CHECKPOINT_KEYS);

  setDictionaryProgress(100, true);
  status.textContent =
    `✅ ECDICT 已导入：${actualCount.toLocaleString()} 条。现在可以离线查词。`;

  setTimeout(() => {
    setDictionaryProgress(0, false);
  }, 1200);
}

async function importLemmaReadableStream(readable, options = {}) {
  if (!readable?.getReader) throw new Error("浏览器没有提供可读取的词形库下载流。");

  const reader = readable.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let carry = "";
  let batch = [];
  let imported = 0;
  let bytesRead = 0;

  const flushBatch = async () => {
    if (!batch.length) return;
    throwIfDictionaryTaskAborted(options.signal);
    const pending = batch;
    batch = [];
    await writeLemmaBatch(pending);
    throwIfDictionaryTaskAborted(options.signal);
    imported += pending.length;
    await new Promise(resolve => setTimeout(resolve, 0));
  };

  const processLine = async rawLine => {
    const line = rawLine.trim();

    if (!line || line.startsWith(";")) return;

    const arrowIndex = line.indexOf("->");
    if (arrowIndex < 0) return;

    const left = line.slice(0, arrowIndex).trim();
    const right = line.slice(arrowIndex + 2).trim();

    const slashIndex = left.lastIndexOf("/");
    const lemmaRaw = (slashIndex >= 0 ? left.slice(0, slashIndex) : left).trim();
    const frequencyRaw = slashIndex >= 0 ? left.slice(slashIndex + 1).trim() : "";
    const frequency = /^\d+$/.test(frequencyRaw) ? Number(frequencyRaw) : 0;
    const lemma = normalizeWord(lemmaRaw);

    if (!lemma) return;

    // 原形自己也保存一份，便于统一查询
    batch.push({ form: lemma, lemma, frequency });

    const forms = right.split(",");

    for (const formRaw of forms) {
      const form = normalizeWord(formRaw.trim());
      if (form) batch.push({ form, lemma, frequency });
    }

    if (batch.length >= LEMMA_WRITE_BATCH_SIZE) await flushBatch();
  };

  try {
    while (true) {
      throwIfDictionaryTaskAborted(options.signal);
      const { value, done } = await reader.read();
      throwIfDictionaryTaskAborted(options.signal);
      if (done) break;

      bytesRead += value.byteLength;
      carry += decoder.decode(value, { stream: true });
      const lines = carry.split(/\r?\n/);
      carry = lines.pop() || "";

      for (const line of lines) await processLine(line);
      options.onProgress?.({ bytesRead, imported: imported + batch.length });
    }
  } catch (error) {
    try { await reader.cancel(); } catch {}
    throw error;
  }

  carry += decoder.decode();
  if (carry.trim()) await processLine(carry);
  await flushBatch();
  options.onProgress?.({ bytesRead, imported });

  return { imported, bytesRead };
}

async function importLemmaFile(file) {
  const status = document.getElementById("lemmaImportStatus");

  status.textContent = "Lemma：准备手动导入…";
  setDictionarySetupState(
    "initializing",
    "正在更新离线词典…",
    "正在读取你选择的 lemma 文件。",
    { progress: 0 }
  );

  await setECDICTMetaValues({ lemma_ready: false, lemma_count: 0 });
  await clearLemmaEntries();

  await importLemmaReadableStream(file.stream(), {
    onProgress: ({ bytesRead, imported }) => {
      const percent = Math.min(99, Math.round(bytesRead / file.size * 100));
      setDictionaryProgress(percent, true);
      status.textContent =
        `Lemma：正在导入 ${percent}%（约 ${imported.toLocaleString()} 条映射）`;
    }
  });

  const actualCount = await countECDICTStore("lemmas");
  if (actualCount <= 0) throw new Error("Lemma 文件没有生成任何可用的词形映射。");

  await setECDICTMetaValues({
    lemma_ready: true,
    lemma_count: actualCount,
    lemma_dictionaryVersion: "manual",
    lemma_importedAt: new Date().toISOString(),
    lemma_source: "manual",
    lemma_filename: file.name,
    lemma_source_file_size: file.size
  });

  setDictionaryProgress(100, true);
  status.textContent =
    `✅ Lemma 已导入：${actualCount.toLocaleString()} 条词形映射。`;

  setTimeout(() => {
    setDictionaryProgress(0, false);
  }, 1200);
}

async function inspectDictionaryIntegrity() {
  const db = await openECDICTDatabase();
  const requiredStores = ["entries", "lemmas", "meta"];
  const missingStores = requiredStores.filter(name => !db.objectStoreNames.contains(name));

  if (missingStores.length) {
    throw new Error(
      `本地数据库缺少 ${missingStores.join("、")}。本次实现不会擅自升级数据库版本。`
    );
  }

  const entryKeys = ["ready", "count", "dictionaryVersion", "importedAt", "source", ...ECDICT_AUTO_CHECKPOINT_KEYS];
  const lemmaKeys = ["lemma_ready", "lemma_count", "lemma_dictionaryVersion", "lemma_importedAt", "lemma_source"];
  const [meta, entriesCount, lemmasCount] = await Promise.all([
    getECDICTMetaValues([...entryKeys, ...lemmaKeys]),
    countECDICTStore("entries"),
    countECDICTStore("lemmas")
  ]);

  // Reading settings can create empty stores. Even ready=false or a zero
  // checkpoint is evidence of an attempted import, not a pristine store.
  const untouched = (keys, count) => count === 0 && keys.every(key => meta[key] === undefined);
  const recordedEntries = Number(meta.count || 0);
  const recordedLemmas = Number(meta.lemma_count || 0);
  const managedECDICT = meta.source === "web-auto" || meta.source === "manual";
  const managedLemma = meta.lemma_source === "web-auto" || meta.lemma_source === "manual";
  const ecdictMetadataComplete = !managedECDICT || Boolean(
    meta.dictionaryVersion && meta.importedAt && meta.source
  );
  const lemmaMetadataComplete = !managedLemma || Boolean(
    meta.lemma_dictionaryVersion && meta.lemma_importedAt && meta.lemma_source
  );

  const ecdictComplete =
    meta.ready === true &&
    recordedEntries > 0 &&
    entriesCount > 0 &&
    entriesCount === recordedEntries &&
    ecdictMetadataComplete;

  // 旧版 Lemma 的 meta 记录的是写入尝试次数，重复 form 会覆盖，因此旧数据
  // 不强求 meta 与实际 store 数量相等；本版本产生的数据会记录实际唯一键数量。
  const lemmaCountValid = managedLemma
    ? lemmasCount === recordedLemmas
    : lemmasCount > 0;
  const lemmaComplete =
    meta.lemma_ready === true &&
    recordedLemmas > 0 &&
    lemmasCount > 0 &&
    lemmaCountValid &&
    lemmaMetadataComplete;

  return {
    databasePresent: true,
    ecdict: {
      complete: ecdictComplete,
      uninstalled: untouched(entryKeys, entriesCount),
      ready: meta.ready === true,
      recordedCount: recordedEntries,
      actualCount: entriesCount,
      dictionaryVersion: meta.dictionaryVersion || "",
      source: meta.source || "legacy"
    },
    lemma: {
      complete: lemmaComplete,
      uninstalled: untouched(lemmaKeys, lemmasCount),
      ready: meta.lemma_ready === true,
      recordedCount: recordedLemmas,
      actualCount: lemmasCount,
      dictionaryVersion: meta.lemma_dictionaryVersion || "",
      source: meta.lemma_source || "legacy"
    }
  };
}

function renderDictionaryIntegrity(integrity) {
  const status = document.getElementById("dictImportStatus");
  const lemmaStatus = document.getElementById("lemmaImportStatus");

  status.textContent = integrity.ecdict.complete
    ? `✅ ECDICT 已就绪：${integrity.ecdict.actualCount.toLocaleString()} 条`
    : integrity.databasePresent === false || integrity.ecdict.uninstalled
      ? "完整 ECDICT：未安装（可选）"
      : integrity.databasePresent === null
        ? "完整 ECDICT：可在设置中检查（可选）"
        : `ECDICT 需要恢复（本地实际 ${integrity.ecdict.actualCount.toLocaleString()} 条）`;

  lemmaStatus.textContent = integrity.lemma.complete
    ? `✅ Lemma 已就绪：${integrity.lemma.actualCount.toLocaleString()} 条映射`
    : integrity.databasePresent === false || integrity.lemma.uninstalled
      ? "旧版词形库：未安装（可选）"
      : integrity.databasePresent === null
        ? "旧版词形库：可在设置中检查（可选）"
        : `Lemma 需要恢复（本地实际 ${integrity.lemma.actualCount.toLocaleString()} 条映射）`;
}

async function refreshDictionaryStatus(options = {}) {
  const status = document.getElementById("dictImportStatus");
  const lemmaStatus = document.getElementById("lemmaImportStatus");

  if (!("indexedDB" in window)) {
    status.textContent = "当前浏览器不支持本地词库数据库。建议使用 Chrome。";
    lemmaStatus.textContent = "Lemma 无法使用。";
    return;
  }

  try {
    const integrity = await inspectDictionaryIntegrity();
    dictionaryIntegritySnapshot = integrity;
    renderDictionaryIntegrity(integrity);

    if (integrity.ecdict.complete && integrity.lemma.complete) {
      markDictionaryReadyLocally();
      setDictionarySetupState(
        "ready",
        "离线词典已就绪",
        `ECDICT ${integrity.ecdict.actualCount.toLocaleString()} 条 · ` +
          `Lemma ${integrity.lemma.actualCount.toLocaleString()} 条映射。日常查询无需联网。`,
        { showCancel: false, showManual: false, hideProgress: true }
      );
    } else {
      showDictionaryNeedsPreparation(integrity, {
        forceGuide: Boolean(options.forceGuide),
        manual: Boolean(options.manual)
      });
    }
  } catch (error) {
    console.error(error);
    status.textContent = "本地词库状态读取失败。";
    lemmaStatus.textContent = "词形库状态读取失败。";
    setDictionarySetupState(
      "error",
      "无法检查离线词典",
      error.message || "本地数据库读取失败。",
      { showManual: true, showPrepare: true, hideProgress: true }
    );
  }

  updateVocabBadges();
}

function validateDictionaryManifest(manifest) {
  if (!manifest || typeof manifest !== "object") {
    throw new Error("词典资源清单格式不正确。");
  }

  if (typeof manifest.dictionaryVersion !== "string" || !manifest.dictionaryVersion.trim()) {
    throw new Error("词典资源清单缺少 dictionaryVersion。");
  }

  const ecdict = manifest.ecdict;
  const chunks = ecdict?.chunks;
  if (!Number.isInteger(ecdict?.totalRecords) || ecdict.totalRecords <= 0) {
    throw new Error("词典资源清单中的 ECDICT 总记录数无效。");
  }
  if (!Array.isArray(chunks) || !chunks.length) {
    throw new Error("词典资源清单中没有 ECDICT 分片。");
  }
  if (ecdict.chunkCount != null && ecdict.chunkCount !== chunks.length) {
    throw new Error("词典资源清单中的分片数量不一致。");
  }

  const safeFilename = /^[A-Za-z0-9._-]+$/;
  const filenames = new Set();
  let chunkRecords = 0;

  for (const chunk of chunks) {
    if (!safeFilename.test(chunk?.filename || "") || filenames.has(chunk.filename)) {
      throw new Error("词典资源清单包含无效或重复的分片文件名。");
    }
    if (!Number.isInteger(chunk.recordCount) || chunk.recordCount < 0) {
      throw new Error(`词典分片 ${chunk.filename} 的记录数无效。`);
    }
    if (!Number.isInteger(chunk.sizeBytes) || chunk.sizeBytes <= 0) {
      throw new Error(`词典分片 ${chunk.filename} 的大小无效。`);
    }
    filenames.add(chunk.filename);
    chunkRecords += chunk.recordCount;
  }

  if (chunkRecords !== ecdict.totalRecords) {
    throw new Error("词典资源清单中的分片记录数之和与总记录数不一致。");
  }

  if (!safeFilename.test(manifest.lemma?.filename || "")) {
    throw new Error("词典资源清单中的 lemma 文件名无效。");
  }
  if (!Number.isInteger(manifest.lemma?.sizeBytes) || manifest.lemma.sizeBytes <= 0) {
    throw new Error("词典资源清单中的 lemma 文件大小无效。");
  }

  return manifest;
}

async function fetchDictionaryManifest(signal) {
  const requestedUrl = new URL(DICTIONARY_MANIFEST_PATH, document.baseURI);
  let response;

  try {
    response = await fetch(requestedUrl, { cache: "no-store", signal });
  } catch (error) {
    if (signal?.aborted || isDictionaryAbortError(error)) {
      throw createDictionaryAbortError();
    }
    throw new Error(`资源清单下载失败：${error.message || "网络连接中断"}`);
  }

  if (!response.ok) {
    throw new Error(`资源清单下载失败（HTTP ${response.status}）。`);
  }

  throwIfDictionaryTaskAborted(signal);
  let manifest;
  try {
    manifest = await response.json();
  } catch (error) {
    if (signal?.aborted || isDictionaryAbortError(error)) {
      throw createDictionaryAbortError();
    }
    throw new Error(`资源清单解析失败：${error.message || "不是有效的 JSON"}`);
  }
  throwIfDictionaryTaskAborted(signal);

  return {
    manifest: validateDictionaryManifest(manifest),
    resourceBaseUrl: new URL("./", response.url || requestedUrl.href)
  };
}

async function fetchDictionaryResource(url, label, signal) {
  let response;

  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted || isDictionaryAbortError(error)) {
      throw createDictionaryAbortError();
    }
    throw new Error(`${label}下载失败：${error.message || "网络连接中断"}`);
  }

  if (!response.ok) {
    throw new Error(`${label}下载失败（HTTP ${response.status}）。`);
  }
  if (!response.body) {
    throw new Error(`${label}下载失败：浏览器没有提供响应数据。`);
  }

  return response;
}

async function downloadDictionaryChunkBlob(response, chunk, onProgress, signal) {
  const reader = response.body.getReader();
  const parts = [];
  let bytesRead = 0;

  try {
    while (true) {
      throwIfDictionaryTaskAborted(signal);
      const { value, done } = await reader.read();
      throwIfDictionaryTaskAborted(signal);
      if (done) break;

      parts.push(value);
      bytesRead += value.byteLength;
      onProgress?.(bytesRead);
    }
  } catch (error) {
    try { await reader.cancel(); } catch {}
    if (signal?.aborted || isDictionaryAbortError(error)) {
      throw createDictionaryAbortError();
    }
    throw new Error(`${chunk.filename} 下载中断：${error.message || "网络连接中断"}`);
  }

  if (bytesRead !== chunk.sizeBytes) {
    throw new Error(
      `${chunk.filename} 大小校验失败：应为 ${chunk.sizeBytes.toLocaleString()} bytes，` +
      `实际 ${bytesRead.toLocaleString()} bytes。`
    );
  }

  return new Blob(parts, { type: "text/csv" });
}

async function rollbackAutomaticECDICTChunk(blob, headers, recordCount) {
  await importECDICTReadableStream(blob.stream(), {
    expectedHeader: headers,
    expectedRecordCount: recordCount,
    batchWriter: deleteECDICTBatch
  });
}

function createAutomaticProgress(manifest, needsECDICT, needsLemma) {
  const ecdictBytes = needsECDICT
    ? manifest.ecdict.chunks.reduce((sum, chunk) => sum + chunk.sizeBytes, 0)
    : 0;
  const lemmaBytes = needsLemma ? manifest.lemma.sizeBytes : 0;

  return {
    totalBytes: ecdictBytes + lemmaBytes,
    completedBytes: 0
  };
}

function updateAutomaticProgress(progress, currentBytes, label, extra = "") {
  const processedBytes = Math.min(
    progress.totalBytes,
    progress.completedBytes + Math.max(0, currentBytes)
  );
  const percent = progress.totalBytes > 0
    ? Math.min(99, Math.floor(processedBytes / progress.totalBytes * 100))
    : 0;
  const suffix = extra ? ` · ${extra}` : "";

  setDictionarySetupState(
    "initializing",
    "正在准备离线词典…",
    `${label} · ${percent}% · ${formatBytes(processedBytes)} / ${formatBytes(progress.totalBytes)}${suffix}`,
    { progress: percent }
  );
}

function finishAutomaticProgressResource(progress, sizeBytes) {
  progress.completedBytes = Math.min(
    progress.totalBytes,
    progress.completedBytes + sizeBytes
  );
}

async function importAutomaticECDICT(manifest, resourceBaseUrl, progress, signal) {
  const status = document.getElementById("dictImportStatus");
  const chunks = manifest.ecdict.chunks;
  const sourceSize = chunks.reduce((sum, chunk) => sum + chunk.sizeBytes, 0);
  let expectedHeader = null;
  const checkpointMeta = await getECDICTMetaValues(ECDICT_AUTO_CHECKPOINT_KEYS);
  const checkpointChunks = Number(checkpointMeta[ECDICT_AUTO_CHUNKS_META]);
  const checkpointRecords = Number(checkpointMeta[ECDICT_AUTO_RECORDS_META]);
  const checkpointShapeValid =
    checkpointMeta[ECDICT_AUTO_VERSION_META] === manifest.dictionaryVersion &&
    Number.isInteger(checkpointChunks) &&
    checkpointChunks >= 0 &&
    checkpointChunks <= chunks.length &&
    Number.isInteger(checkpointRecords) &&
    checkpointRecords >= 0;
  const expectedCheckpointRecords = checkpointShapeValid
    ? chunks
        .slice(0, checkpointChunks)
        .reduce((sum, chunk) => sum + chunk.recordCount, 0)
    : -1;
  const actualEntries = await countECDICTStore("entries");
  const checkpointValid =
    checkpointShapeValid &&
    checkpointRecords === expectedCheckpointRecords &&
    actualEntries === expectedCheckpointRecords;

  let startIndex = 0;
  let importedTotal = 0;

  if (checkpointValid) {
    startIndex = checkpointChunks;
    importedTotal = checkpointRecords;
    progress.completedBytes = Math.min(
      progress.totalBytes,
      progress.completedBytes + chunks
        .slice(0, startIndex)
        .reduce((sum, chunk) => sum + chunk.sizeBytes, 0)
    );
    await setECDICTMetaValues({ ready: false, count: 0 });

    if (startIndex > 0) {
      status.textContent =
        `ECDICT：已恢复前 ${startIndex} 个分片，共 ${importedTotal.toLocaleString()} 条`;
    }
  } else {
    throwIfDictionaryTaskAborted(signal);
    await clearECDICTEntries();
    await setECDICTMetaValues({
      ready: false,
      count: 0,
      [ECDICT_AUTO_VERSION_META]: manifest.dictionaryVersion,
      [ECDICT_AUTO_CHUNKS_META]: 0,
      [ECDICT_AUTO_RECORDS_META]: 0
    });
  }

  for (let index = startIndex; index < chunks.length; index++) {
    throwIfDictionaryTaskAborted(signal);
    const chunk = chunks[index];
    const label = `第 ${index + 1} / ${chunks.length} 个词典分片`;
    status.textContent = `ECDICT：正在处理 ${label}`;
    updateAutomaticProgress(progress, 0, label);

    const response = await fetchDictionaryResource(
      new URL(chunk.filename, resourceBaseUrl),
      `词典分片 ${index + 1} / ${chunks.length} `,
      signal
    );

    const chunkBlob = await downloadDictionaryChunkBlob(response, chunk, bytesRead => {
      status.textContent = `ECDICT：${label} · 正在下载`;
      updateAutomaticProgress(
        progress,
        Math.min(bytesRead, chunk.sizeBytes),
        label,
        "正在下载"
      );
    }, signal);

    status.textContent = `ECDICT：${label} · 正在校验`;
    const validation = await importECDICTReadableStream(chunkBlob.stream(), {
      expectedHeader,
      expectedRecordCount: chunk.recordCount,
      validateOnly: true,
      signal
    });

    if (validation.bytesRead !== chunk.sizeBytes) {
      throw new Error(
        `${chunk.filename} 大小校验失败：应为 ${chunk.sizeBytes.toLocaleString()} bytes，` +
        `实际 ${validation.bytesRead.toLocaleString()} bytes。`
      );
    }

    if (validation.imported !== chunk.recordCount) {
      throw new Error(
        `${chunk.filename} 有效记录数校验失败：应为 ${chunk.recordCount.toLocaleString()} 条，` +
        `实际读取 ${validation.imported.toLocaleString()} 条。`
      );
    }

    if (!expectedHeader) expectedHeader = validation.headers;

    const nextImportedTotal = importedTotal + validation.imported;
    let currentChunkWriteStarted = false;

    try {
      const result = await importECDICTReadableStream(chunkBlob.stream(), {
        expectedHeader,
        expectedRecordCount: chunk.recordCount,
        signal,
        batchWriter: async batch => {
          currentChunkWriteStarted = true;
          await writeECDICTBatch(batch);
        },
        onProgress: ({ imported }) => {
          status.textContent =
            `ECDICT：${label} · 已写入 ${imported.toLocaleString()} 条`;
          updateAutomaticProgress(
            progress,
            chunk.sizeBytes,
            label,
            `正在写入 ${imported.toLocaleString()} 条`
          );
        }
      });

      if (result.bytesRead !== chunk.sizeBytes || result.imported !== chunk.recordCount) {
        throw new Error(`${chunk.filename} 写入后的分片校验失败。`);
      }

      const actualCount = await countECDICTStore("entries");
      if (actualCount !== nextImportedTotal) {
        throw new Error(
          `${chunk.filename} 写入校验失败：累计应为 ${nextImportedTotal.toLocaleString()} 条，` +
          `IndexedDB 中实际有 ${actualCount.toLocaleString()} 条。`
        );
      }

      await setECDICTMetaValues({
        [ECDICT_AUTO_VERSION_META]: manifest.dictionaryVersion,
        [ECDICT_AUTO_CHUNKS_META]: index + 1,
        [ECDICT_AUTO_RECORDS_META]: nextImportedTotal
      });
    } catch (error) {
      if (!currentChunkWriteStarted) {
        if (isDictionaryAbortError(error) || signal?.aborted) {
          throw createDictionaryAbortError();
        }
        throw error;
      }

      try {
        await rollbackAutomaticECDICTChunk(
          chunkBlob,
          expectedHeader,
          chunk.recordCount
        );

        const restoredCount = await countECDICTStore("entries");
        if (restoredCount !== importedTotal) {
          throw new Error(
            `回滚后应保留 ${importedTotal.toLocaleString()} 条，` +
            `实际有 ${restoredCount.toLocaleString()} 条。`
          );
        }
      } catch (rollbackError) {
        throw new Error(
          `${chunk.filename} 写入 IndexedDB 失败：${error.message || "写入事务失败"} ` +
          `当前分片回滚失败：${rollbackError.message || "未知错误"}`
        );
      }

      if (isDictionaryAbortError(error) || signal?.aborted) {
        throw createDictionaryAbortError();
      }

      throw new Error(
        `${chunk.filename} 写入 IndexedDB 失败：${error.message || "写入事务失败"} ` +
        "当前分片已移除，之前完成的分片仍然保留。"
      );
    }

    importedTotal = nextImportedTotal;
    finishAutomaticProgressResource(progress, chunk.sizeBytes);
  }

  throwIfDictionaryTaskAborted(signal);

  if (importedTotal !== manifest.ecdict.totalRecords) {
    throw new Error(
      `ECDICT 总记录数校验失败：应为 ${manifest.ecdict.totalRecords.toLocaleString()} 条，` +
      `实际导入 ${importedTotal.toLocaleString()} 条。`
    );
  }

  const actualCount = await countECDICTStore("entries");
  if (actualCount !== manifest.ecdict.totalRecords) {
    throw new Error(
      `IndexedDB ECDICT 校验失败：应为 ${manifest.ecdict.totalRecords.toLocaleString()} 条，` +
      `实际 ${actualCount.toLocaleString()} 条。`
    );
  }

  await setECDICTMetaValues(
    {
      ready: true,
      count: actualCount,
      dictionaryVersion: manifest.dictionaryVersion,
      importedAt: new Date().toISOString(),
      source: "web-auto",
      filename: "manifest.json",
      source_file_size: sourceSize
    },
    ECDICT_AUTO_CHECKPOINT_KEYS
  );

  status.textContent = `✅ ECDICT 已就绪：${actualCount.toLocaleString()} 条`;
}

async function importAutomaticLemma(manifest, resourceBaseUrl, progress, signal) {
  const status = document.getElementById("lemmaImportStatus");
  const label = "正在下载并导入 Lemma";

  throwIfDictionaryTaskAborted(signal);
  await setECDICTMetaValues({ lemma_ready: false, lemma_count: 0 });
  await clearLemmaEntries();
  status.textContent = "Lemma：正在自动恢复";
  updateAutomaticProgress(progress, 0, label);

  const response = await fetchDictionaryResource(
    new URL(manifest.lemma.filename, resourceBaseUrl),
    "Lemma ",
    signal
  );
  const result = await importLemmaReadableStream(response.body, {
    signal,
    onProgress: ({ bytesRead, imported }) => {
      status.textContent = `Lemma：正在导入（约 ${imported.toLocaleString()} 条映射）`;
      updateAutomaticProgress(
        progress,
        Math.min(bytesRead, manifest.lemma.sizeBytes),
        label,
        `约 ${imported.toLocaleString()} 条映射`
      );
    }
  });

  throwIfDictionaryTaskAborted(signal);

  if (result.bytesRead !== manifest.lemma.sizeBytes) {
    throw new Error(
      `Lemma 大小校验失败：应为 ${manifest.lemma.sizeBytes.toLocaleString()} bytes，` +
      `实际 ${result.bytesRead.toLocaleString()} bytes。`
    );
  }
  finishAutomaticProgressResource(progress, manifest.lemma.sizeBytes);

  const actualCount = await countECDICTStore("lemmas");
  if (actualCount <= 0) throw new Error("Lemma 导入完成后没有可用的词形映射。");

  await setECDICTMetaValues({
    lemma_ready: true,
    lemma_count: actualCount,
    lemma_dictionaryVersion: manifest.dictionaryVersion,
    lemma_importedAt: new Date().toISOString(),
    lemma_source: "web-auto",
    lemma_filename: manifest.lemma.filename,
    lemma_source_file_size: manifest.lemma.sizeBytes
  });

  status.textContent = `✅ Lemma 已就绪：${actualCount.toLocaleString()} 条映射`;
}

async function requestPersistentStorageBestEffort() {
  if (!navigator.storage) return false;

  try {
    const alreadyPersistent = typeof navigator.storage.persisted === "function"
      ? await navigator.storage.persisted()
      : false;
    if (alreadyPersistent) return true;

    return typeof navigator.storage.persist === "function"
      ? Boolean(await navigator.storage.persist())
      : false;
  } catch (error) {
    console.warn("Persistent storage request was not available:", error);
    return false;
  }
}

function describeDictionarySetupError(error) {
  if (error?.name === "QuotaExceededError") {
    return "浏览器分配给本站的存储空间不足。请释放空间后重试，或使用手动导入作为备用方案。";
  }
  return error?.message || "发生未知错误。";
}

async function runAutomaticDictionarySetup(signal) {
  if (!("indexedDB" in window)) {
    throw new Error("当前浏览器不支持 IndexedDB，无法保存离线词典。");
  }

  throwIfDictionaryTaskAborted(signal);
  const initialIntegrity = await inspectDictionaryIntegrity();
  dictionaryIntegritySnapshot = initialIntegrity;
  renderDictionaryIntegrity(initialIntegrity);

  if (initialIntegrity.ecdict.complete && initialIntegrity.lemma.complete) {
    markDictionaryReadyLocally();
    setDictionarySetupState(
      "ready",
      "离线词典已就绪",
      "已检测到完整的本地词典，本次没有下载任何词典资源。",
      { showCancel: false, showManual: false, hideProgress: true }
    );
    await requestPersistentStorageBestEffort();
    return initialIntegrity;
  }

  throwIfDictionaryTaskAborted(signal);
  setDictionarySetupState(
    "initializing",
    "正在准备离线词典…",
    "首次使用需要下载约 68 MB，完成后将保存在本机。正在获取资源清单…",
    { progress: 0 }
  );

  const { manifest, resourceBaseUrl } = await fetchDictionaryManifest(signal);
  const needsECDICT = !initialIntegrity.ecdict.complete;
  const needsLemma = !initialIntegrity.lemma.complete;
  const progress = createAutomaticProgress(manifest, needsECDICT, needsLemma);

  if (needsECDICT) {
    await importAutomaticECDICT(manifest, resourceBaseUrl, progress, signal);
  }
  if (needsLemma) {
    await importAutomaticLemma(manifest, resourceBaseUrl, progress, signal);
  }

  throwIfDictionaryTaskAborted(signal);
  const finalIntegrity = await inspectDictionaryIntegrity();
  dictionaryIntegritySnapshot = finalIntegrity;
  renderDictionaryIntegrity(finalIntegrity);
  if (!finalIntegrity.ecdict.complete || !finalIntegrity.lemma.complete) {
    throw new Error("自动恢复结束后，本地词典完整性校验没有通过。");
  }

  markDictionaryReadyLocally();
  setDictionarySetupState(
    "ready",
    "离线词典已就绪",
    `ECDICT ${finalIntegrity.ecdict.actualCount.toLocaleString()} 条 · ` +
      `Lemma ${finalIntegrity.lemma.actualCount.toLocaleString()} 条映射。日常查询无需联网。`,
    { progress: 100, showCancel: false, showManual: false }
  );
  await requestPersistentStorageBestEffort();
  return finalIntegrity;
}

function initializeDictionaryOnStartup() {
  if (dictionaryStartupCheckPromise) return dictionaryStartupCheckPromise;

  setDictionarySetupState(
    "optional",
    "在线词典已可使用",
    "完整离线词典是可选项；已安装时会在后台读取其状态。",
    { showCancel: false, showManual: false, showPrepare: true, hideProgress: true }
  );

  dictionaryStartupCheckPromise = hasExistingECDICTDatabase()
    .then(databasePresent => {
      if (databasePresent !== true) {
        return createMissingLegacyDictionaryIntegrity(databasePresent === null ? null : false);
      }
      return inspectDictionaryIntegrity();
    })
    .then(async integrity => {
      dictionaryIntegritySnapshot = integrity;
      renderDictionaryIntegrity(integrity);

      if (dictionaryTaskState !== "idle") return integrity;

      if (integrity.ecdict.complete && integrity.lemma.complete) {
        markDictionaryReadyLocally();
        setDictionarySetupState(
          "ready",
          "离线词典已就绪",
          `ECDICT ${integrity.ecdict.actualCount.toLocaleString()} 条 · ` +
            `Lemma ${integrity.lemma.actualCount.toLocaleString()} 条映射。日常查询无需联网。`,
          { showCancel: false, showManual: false, hideProgress: true }
        );
        await requestPersistentStorageBestEffort();
      } else {
        showDictionaryNeedsPreparation(integrity);
      }

      return integrity;
    })
    .catch(error => {
      console.error("Dictionary startup check failed:", error);
      setDictionarySetupState(
        "error",
        "无法检查离线词典",
        describeDictionarySetupError(error),
        { showManual: true, showPrepare: true, hideProgress: true }
      );
    })
    .finally(() => {
      dictionaryStartupCheckPromise = null;
    });

  return dictionaryStartupCheckPromise;
}

function startAutomaticDictionarySetup() {
  if (dictionaryTaskState === "auto-loading" && dictionaryInitializationPromise) {
    return dictionaryInitializationPromise;
  }

  if (dictionaryTaskState !== "idle") {
    setDictionarySetupState(
      "initializing",
      "词库任务正在进行…",
      "请等待当前手动导入安全结束后再开始自动加载。",
      { showCancel: false, showManual: false, hideProgress: true }
    );
    return Promise.resolve(null);
  }

  setDictionaryGuideVisible(false);
  dictionaryTaskState = "auto-loading";
  dictionaryAutoAbortController = new AbortController();
  const signal = dictionaryAutoAbortController.signal;

  dictionaryInitializationPromise = runAutomaticDictionarySetup(signal)
    .catch(async error => {
      try {
        const integrity = await inspectDictionaryIntegrity();
        dictionaryIntegritySnapshot = integrity;
        renderDictionaryIntegrity(integrity);
      } catch {}

      if (isDictionaryAbortError(error)) {
        setDictionarySetupState(
          "paused",
          "加载已暂停，可稍后继续",
          "已完成的部分保留在本机，可从上次中断处继续。",
          {
            showRetry: true,
            showCancel: false,
            showManual: true,
            hideProgress: true
          }
        );
        return null;
      }

      console.error("Automatic dictionary setup failed:", error);
      setDictionarySetupState(
        "error",
        "离线词典准备失败",
        `${describeDictionarySetupError(error)} 已完成的分片仍会保留。`,
        {
          showRetry: true,
          showCancel: false,
          showManual: true,
          hideProgress: true
        }
      );
      return null;
    })
    .finally(() => {
      dictionaryTaskState = "idle";
      dictionaryAutoAbortController = null;
      dictionaryInitializationPromise = null;
      const retryButton = document.getElementById("dictionaryRetryButton");
      const cancelButton = document.getElementById("dictionaryCancelButton");
      if (retryButton) retryButton.disabled = false;
      if (cancelButton) cancelButton.disabled = true;
    });

  return dictionaryInitializationPromise;
}

async function cancelAutomaticDictionarySetup() {
  if (dictionaryTaskState !== "auto-loading" || !dictionaryInitializationPromise) return;

  dictionaryAutoAbortController?.abort();
  setDictionarySetupState(
    "initializing",
    "正在安全暂停词库加载…",
    "正在结束当前请求或回滚尚未完成的分片，请稍候。",
    { showCancel: false, showManual: false, hideProgress: true }
  );
  await dictionaryInitializationPromise;
}

function retryAutomaticDictionarySetup() {
  return startAutomaticDictionarySetup();
}

async function runManualDictionaryTask(task) {
  if (dictionaryTaskState === "auto-loading") {
    await cancelAutomaticDictionarySetup();
  }

  if (dictionaryTaskState !== "idle") {
    throw new Error("另一个词库任务正在进行，请稍后再试。");
  }

  dictionaryTaskState = "manual-importing";
  try {
    return await task();
  } finally {
    dictionaryTaskState = "idle";
  }
}

document.getElementById("dictFileInput").addEventListener(
  "change",
  async function(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      await runManualDictionaryTask(() => importECDICTCsv(file));
      await refreshDictionaryStatus({ forceGuide: true, manual: true });
    } catch (error) {
      console.error(error);
      document.getElementById("dictImportStatus").textContent =
        "❌ 导入失败：" + (error.message || "未知错误");
      setDictionarySetupState(
        "error",
        "ECDICT 手动导入失败",
        error.message || "未知错误",
        { showRetry: true, showManual: true, hideProgress: true }
      );
    } finally {
      event.target.value = "";
    }
  }
);


/* =========================
   自动生词本
   ========================= */

const LAST_BACKUP_KEY = "EnglishReaderV052LastBackup";
const BACKUP_DISMISS_KEY = "EnglishReaderV052BackupDismiss";


// Raw map access is retained only for the V0.5.x legacy backup format. Modern
// Query History and its one-time local migration use data-layer boundaries.
function getCompatibilityQueryEventsMap() {
  return window.LingoFlowLocalData.QueryData.getEvents();
}

function setCompatibilityQueryEventsMap(data) {
  window.LingoFlowLocalData.QueryData.setEvents(data);
}

function getCompatibilityHistoryBaselinesMap() {
  return window.LingoFlowLocalData.QueryData.getHistoryBaselines();
}

function setCompatibilityHistoryBaselinesMap(data) {
  window.LingoFlowLocalData.QueryData.setHistoryBaselines(data);
}

function getQueryEventRepository() {
  return window.LingoFlowQueryEventRepository;
}

function getHistoryBaselineRepository() {
  return window.LingoFlowHistoryBaselineRepository;
}

function getQueryHistoryProjector() {
  return window.LingoFlowQueryHistoryProjector;
}

function getQueryHistoryMigrationCoordinator() {
  return window.LingoFlowQueryHistoryMigrationCoordinator;
}

function ensureHistoryMigration(options = {}) {
  const coordinator = getQueryHistoryMigrationCoordinator();
  if (!coordinator || typeof coordinator.ensureCompleted !== "function") return false;
  return coordinator.ensureCompleted(options)?.status === "completed";
}

function rebuildVocabFromMergeData() {
  const queryEvents = getQueryEventRepository().list();
  const historyBaselines = getHistoryBaselineRepository().list();
  const rebuilt = getQueryHistoryProjector().project(queryEvents, historyBaselines);
  setVocabData(rebuilt);
  return rebuilt;
}

function mergeUniqueMaps(current, incoming) {
  return { ...(current || {}), ...(incoming || {}) };
}

function normalizePhraseText(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function simpleStableHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function convertLegacyBackupToBaseline(data, file) {
  if (!data?.vocab || !Object.keys(data.vocab).length) return {};

  const vocabEntries = Object.entries(data.vocab)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, item]) => [
      key,
      Number(item?.count || 0),
      Number(item?.articleCount || 0),
      Number(item?.searchCount || 0),
      item?.firstSeen || "",
      item?.lastSeen || ""
    ]);

  const signatureSource = JSON.stringify({
    createdAt: data.createdAt || "",
    vocab: vocabEntries
  });

  const stableId = `legacy-import:${simpleStableHash(signatureSource)}`;

  return {
    [stableId]: {
      id: stableId,
      createdAt: data.createdAt || new Date(file.lastModified || Date.now()).toISOString(),
      deviceId: "legacy-import",
      records: data.vocab
    }
  };
}

let currentLookupState = {
  word: "",
  result: null,
  sentence: "",
  source: ""
};

function getVocabData() {
  return window.LingoFlowLocalData.QueryData.getVocab();
}

function setVocabData(data) {
  window.LingoFlowLocalData.QueryData.setVocab(data);
  updateVocabBadges();
}

function getLegacyFavoriteBackup() {
  const backup = window.LingoFlowLegacyFavoriteBackup;
  if (!backup) throw new Error("Legacy Favorite backup adapter is unavailable.");
  return backup;
}

function addToVocab(word, result, sourceType = "article", learning) {
  if (!word) return;

  if (!ensureHistoryMigration({ completeEmptyBoundary: true })) {
    const error = new Error("Query History migration prerequisite could not be completed.");
    error.code = "query-history-migration-prerequisite-failed";
    throw error;
  }

  // A broken fact namespace must stop the query before a new immutable fact is
  // appended. Repository.append() strictly rechecks QueryEvent storage itself;
  // this preflight also protects the independent Baseline namespace.
  getQueryEventRepository().list();
  getHistoryBaselineRepository().list();
  const event = getQueryEventRepository().append(word, result, sourceType, learning);
  rebuildVocabFromMergeData();
  if (!document.getElementById("learningHome").hidden) void refreshHomeReview();
  return event;
}

function updateVocabBadges() {
  const historyCount = Object.keys(getVocabData()).length;
  const favoriteCount = window.LingoFlowFavoriteRepository.count();

  const a = document.getElementById("vocabCountBadge");
  const b = document.getElementById("vocabCountBadgeToolbar");
  const c = document.getElementById("favoriteCountBadge");
  const d = document.getElementById("favoriteCountBadgeToolbar");

  if (a) a.textContent = historyCount ? `(${historyCount})` : "";
  if (b) b.textContent = historyCount ? `(${historyCount})` : "";
  if (c) c.textContent = favoriteCount ? `(${favoriteCount})` : "";
  if (d) d.textContent = favoriteCount ? `(${favoriteCount})` : "";
}

function openVocabBook() {
  if (!document.getElementById("learningArchive").hidden) void selectJournal("review");
  renderVocabBook();
  openModal("vocabModal", { initialFocus: "#vocabFilterInput" });
}

function setVocabSortMode(sortMode) {
  const select = document.getElementById("vocabSortSelect");
  if (!select || !["recent", "high"].includes(sortMode)) return;
  select.value = sortMode;
  renderVocabBook();
}

function renderVocabBook() {
  closeContextualPopovers();
  const box = document.getElementById("vocabList");
  const filter = (document.getElementById("vocabFilterInput")?.value || "")
    .trim().toLowerCase();

  const sortMode = document.getElementById("vocabSortSelect")?.value || "recent";
  const inJournal = box.closest("#edCollection");
  const allData = Object.values(inJournal && journalQueries ? journalQueries() : getVocabData());

  document.querySelectorAll("[data-history-view]").forEach(button => {
    const selected = button.dataset.historyView === sortMode;
    button.classList.toggle("isActive", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  const summary = document.getElementById("vocabSummary");
  if (summary) {
    const lookupCount = allData.reduce((total, item) => total + Number(item.count || 0), 0);
    summary.textContent = allData.length
      ? `${allData.length} 个词 · 共查询 ${lookupCount} 次`
      : "从一次查询开始，慢慢看见自己的阅读轨迹。";
  }

  let data = allData
    .filter(item => {
      if (!filter) return true;
      return (item.word || "").toLowerCase().includes(filter) ||
             (item.meaning || "").toLowerCase().includes(filter);
    });

  if (sortMode === "high") {
    data.sort((a, b) =>
      Number(b.count || 0) - Number(a.count || 0) ||
      new Date(b.lastSeen || 0) - new Date(a.lastSeen || 0)
    );
  } else if (sortMode === "earliest") {
    data.sort((a, b) => new Date(a.firstSeen || 0) - new Date(b.firstSeen || 0));
  } else if (sortMode === "az") {
    data.sort((a, b) => String(a.word || "").localeCompare(String(b.word || "")));
  } else {
    data.sort((a, b) => new Date(b.lastSeen || 0) - new Date(a.lastSeen || 0));
  }

  if (!data.length) {
    box.innerHTML = allData.length
      ? '<div class="collectionEmpty"><strong>没有找到匹配的查询记录。</strong><span>换一个词试试。</span></div>'
      : '<div class="collectionEmpty"><strong>还没有查询过单词。</strong><span>阅读时点过的词会在这里留下记录。</span><button class="secondary" type="button" onclick="openHomeLookup()">去查一个词</button></div>';
    return;
  }

  // One read per render, using the same identity as findByContent.
  const repository = getFavoriteRepository();
  const savedWords = new Set(repository.list().filter(f => f.type === "word")
    .map(f => repository.normalizeContentText(f.text)));
  box.innerHTML = data.map((item, index) => {
    const word = item.word || "";
    const lookupCount = Number(item.count || 0);
    const normalizedWord = normalizeWord(word);
    const alreadyFavorited = Boolean(
      normalizedWord && savedWords.has(repository.normalizeContentText(normalizedWord))
    );

    return `
      <div class="vocabItem ${lookupCount > 1 ? "repeated" : ""}">
        <div class="historyItemMain">
          <div class="historyWordRow">
            <div class="vocabWord">${escapeHtml(word)}</div>
            ${inJournal ? profileButton("word",word,word) : ""}
            ${item.phonetic ? `<span class="historyPhonetic">${escapeHtml(displayPhonetic(word, item.phonetic))}</span>` : ""}
          </div>
          ${item.meaning
            ? `<div class="vocabMeaning historyMeaning" data-history-meaning-index="${index}"></div>`
            : ""}
          <div class="historyMetaRow">
            ${item.pos ? `<span>${escapeHtml(item.pos)}</span>` : ""}
            <span>最近查询 ${formatLearningDate(item.lastSeen)}</span>
          </div>
        </div>

        <div class="historyItemAside">
          <span class="historyLookupCount">查过 ${lookupCount} 次</span>
          <div class="historyItemActions">
            <button type="button"
                    class="secondary compactButton dictionaryFavoriteButton historyFavoriteButton ${alreadyFavorited ? 'favoriteCardActive' : ''}"
                    aria-pressed="${alreadyFavorited ? 'true' : 'false'}"
                    aria-label="${alreadyFavorited ? `${escapeHtml(word)} 已收藏` : `收藏 ${escapeHtml(word)}`}"
                    onclick="favoriteHistoryWord('${escapeJs(word)}', this)"
                    ${alreadyFavorited ? "disabled" : ""}>
              ${alreadyFavorited ? "★ 已收藏" : "☆ 收藏"}
            </button>
            <button class="quietIconButton historySpeakButton"
                    onclick="speakHistoryWord('${escapeJs(word)}', this)"
                    aria-label="朗读 ${escapeHtml(word)}" title="朗读 ${escapeHtml(word)}">
              ${learningIconMarkup("speaker")}
            </button>
            <details class="itemMore historyItemMore"
                     ontoggle="handleContextualPopoverToggle(event)">
              <summary aria-label="更多关于 ${escapeHtml(word)} 的操作">${learningIconMarkup("more")}</summary>
              <div class="itemMoreMenu">
                <button class="removeTiny" onclick="removeVocabWord('${escapeJs(word)}')">删除记录</button>
              </div>
            </details>
          </div>
        </div>
      </div>
    `;
  }).join("");

  data.forEach((item, index) => {
    if (!item.meaning) return;
    renderDictionaryText(
      box.querySelector(`[data-history-meaning-index="${index}"]`),
      item.meaning
    );
  });
}

async function favoriteHistoryWord(word, button = null) {
  const text = normalizeWord(word);
  if (!text) return null;

  const existing = findActiveFavorites("word", text);
  if (existing.length) return existing[0];

  const historyItem = Object.values(getVocabData()).find(item => (
    normalizeWord(item?.word || "") === text
  ));
  if (!historyItem) return null;

  if (button) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = "收藏中…";
  }

  try {
    // History can contain a reading-specific gloss. Resolve the general entry
    // without appending another query or sending the sentence to the provider.
    const latest = getQueryEventRepository().list()
      .filter(event => event.word === text)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id))[0];
    // The aggregate can retain an earlier meaning after a later lookup missed.
    let entry = latest ?? historyItem;
    let context = "";
    const origin = { kind: "query-history" };
    if (latest?.source === "article" && (latest.readerContext || latest.learningOwner)) {
      const epoch = learningIdentityEpoch;
      const outcome = await window.LingoFlowDictionaryLookupService.lookup({ word: text });
      const scope = await readLearningScope();
      if (epoch !== learningIdentityEpoch) {
        renderVocabBook();
        return null;
      }
      const matches = findActiveFavorites("word", text);
      if (matches.length) return matches[0];
      entry = outcome.status === "found" ? toLegacyLookupResult(outcome) : null;
      if (scope?.includeWorkspace && latest.learningOwner === scope.owner && latest.readerContext) {
        context = latest.readerContext.sentence;
        origin.articleId = latest.readerContext.articleId;
        origin.articleTitleSnapshot = latest.readerContext.title;
      }
    }
    const favorite = requireFavoriteMutation(
      await createReadingFavorite({
        type: "word",
        text,
        displayText: historyItem.word || word,
        phonetic: entry?.phonetic || "",
        partOfSpeech: entry?.pos || "",
        meaning: entry?.meaning || "",
        context,
        note: "",
        tags: [],
        origin
      }),
      "create"
    );
    refreshFavoriteUi();
    renderVocabBook();
    return favorite;
  } catch (error) {
    if (button?.isConnected) {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = "☆ 收藏";
    }
    throw error;
  }
}

function removeVocabWord(word) {
  if (typeof word !== "string" || !word) return;

  try {
    // Preflight both strict stores before the first destructive write.
    getQueryEventRepository().list();
    getHistoryBaselineRepository().list();
    getQueryEventRepository().removeByWord(word);
    getHistoryBaselineRepository().removeRecordsByWord(word);
    rebuildVocabFromMergeData();
    renderVocabBook();
  } catch (error) {
    // The two namespaces are independently atomic. If the second operation
    // fails, refresh from the facts that actually remain without hiding the
    // original failure.
    try {
      rebuildVocabFromMergeData();
      renderVocabBook();
    } catch {
      // A strict read failure must leave the existing derived view untouched.
    }
    throw error;
  }
}

function clearVocabBook() {
  if (!confirm("确定清空全部查询记录吗？收藏内容不会被删除。")) return;
  try {
    getQueryEventRepository().list();
    getHistoryBaselineRepository().list();
    getQueryEventRepository().clear();
    getHistoryBaselineRepository().clear();
    rebuildVocabFromMergeData();
    renderVocabBook();
  } catch (error) {
    try {
      rebuildVocabFromMergeData();
      renderVocabBook();
    } catch {
      // Preserve the last usable Vocab view when facts cannot be read safely.
    }
    throw error;
  }
}

function exportVocabCSV() {
  const items = Object.values(getVocabData());

  if (!items.length) {
    alert("查询记录还是空的。");
    return;
  }

  const rows = [
    ["word", "phonetic", "pos", "meaning", "count", "article_count", "search_count", "first_seen", "last_seen"]
  ];

  for (const item of items) {
    rows.push([
      item.word || "",
      item.phonetic || "",
      item.pos || "",
      item.meaning || "",
      item.count || 0,
      item.articleCount || 0,
      item.searchCount || 0,
      item.firstSeen || "",
      item.lastSeen || ""
    ]);
  }

  const csv = "\uFEFF" + rows.map(row =>
    row.map(csvEscape).join(",")
  ).join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "english-reader-query-history.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function formatLearningDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  });
}

function csvEscape(value) {
  const text = String(value ?? "");
  return '"' + text.replace(/"/g, '""') + '"';
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function learningIconMarkup(name) {
  return `<svg class="learningIcon" aria-hidden="true" focusable="false"><use href="#learningIcon-${name}"/></svg>`;
}

function escapeJs(text) {
  return String(text ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* =========================
   手动收藏
   ========================= */

function getFavoriteLookupText(word, result) {
  return normalizeWord(result?.baseWord || word);
}

function getFavoriteRepository() {
  return window.LingoFlowFavoriteRepository;
}

// Favorite records can be uploaded whole. Keep private excerpts out of that payload,
// including when a user later enables sync or edits the favorite.
function localExcerptKey(owner,id) {
  return "LingoFlowPrivateExcerpt:v1:" + owner + ":" + id;
}
function privateExcerpt(id) {
  try { return localStorage.getItem(localExcerptKey(getLearningOwner(),id)) || ""; }
  catch { return ""; }
}
async function createReadingFavorite(input) {
  const owner = getLearningOwner();
  const privateSource = input.origin?.articleId?.startsWith("personal:");
  const safe = privateSource ? {...input, context:"", origin:{kind:input.origin.kind}} : input;
  const result = await getFavoriteAppSync().create(safe);
  if (privateSource && owner && result?.favorite && input.context) {
    try {
      const key = localExcerptKey(owner,result.favorite.id);
      if (!localStorage.getItem(key)) localStorage.setItem(key,input.context);
    } catch { alert("无法在本机保存这条收藏的原句。"); }
  }
  return result;
}

function getFavoriteAppSync() {
  const coordinator = window.LingoFlowFavoriteAppSync;
  if (!coordinator ||
      typeof coordinator.create !== "function" ||
      typeof coordinator.update !== "function" ||
      typeof coordinator.softDelete !== "function" ||
      typeof coordinator.setMastered !== "function") {
    throw new Error("Favorite App Sync boundary 不可用。");
  }
  return coordinator;
}

function requireFavoriteMutation(result, operation) {
  if (!result?.favorite || ![
    "ready",
    "unchanged",
    "local-committed-pending-reconciliation"
  ].includes(result.status)) {
    throw new Error(`Favorite ${operation} 未完成：${result?.reason || result?.status || "unknown"}`);
  }
  return result.favorite;
}

function requireFavoriteLearningMutation(result, operation) {
  if (![
    "ready",
    "unchanged",
    "local-committed-pending-reconciliation"
  ].includes(result?.status)) {
    throw new Error(
      `Favorite Learning ${operation} 未完成：${result?.reason || result?.status || "unknown"}`
    );
  }
  return result.favoriteLearningState || null;
}

function getFavoriteLearningRepository() {
  return window.LingoFlowFavoriteLearningRepository;
}

function findActiveFavorites(type, text) {
  if (!text) return [];
  return getFavoriteRepository().findByContent({ type, text });
}

function getFavoriteOrigin(source) {
  const kind = String(source || "").trim();
  if (!kind) return null;

  const origin = { kind };
  if ((kind === "article" || kind === "article-selection") && activeArticleId) {
    origin.articleId = activeArticleId;
    const articleTitle = String(currentArticle?.title || "").trim();
    if (articleTitle) origin.articleTitleSnapshot = articleTitle;
  }
  return origin;
}

function refreshFavoriteUi() {
  updateVocabBadges();
  updateFavoriteButton();
  if (!document.getElementById("learningHome").hidden) void refreshHomeReview();
}

function getFavoriteStorageBytes() {
  return getFavoriteRepository().getStorageBytes() +
    getFavoriteLearningRepository().getStorageBytes();
}

function isFavorite(word, result) {
  const text = getFavoriteLookupText(word, result);
  return findActiveFavorites("word", text).length > 0;
}

function updateFavoriteButton() {
  const btn = document.getElementById("favoriteCurrentButton");
  if (!btn) return;

  if (!currentLookupState.word) {
    btn.innerHTML = learningIconMarkup("bookmark") + "收藏";
    btn.classList.remove("favoriteCardActive");
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "收藏当前单词");
    btn.disabled = true;
    return;
  }

  btn.disabled = Boolean(currentLookupState.awaitingDictionary);
  setDictionaryFavoriteAction(
    btn,
    currentLookupState.word,
    currentLookupState.result
  );
}

async function saveCurrentFavorite() {
  const { word, result, sentence, source } = currentLookupState;
  if (!word) return;

  const text = getFavoriteLookupText(word, result);
  if (!text) return;

  const existing = findActiveFavorites("word", text);
  if (existing.length) return existing[0];

  const input = {
    type: "word",
    text,
    displayText: word,
    phonetic: result?.phonetic || "",
    partOfSpeech: result?.pos || "",
    meaning: result?.meaning || "",
    context: sentence || "",
    note: "",
    tags: []
  };
  const origin = getFavoriteOrigin(source);
  if (origin) input.origin = origin;

  const favorite = requireFavoriteMutation(
    await createReadingFavorite(input),
    "create"
  );
  refreshFavoriteUi();
  return favorite;
}

function findPhraseFavorite(text) {
  const normalizedText = normalizePhraseText(text);
  return normalizedText ? findActiveFavorites("phrase", normalizedText) : [];
}

async function savePhraseFavorite(snapshot) {
  const text = normalizePhraseText(snapshot?.text || "");
  if (!text) return { saved: false, existed: false, text: "" };

  const matches = findPhraseFavorite(text);
  if (matches.length) {
    return { saved: true, existed: true, text };
  }

  const input = {
    type: "phrase",
    text,
    displayText: text,
    phonetic: "",
    partOfSpeech: "",
    meaning: "",
    context: snapshot?.gloss?.sentence || snapshot?.context || "",
    note: "",
    tags: []
  };
  const origin = getFavoriteOrigin("article-selection");
  if (origin) input.origin = origin;

  requireFavoriteMutation(
    await createReadingFavorite(input),
    "create"
  );
  refreshFavoriteUi();
  return { saved: true, existed: false, text };
}

async function toggleCurrentFavorite() {
  const { word, result } = currentLookupState;
  if (!word) return;

  const text = getFavoriteLookupText(word, result);
  const matches = findActiveFavorites("word", text);

  if (matches.length > 1) {
    alert("发现多个相同内容的收藏，请在“我的收藏”中按记录分别操作。");
    return;
  }

  if (matches.length === 1) {
    if (!confirm(`取消收藏 “${matches[0].displayText || matches[0].text}” 吗？你写的释义、句子和备注会保留在最近删除记录中。`)) return;
    requireFavoriteMutation(
      await getFavoriteAppSync().softDelete(matches[0].id),
      "soft-delete"
    );
    refreshFavoriteUi();
    return;
  }

  await saveCurrentFavorite();
}

function openFavorites() {
  if (!document.getElementById("learningArchive").hidden) void selectJournal("review");
  renderFavorites();
  openModal("favoritesModal", { initialFocus: "#favoriteFilterInput" });
}

function setFavoriteMasterFilter(masterFilter) {
  const input = document.getElementById("favoriteMasterFilter");
  if (!input || !["all", "learning", "mastered"].includes(masterFilter)) return;
  input.value = masterFilter;
  renderFavorites();
}

function renderFavorites() {
  closeContextualPopovers();
  const box = document.getElementById("favoritesList");
  const filter = (document.getElementById("favoriteFilterInput")?.value || "")
    .trim().toLowerCase();
  const sortMode = document.getElementById("favoriteSortSelect")?.value || "recent";

  const masterFilter = document.getElementById("favoriteMasterFilter")?.value || "all";
  const learningByFavoriteId = new Map(
    getFavoriteLearningRepository().list().map(state => [state.favoriteId, state])
  );

  const allItems = getFavoriteRepository().list().map(item => ({
    ...item,
    isMastered: Boolean(learningByFavoriteId.get(item.id)?.mastered)
  }));
  const learningCount = allItems.filter(item => !item.isMastered).length;
  const masteredCount = allItems.length - learningCount;

  document.querySelectorAll("[data-master-filter]").forEach(button => {
    const selected = button.dataset.masterFilter === masterFilter;
    button.classList.toggle("isActive", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  const summary = document.getElementById("favoritesSummary");
  if (summary) {
    summary.textContent = allItems.length
      ? `${allItems.length} 项收藏 · ${learningCount} 项学习中 · ${masteredCount} 项已掌握`
      : "把值得回看的词留下来，形成自己的学习清单。";
  }

  let items = allItems
    .filter(item => {
      const matchesText = !filter ||
        (item.text || "").toLowerCase().includes(filter) ||
        (item.meaning || "").toLowerCase().includes(filter) ||
        (item.context || "").toLowerCase().includes(filter) ||
        (item.note || "").toLowerCase().includes(filter) ||
        (item.tags || []).some(tag => String(tag).toLowerCase().includes(filter));

      const matchesMaster =
        masterFilter === "all" ||
        (masterFilter === "mastered" && item.isMastered) ||
        (masterFilter === "learning" && !item.isMastered);

      return matchesText && matchesMaster;
    });

  if (sortMode === "az") {
    items.sort((a, b) => String(a.text || "").localeCompare(String(b.text || "")));
  } else if (sortMode === "mastered") {
    items.sort((a, b) => Number(Boolean(b.isMastered)) - Number(Boolean(a.isMastered)) ||
      new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } else if (sortMode === "learning") {
    items.sort((a, b) => Number(Boolean(a.isMastered)) - Number(Boolean(b.isMastered)) ||
      new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } else {
    items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  if (!items.length) {
    box.innerHTML = allItems.length
      ? '<div class="collectionEmpty"><strong>这个筛选下还没有收藏。</strong><span>试试“全部”，或换一个关键词。</span></div>'
      : '<div class="collectionEmpty"><strong>还没有收藏的词。</strong><span>在阅读中遇到喜欢的词，可以从释义面板收藏。</span><button class="secondary" type="button" onclick="openLearningView(\'featured\')">找一篇文章</button></div>';
    return;
  }

  box.innerHTML = items.map(item => {
    const sentence = item.context || privateExcerpt(item.id);
    const note = item.note || "";
    const favoriteType = item.type;
    const favoriteId = item.id;

    return `
      <div class="favoriteItem ${item.isMastered ? "mastered" : "learning"}"
           data-favorite-id="${escapeHtml(favoriteId)}">
        <div class="favoriteTop">
          <div class="favoritePrimary">
            <div class="favoriteIdentityRow">
              <div class="favoriteWord" lang="en">${escapeHtml(item.displayText || item.text || "")}</div>
              ${box.closest("#edCollection") ? profileButton("favorite",favoriteId,item.displayText || item.text) : ""}
              <span class="favoriteTypeBadge ${favoriteType}">${favoriteType === "phrase" ? "词组" : "单词"}</span>
              ${item.phonetic ? `<span class="favoritePhonetic">${escapeHtml(displayPhonetic(item.displayText || item.text, item.phonetic))}</span>` : ""}
            </div>
            <div class="favoriteMeaning">
              ${item.meaning
                ? getDictionaryPresentationLines(item.meaning).map(escapeHtml).join("<br>")
                : '<span class="favoriteMissingMeaning">还没有填写释义</span>'}
            </div>
            ${item.partOfSpeech ? `<div class="favoritePartOfSpeech">${escapeHtml(item.partOfSpeech)}</div>` : ""}
          </div>

          <div class="favoriteTopActions">
            <button class="quietIconButton favoriteSpeakButton"
                    onclick="event.stopPropagation(); speakFavoriteWord('${escapeJs(item.displayText || item.text || "")}', this)"
                    aria-label="朗读 ${escapeHtml(item.displayText || item.text || "")}"
                    title="朗读 ${escapeHtml(item.displayText || item.text || "")}">
              ${learningIconMarkup("speaker")}
            </button>

            <button class="secondary compactButton favoriteCancelEditButton"
                    onclick="cancelFavoriteEdit(this)">
              收起
            </button>

            <details class="itemMore favoriteMore"
                     ontoggle="handleContextualPopoverToggle(event)">
              <summary aria-label="更多关于 ${escapeHtml(item.displayText || item.text || "")} 的操作">${learningIconMarkup("more")}</summary>
              <div class="itemMoreMenu">
                <button class="secondary compactButton editFavoriteButton"
                        onclick="editFavorite('${escapeJs(favoriteId)}', this)">
                  编辑收藏
                </button>
                <button class="removeTiny"
                        onclick="removeFavorite('${escapeJs(favoriteId)}')">
                  取消收藏
                </button>
              </div>
            </details>
          </div>
        </div>

        <div class="favoritePreviewArea">
          ${sentence ? `
            <div class="favoriteContextLine">
              <span>原文语境</span>
              <q lang="en">${escapeHtml(sentence)}</q>
            </div>
          ` : ""}

          ${note ? `
            <div class="favoritePreviewBlock favoriteNotePreview">
              <div class="favoritePreviewLabel">备注</div>
              <div class="favoritePreviewText">${escapeHtml(note)}</div>
            </div>
          ` : ""}

          ${(item.tags || []).length ? `
            <div class="favoriteTagRow">
              ${(item.tags || []).map(tag => `<span class="tagBadge">#${escapeHtml(tag)}</span>`).join("")}
            </div>
          ` : ""}

          <div class="favoriteCompactBottom">
            <div class="favoriteCompactMeta">
              <span class="masterBadge ${item.isMastered ? "mastered" : ""}">
                ${item.isMastered ? "✓ 已掌握" : "学习中"}
              </span>
              <span class="favoriteDate">收藏于 ${formatLearningDate(item.createdAt)}</span>
            </div>
            <button type="button"
                    class="secondary compactButton favoriteLearningQuickButton ${item.isMastered ? 'mastered' : ''}"
                    aria-pressed="${item.isMastered ? 'true' : 'false'}"
                    aria-label="${item.isMastered ? '已掌握，设为学习中' : '学习中，标记已掌握'}"
                    onclick="toggleFavoriteMastered('${escapeJs(favoriteId)}', this)">
              ${item.isMastered ? '↩ 设为学习中' : '✓ 标记已掌握'}
            </button>
          </div>
        </div>

        <div class="favoriteEditPanel">
          <div class="favoriteFieldGrid">
            <div>
              <div class="favoriteSectionLabel">音标 / 发音说明</div>
              <input class="favoriteInlineEditor phoneticEditor"
                     value="${escapeHtml(item.phonetic || "")}"
                     placeholder="可留空，例如 /dɪˈveləp/">
            </div>

            <div>
              <div class="favoriteSectionLabel">词性 / 说明</div>
              <input class="favoriteInlineEditor posEditor"
                     value="${escapeHtml(item.partOfSpeech || "")}"
                     placeholder="例如 noun / verb / 专业术语">
            </div>
          </div>

          <div class="favoriteSectionLabel">中文释义 / 自定义解释</div>
          <textarea class="favoriteEditor meaningEditor"
                    placeholder="词库没有也没关系，这里可以自己填写释义。">${escapeHtml(normalizeDictionaryPresentationText(item.meaning))}</textarea>

          <div class="favoriteFieldGrid favoriteMetaGrid">
            <div>
              <div class="favoriteSectionLabel">标签</div>
              <input class="favoriteInlineEditor tagsEditor"
                     value="${escapeHtml((item.tags || []).join(', '))}"
                     placeholder="例如 IELTS, 写作, 工作">
            </div>

            <label class="masterToggle">
              <input class="masteredEditor" type="checkbox" ${item.isMastered ? "checked" : ""}>
              <span>标记为已掌握</span>
            </label>
          </div>

          <div class="favoriteSectionLabel">上下文句子（可修改）</div>
          <textarea class="favoriteEditor contextEditor">${escapeHtml(item.context || "")}</textarea>

          <div class="favoriteSectionLabel">我的备注</div>
          <textarea class="favoriteEditor note noteEditor"
                    placeholder="写下自己的理解、搭配、易错点、来源或复习提示…">${escapeHtml(note)}</textarea>

          <div class="favoriteBottom">
            <div class="favoriteDate">收藏：${formatLearningDate(item.createdAt)}</div>
            <div>
              <button class="secondary compactButton"
                      onclick="saveFavoriteEdit('${escapeJs(favoriteId)}', this)">
                保存修改
              </button>
              <span class="favoriteSavedHint"></span>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

async function toggleFavoriteMastered(favoriteId, button) {
  const favorite = getFavoriteRepository().getById(favoriteId, { includeDeleted: false });
  if (!favorite || button?.disabled) return;

  const currentState = getFavoriteLearningRepository().get(favoriteId);
  const nextMastered = !Boolean(currentState?.mastered);
  const originalLabel = button?.textContent || "";

  if (button) {
    button.disabled = true;
    button.textContent = "正在更新…";
  }

  try {
    requireFavoriteLearningMutation(
      await getFavoriteAppSync().setMastered(favoriteId, nextMastered),
      "quick-toggle"
    );
    renderFavorites();
  } catch (error) {
    console.error("Favorite Learning quick toggle error:", error);
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
      button.title = "更新失败，请重试";
    }
  }
}

function editFavorite(favoriteId, button) {
  const card = button.closest(".favoriteItem");
  if (!card) return;

  const menu = button.closest("details");
  if (menu) menu.open = false;

  // 一次只展开一个收藏，避免页面又被撑得很长
  document.querySelectorAll(".favoriteItem.editing").forEach(item => {
    if (item !== card) item.classList.remove("editing");
  });

  card.classList.add("editing");

  const noteEditor = card.querySelector(".noteEditor");
  if (noteEditor && !noteEditor.value.trim()) {
    noteEditor.focus();
  }
}

function cancelFavoriteEdit(button) {
  const card = button.closest(".favoriteItem");
  if (!card) return;

  // 取消编辑时重新渲染，丢弃尚未保存的修改
  renderFavorites();
}

async function saveFavoriteEdit(favoriteId, button) {
  const card = button.closest(".favoriteItem");
  if (!card) return;

  const favorite = getFavoriteRepository().getById(favoriteId, { includeDeleted: false });
  if (!favorite) return;

  // Editing a note or tag must not rewrite the original dictionary string.
  const meaningEditor = card.querySelector(".meaningEditor");
  const patch = {
    phonetic: card.querySelector(".phoneticEditor")?.value || "",
    partOfSpeech: card.querySelector(".posEditor")?.value || "",
    meaning: meaningEditor.value === meaningEditor.defaultValue ? favorite.meaning || "" : meaningEditor.value,
    tags: (card.querySelector(".tagsEditor")?.value || "")
    .split(/[,，]/)
    .map(x => x.trim())
    .filter(Boolean)
    .filter((x, i, arr) => arr.indexOf(x) === i),
    context: card.querySelector(".contextEditor")?.value || "",
    note: card.querySelector(".noteEditor")?.value || ""
  };
  const mastered = Boolean(card.querySelector(".masteredEditor")?.checked);
  const hint = card.querySelector(".favoriteSavedHint");

  let favoriteSaved = false;
  try {
    requireFavoriteMutation(
      await getFavoriteAppSync().update(favoriteId, patch),
      "update"
    );
    favoriteSaved = true;

    requireFavoriteLearningMutation(
      await getFavoriteAppSync().setMastered(favoriteId, mastered),
      "save"
    );

    if (hint) hint.textContent = "已保存";
    refreshFavoriteUi();
  } catch (error) {
    console.error("Favorite save error:", error);
    if (hint) {
      hint.textContent = favoriteSaved
        ? "收藏内容已保存，学习状态保存失败"
        : "保存失败";
    }
    return;
  }

  // 稍微停一下让用户看到保存成功，然后恢复紧凑浏览状态
  setTimeout(() => {
    renderFavorites();
  }, 450);
}

async function removeFavorite(favoriteId) {
  const favorite = getFavoriteRepository().getById(favoriteId, { includeDeleted: false });
  if (!favorite) return;

  const label = favorite.displayText || favorite.text;
  if (!confirm(`确定取消收藏 “${label}” 吗？`)) return;

  requireFavoriteMutation(
    await getFavoriteAppSync().softDelete(favoriteId),
    "soft-delete"
  );
  refreshFavoriteUi();
  renderFavorites();
}

function exportFavoritesCSV() {
  const items = getFavoriteRepository().list();
  const learningByFavoriteId = new Map(
    getFavoriteLearningRepository().list()
      .map(state => [state.favoriteId, state])
  );

  if (!items.length) {
    alert("收藏还是空的。");
    return;
  }

  const rows = [
    ["type", "word", "phonetic", "pos", "meaning", "tags", "mastered", "context_sentence", "note", "created_at", "updated_at"]
  ];

  for (const item of items) {
    const learningState = learningByFavoriteId.get(item.id);
    rows.push([
      item.type.toUpperCase(),
      item.text || "",
      item.phonetic || "",
      item.partOfSpeech || "",
      item.meaning || "",
      (item.tags || []).join("|"),
      learningState?.mastered ? "yes" : "no",
      item.context || "",
      item.note || "",
      item.createdAt || "",
      item.updatedAt || ""
    ]);
  }

  const csv = "\uFEFF" + rows.map(row =>
    row.map(csvEscape).join(",")
  ).join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, "english-reader-favorites.csv");
}

/* =========================
   句子上下文提取
   ========================= */

const PHRASE_MIN_WORDS = 2;
const PHRASE_MAX_WORDS = 20;
const SENTENCE_ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "e.g", "i.e"
]);
const READING_PROGRESS_DEBOUNCE_MS = 700;
const READER_HEADER_HIDE_DISTANCE = 40;
const READER_HEADER_SHOW_DISTANCE = 24;
const READER_HEADER_TOP_ZONE = 96;
const ARTICLE_NEAR_COMPLETE_PROGRESS = 0.80;
const ARTICLE_COMPLETED_PROGRESS = 0.95;
const MY_ARTICLES_SEARCH_DEBOUNCE_MS = 150;
const APP_NAVIGATION_HISTORY_KEY = "lingoflowNavigation";
const APP_NAVIGATION_HISTORY_VERSION = 1;
const LEGACY_MY_ARTICLES_HISTORY_KEY = "lingoflowMyArticles";
const MY_ARTICLES_HISTORY_VERSION = 1;
const TRANSIENT_NAVIGATION_MODAL_IDS = Object.freeze([
  "wordProfile",
  "vocabModal",
  "favoritesModal",
  "settingsModal",
  "readingSettingsModal",
  "helpModal",
  "changelogModal"
]);
const MY_ARTICLES_FILTER_KEYS = new Set([
  "all", "not-started", "opened", "reading", "near-complete", "completed"
]);
let currentArticleText = "";
let activeArticleId = null;
let currentArticle = null;
let articleDraftMode = "new";
let draftSource = { sourceType: "paste" };
let articleSavePromise = null;
let myArticlesRenderVersion = 0;
let myArticlesView = "active";
let myArticlesFilter = "all";
let myArticlesSearchQuery = "";
let myArticlesSearchTimer = null;
let myArticlesSearchComposing = false;
let myArticlesHistorySessionId = null;
let myArticlesHistoryNavigationPending = false;
let appNavigationInitialized = false;
let appNavigationRestoreQueue = Promise.resolve(false);
const appNavigationBackResolvers = [];
const myArticleOperations = new Set();
let readingProgressSaveTimer = null;
let readingInputIdleTimer = null;
let readingProgressUIFrame = null;
let readingProgressWriteQueue = Promise.resolve(null);
let readingProgressWritesPending = 0;
let readingProgressRetryDelay = 2000;
let readingPositionRenderToken = 0;
let readerOpenGeneration = 0;
let readerMovementGeneration = 0;
let pendingCloudResumeRestore = null;
function cancelCloudResumeRestore() {
  pendingCloudResumeRestore?.abort();
  pendingCloudResumeRestore = null;
}
let suppressReadingProgressSave = false;
let readingProgressSession = null;
let readerHeaderLastScrollY = 0;
let readerHeaderScrollIntent = 0;
let readerHeaderIgnoreScrollUntil = 0;
let readerTitleVisibilityObserver = null;
let readerArticleTitleState = "";
let phraseSelectionSnapshot = null;
let phraseSelectionTimer = null;
let phraseSelectionFeedbackTimer = null;
let phraseSelectionFeedbackFrame = null;
let phraseSelectionPointerActive = false;
let suppressArticleWordClickUntil = 0;

function isSentenceEndingPeriod(text, index) {
  if (text[index] !== ".") return true;

  const previous = text.slice(Math.max(0, index - 18), index);
  const token = previous.match(/([A-Za-z]+(?:\.[A-Za-z]+)*)$/)?.[1]?.toLowerCase() || "";

  if (SENTENCE_ABBREVIATIONS.has(token)) return false;
  if (token && token.split(".").every(part => part.length === 1)) return false;
  if (/\d/.test(text[index - 1] || "") && /\d/.test(text[index + 1] || "")) return false;

  const nextLetter = text.slice(index + 1).match(/^\s*["“'‘(\[]*([A-Za-z])/i)?.[1];
  if (nextLetter && nextLetter === nextLetter.toLowerCase()) return false;

  return true;
}

function isSentenceBoundary(text, index) {
  const ch = text[index];
  if (ch === "\n" || "!?。！？".includes(ch)) return true;
  return ch === "." && isSentenceEndingPeriod(text, index);
}

function extractSentenceAt(text, wordIndex) {
  if (!text) return "";

  const sentenceBreaks = ".!?。！？\n";
  let start = 0;

  for (let i = wordIndex - 1; i >= 0; i--) {
    if (sentenceBreaks.includes(text[i])) {
      start = i + 1;
      break;
    }
  }

  let end = text.length;

  for (let i = wordIndex; i < text.length; i++) {
    if (sentenceBreaks.includes(text[i])) {
      end = i + 1;
      break;
    }
  }

  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function extractPhraseSentenceAt(text, wordIndex, rangeEnd) {
  if (!text) return "";

  let start = 0;

  for (let i = wordIndex - 1; i >= 0; i--) {
    if (isSentenceBoundary(text, i)) {
      start = i + 1;
      while (start < text.length && /["”'’\)\]]/.test(text[start])) start++;
      break;
    }
  }

  let end = text.length;

  for (let i = Math.max(wordIndex, rangeEnd - 1); i < text.length; i++) {
    if (isSentenceBoundary(text, i)) {
      end = i + 1;
      while (end < text.length && /["”'’\)\]]/.test(text[end])) end++;
      break;
    }
  }

  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function isNodeInsideArticle(article, node) {
  const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
  return Boolean(element && (element === article || article.contains(element)));
}

function getArticleRangeOffsets(article, range) {
  const beforeStart = document.createRange();
  beforeStart.selectNodeContents(article);
  beforeStart.setEnd(range.startContainer, range.startOffset);

  const beforeEnd = document.createRange();
  beforeEnd.selectNodeContents(article);
  beforeEnd.setEnd(range.endContainer, range.endOffset);

  return {
    start: beforeStart.toString().length,
    end: beforeEnd.toString().length
  };
}

function getArticleParagraphIndex(text, offset) {
  return (text.slice(0, Math.max(0, offset)).match(/\n/g) || []).length;
}

function getValidPhraseSelectionSnapshot() {
  const article = document.getElementById("article");
  const selection = window.getSelection?.();

  if (!article || !selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;

  const range = selection.getRangeAt(0);
  if (!isNodeInsideArticle(article, range.startContainer) ||
      !isNodeInsideArticle(article, range.endContainer)) {
    return null;
  }

  const rawText = selection.toString();
  const text = normalizePhraseText(rawText);
  const words = text.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || [];
  if (words.length < PHRASE_MIN_WORDS || words.length > PHRASE_MAX_WORDS) return null;

  const offsets = getArticleRangeOffsets(article, range);
  const sourceText = currentArticleText || article.textContent || "";
  const leadingWhitespace = rawText.match(/^\s*/)?.[0].length || 0;
  const trailingWhitespace = rawText.match(/\s*$/)?.[0].length || 0;
  const selectionStart = offsets.start + leadingWhitespace;
  const selectionEnd = Math.max(selectionStart, offsets.end - trailingWhitespace);
  const endOffset = Math.max(selectionStart, selectionEnd - 1);

  if (getArticleParagraphIndex(sourceText, selectionStart) !==
      getArticleParagraphIndex(sourceText, endOffset)) {
    return null;
  }

  return {
    text,
    gloss: glossAt(selectionStart, selectionEnd, true),
    context: extractPhraseSentenceAt(sourceText, selectionStart, selectionEnd),
    wordCount: words.length,
    range: range.cloneRange()
  };
}

function positionPhraseSelectionToolbar() {
  const toolbar = document.getElementById("phraseSelectionToolbar");
  if (!toolbar?.classList.contains("show") || !phraseSelectionSnapshot?.range) return;

  // Only the compact toolbar and mid-size overlay follow the text selection.
  if (phraseSelectionSnapshot.gloss) {
    const rail = matchMedia("(min-width: 1360px)").matches;
    if (rail || matchMedia("(max-width: 820px)").matches) {
      toolbar.style.left = rail ? document.querySelector("#readerLayout > aside").getBoundingClientRect().left + "px" : "";
      toolbar.style.top = "";
      return;
    }
  }
  const selectionRect = phraseSelectionSnapshot.range.getBoundingClientRect();
  if (!selectionRect.width && !selectionRect.height) return;

  const toolbarRect = toolbar.getBoundingClientRect();
  const viewportPadding = 8;
  const selectionGap = 10;
  let left = selectionRect.left + selectionRect.width / 2 - toolbarRect.width / 2;
  let top = selectionRect.top - toolbarRect.height - selectionGap;

  left = Math.max(
    viewportPadding,
    Math.min(window.innerWidth - toolbarRect.width - viewportPadding, left)
  );

  if (top < viewportPadding) top = selectionRect.bottom + selectionGap;
  if (top + toolbarRect.height > window.innerHeight - viewportPadding) {
    top = Math.max(viewportPadding, selectionRect.top - toolbarRect.height - selectionGap);
  }

  toolbar.style.left = `${Math.round(left)}px`;
  toolbar.style.top = `${Math.round(top)}px`;
}

function hidePhraseSelectionToolbar(clearSelection = false) {
  const toolbar = document.getElementById("phraseSelectionToolbar");
  toolbar?.classList.remove("show");
  toolbar?.setAttribute("aria-hidden", "true");
  phraseSelectionSnapshot = null;

  if (clearSelection) {
    try { window.getSelection?.().removeAllRanges(); } catch {}
  }
}

function showPhraseSelectionToolbar(snapshot) {
  const toolbar = document.getElementById("phraseSelectionToolbar");
  if (!toolbar) return;

  const phraseGloss = document.getElementById("phraseGloss");
  if (document.getElementById("wordCard").classList.contains("show")) closeWordCard();
  document.getElementById("phraseSurface").textContent = snapshot.gloss ? snapshot.text : "";
  toolbar.querySelector(".edPhraseHeading").hidden = !snapshot.gloss;
  // Touchend rechecks the selection even when the reader tapped the source
  // disclosure. Preserve its open state and scroll for this exact occurrence.
  if (!phraseSelectionSnapshot || snapshot.gloss !== phraseSelectionSnapshot.gloss) {
    renderGloss(phraseGloss, snapshot.gloss);
  }
  toolbar.classList.toggle("withGloss", Boolean(snapshot.gloss));
  phraseSelectionSnapshot = snapshot;
  suppressArticleWordClickUntil = Date.now() + 600;
  toolbar.classList.add("show");
  toolbar.setAttribute("aria-hidden", "false");
  positionPhraseSelectionToolbar();
}

function refreshPhraseSelectionToolbar() {
  if (phraseSelectionPointerActive) return;

  const snapshot = getValidPhraseSelectionSnapshot();
  if (snapshot) showPhraseSelectionToolbar(snapshot);
  else hidePhraseSelectionToolbar(false);
}

function schedulePhraseSelectionRefresh(delay = 70) {
  clearTimeout(phraseSelectionTimer);
  phraseSelectionTimer = setTimeout(refreshPhraseSelectionToolbar, delay);
}

function showPhraseSelectionFeedback(message) {
  const feedback = document.getElementById("phraseSelectionFeedback");
  if (!feedback) return;

  clearTimeout(phraseSelectionFeedbackTimer);
  if (phraseSelectionFeedbackFrame !== null) {
    cancelAnimationFrame(phraseSelectionFeedbackFrame);
  }

  feedback.classList.remove("show");
  feedback.textContent = message;
  void feedback.offsetWidth;

  phraseSelectionFeedbackFrame = requestAnimationFrame(() => {
    phraseSelectionFeedbackFrame = null;
    feedback.classList.add("show");
    phraseSelectionFeedbackTimer = setTimeout(() => {
      feedback.classList.remove("show");
    }, 1800);
  });
}

async function favoriteSelectedPhrase() {
  const snapshot = phraseSelectionSnapshot;
  if (!snapshot) return;

  const result = await savePhraseFavorite(snapshot);
  hidePhraseSelectionToolbar(true);

  if (result.saved) {
    const message = result.existed
      ? `✓ 已收藏过：${result.text}`
      : `✓ 已收藏：${result.text}`;
    showPhraseSelectionFeedback(message);
  }
}

function speakSelectedPhrase(button) {
  const text = phraseSelectionSnapshot?.text;
  if (!text) return;

  try {
    speakWord(text);
    flashSpeechButton(button, true);
  } catch (error) {
    console.error("Phrase speech error:", error);
    flashSpeechButton(button, false);
  }
}

function consumePhraseSelectionWordClick() {
  const hasValidSelection = Boolean(getValidPhraseSelectionSnapshot());
  if (Date.now() < suppressArticleWordClickUntil || hasValidSelection) {
    suppressArticleWordClickUntil = 0;
    return true;
  }
  return false;
}

function setupPhraseSelection() {
  const article = document.getElementById("article");
  const toolbar = document.getElementById("phraseSelectionToolbar");
  const favoriteButton = document.getElementById("phraseFavoriteButton");
  const speakButton = document.getElementById("phraseSpeakButton");
  if (!article || !toolbar || !favoriteButton || !speakButton) return;

  toolbar.addEventListener("pointerdown", event => {
    event.preventDefault();
    event.stopPropagation();
  });

  document.getElementById("phraseGloss").addEventListener("toggle", positionPhraseSelectionToolbar, true);

  favoriteButton.addEventListener("click", event => {
    event.stopPropagation();
    favoriteSelectedPhrase();
  });

  speakButton.addEventListener("click", event => {
    event.stopPropagation();
    speakSelectedPhrase(speakButton);
  });

  document.addEventListener("selectionchange", () => {
    if (!phraseSelectionPointerActive) schedulePhraseSelectionRefresh();
  });

  document.addEventListener("pointerdown", event => {
    if (toolbar.contains(event.target)) return;

    suppressArticleWordClickUntil = 0;
    phraseSelectionPointerActive = article.contains(event.target);
    hidePhraseSelectionToolbar(false);
  }, true);

  document.addEventListener("pointerup", () => {
    const wasSelectingArticle = phraseSelectionPointerActive;
    phraseSelectionPointerActive = false;
    if (wasSelectingArticle) refreshPhraseSelectionToolbar();
  }, true);

  document.addEventListener("pointercancel", () => {
    phraseSelectionPointerActive = false;
    schedulePhraseSelectionRefresh();
  }, true);

  document.addEventListener("touchend", () => {
    phraseSelectionPointerActive = false;
    schedulePhraseSelectionRefresh(120);
  }, { passive: true });

  window.addEventListener("resize", positionPhraseSelectionToolbar);
  window.addEventListener("scroll", positionPhraseSelectionToolbar, { passive: true });
}


/* =========================
   V0.5.2 阅读显示 / 快捷键 / 拖拽 / 进度
   ========================= */

function getReadingPreferences() {
  return window.LingoFlowLocalData.PreferenceData.get();
}

function applyAppearance(mode) {
  let useDark = mode === "dark";
  if (mode === "system") {
    useDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches || false;
  }
  document.body.classList.toggle("darkMode", useDark);
}

function applyReadingPreferences() {
  const prefs = {
    fontFamily: "serif",
    fontSize: "20",
    lineHeight: "1.85",
    appearance: "system",
    speechRate: "1",
    speechVoice: null,
    ...getReadingPreferences()
  };

  const fontFamily = prefs.fontFamily === "sans" ? "sans" : "serif";
  document.body.dataset.readingFont = fontFamily;
  document.documentElement.style.setProperty("--reader-font-size", `${prefs.fontSize}px`);
  document.documentElement.style.setProperty("--reader-line-height", prefs.lineHeight);
  applyAppearance(prefs.appearance);
  document.querySelectorAll("[data-appearance]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.appearance === prefs.appearance));
  });

  ["readerFontFamily", "readerFontFamilyQuick"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = fontFamily;
  });

  ["readerFontSize", "readerFontSizeQuick"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = prefs.fontSize;
  });

  ["readerLineHeight", "readerLineHeightQuick"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = prefs.lineHeight;
  });

  ["appearanceMode", "appearanceModeQuick"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = prefs.appearance;
  });

  syncSpeechPreferenceControls();
}

function saveReadingPreferences() {
  const old = getReadingPreferences();
  window.LingoFlowLocalData.PreferenceData.patch({
    fontFamily: document.getElementById("readerFontFamily")?.value === "sans" ? "sans" : "serif",
    fontSize: document.getElementById("readerFontSize")?.value || old.fontSize || "20",
    lineHeight: document.getElementById("readerLineHeight")?.value || old.lineHeight || "1.85",
    appearance: document.getElementById("appearanceMode")?.value || old.appearance || "system"
  });
  applyReadingPreferences();
}

function syncQuickReadingSetting(type, value) {
  const patch = {};

  if (type === "font") patch.fontSize = value;
  if (type === "fontFamily") patch.fontFamily = value === "sans" ? "sans" : "serif";
  if (type === "line") patch.lineHeight = value;
  if (type === "appearance") patch.appearance = value;

  window.LingoFlowLocalData.PreferenceData.patch(patch);
  applyReadingPreferences();
}

function openReadingSettings() {
  cancelReadingInput();
  keepReaderHeaderVisible();
  closeReaderPopovers();
  applyReadingPreferences();
  openModal("readingSettingsModal", { initialFocus: "#readerFontSizeQuick" });
}

function isReaderHeaderInteractionLocked() {
  return Boolean(
    document.querySelector("#readingToolbar details[open]") ||
    document.getElementById("readingSettingsModal")?.classList.contains("show")
  );
}

function setReaderHeaderHidden(hidden) {
  const toolbar = document.getElementById("readingToolbar");
  if (!toolbar?.classList.contains("show")) return;
  toolbar.classList.toggle(
    "readerHeaderHidden",
    Boolean(hidden) && !isReaderHeaderInteractionLocked()
  );
}

function resetReaderHeaderScrollIntent() {
  readerHeaderLastScrollY = Math.max(0, window.scrollY || 0);
  readerHeaderScrollIntent = 0;
}

function keepReaderHeaderVisible(ignoreScrollMs = 0) {
  setReaderHeaderHidden(false);
  resetReaderHeaderScrollIntent();
  if (ignoreScrollMs > 0) {
    readerHeaderIgnoreScrollUntil = performance.now() + ignoreScrollMs;
  }
}

function handleReaderHeaderScroll() {
  const toolbar = document.getElementById("readingToolbar");
  const currentScrollY = Math.max(0, window.scrollY || 0);
  const delta = currentScrollY - readerHeaderLastScrollY;
  readerHeaderLastScrollY = currentScrollY;

  if (!toolbar?.classList.contains("show")) {
    readerHeaderScrollIntent = 0;
    return;
  }

  if (currentScrollY <= READER_HEADER_TOP_ZONE ||
      performance.now() < readerHeaderIgnoreScrollUntil ||
      isReaderHeaderInteractionLocked()) {
    setReaderHeaderHidden(false);
    readerHeaderScrollIntent = 0;
    return;
  }

  if (Math.abs(delta) < 0.5) {
    readerHeaderScrollIntent = 0;
    return;
  }

  const headerHidden = toolbar.classList.contains("readerHeaderHidden");
  if (headerHidden) {
    readerHeaderScrollIntent = Math.min(0, readerHeaderScrollIntent + delta);
    if (readerHeaderScrollIntent <= -READER_HEADER_SHOW_DISTANCE) {
      setReaderHeaderHidden(false);
      readerHeaderScrollIntent = 0;
    }
    return;
  }

  readerHeaderScrollIntent = Math.max(0, readerHeaderScrollIntent + delta);
  if (readerHeaderScrollIntent >= READER_HEADER_HIDE_DISTANCE) {
    setReaderHeaderHidden(true);
    readerHeaderScrollIntent = 0;
  }
}

function observeReaderDocumentTitle() {
  readerTitleVisibilityObserver?.disconnect();
  readerTitleVisibilityObserver = null;

  const toolbar = document.getElementById("readingToolbar");
  const heading = document.getElementById("readerHeading");
  const marker = heading && !heading.hidden ? heading : document.getElementById("readerDocumentTitleMarker");
  toolbar?.classList.remove("readerTitleVisible");
  if (!toolbar || !marker || typeof IntersectionObserver !== "function") return;

  readerTitleVisibilityObserver = new IntersectionObserver(entries => {
    const entry = entries[0];
    if (!entry || !toolbar.classList.contains("show")) return;
    toolbar.classList.toggle("readerTitleVisible", !entry.isIntersecting);
  }, {
    root: null,
    rootMargin: "-64px 0px 0px 0px",
    threshold: 0.01
  });
  readerTitleVisibilityObserver.observe(marker);
}

function closeReaderPopovers(except = null) {
  document.querySelectorAll("#readingToolbar details[open]").forEach(menu => {
    if (menu !== except) menu.removeAttribute("open");
  });
}

// Close only on a completed tap in the reading surface. Neither selections nor
// the click that opened (or retargeted) the card should dismiss it.
function setupReaderBlankTap() {
  const card = document.getElementById("wordCard");
  const blank = el => el.matches(
    ".page, #readerLayout, .readerReadingColumn, #article, #readerLayout > aside, .readerIntroduction"
  );
  let tap;
  document.addEventListener("pointerdown", e => {
    tap = null;
    if (e.button !== 0 || !e.isPrimary || !card.classList.contains("show") || !blank(e.target)) return;
    tap = {
      id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp,
      scroll: window.scrollY, request: wordCardLookupRequestId
    };
  }, true);
  function track(e) {
    if (!tap || e.pointerId !== tap.id) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 9) tap = null;
    else if (e.type === "pointerup") tap.released = e.timeStamp - tap.time < 500 && blank(e.target);
  }
  document.addEventListener("pointermove", track, true);
  document.addEventListener("pointerup", track, true);
  document.addEventListener("pointercancel", () => { tap = null; }, true);
  // Mobile WebKit may omit clicks on plain text with only a document listener.
  document.querySelector(".page").addEventListener("click", e => {
    const gesture = tap;
    tap = null;
    if (!gesture?.released || !blank(e.target) || e.defaultPrevented ||
        gesture.request !== wordCardLookupRequestId || gesture.scroll !== window.scrollY ||
        !document.body.classList.contains("readerActive") || !window.getSelection()?.isCollapsed) return;
    closeWordCard();
  });
}

function initializeReaderShell() {
  setupReaderBlankTap();
  const toolbar = document.getElementById("readingToolbar");
  if (!toolbar) return;

  toolbar.querySelectorAll("details.readerPopover").forEach(menu => {
    menu.addEventListener("toggle", () => {
      if (!menu.open) return;
      keepReaderHeaderVisible();
      closeReaderPopovers(menu);
      if (menu.id === "readerFindMenu") {
        requestAnimationFrame(() => document.getElementById("articleFindInput")?.focus());
      }
    });
  });

  toolbar.addEventListener("click", event => {
    if (event.target.closest(".readerMoreActions button")) {
      closeReaderPopovers();
    }
  });

  document.addEventListener("pointerdown", event => {
    if (toolbar.classList.contains("show") && !toolbar.contains(event.target)) {
      closeReaderPopovers();
    }
  });
}

function openHelp() {
  openModal("helpModal");
}

function resetTxtImportUI() {
  const zone = document.getElementById("textDropZone");
  const surface = document.getElementById("articleInputSurface");
  const fileInput = document.getElementById("fileInput");
  const title = zone?.querySelector(".dropZoneTitle");
  const hint = zone?.querySelector(".dropZoneHint");

  zone?.classList.remove("dragging");
  surface?.classList.remove("dragging");
  if (title) title.textContent = "拖入 TXT，或点击选择文件";
  if (hint) hint.textContent = "支持 .txt 文件";
  if (fileInput) fileInput.value = "";
}

async function loadTxtFile(file) {
  if (!file) return false;

  const name = String(file.name || "").toLowerCase();
  if (!name.endsWith(".txt") && file.type !== "text/plain") {
    alert("当前版本的文章文件导入只支持 TXT。");
    return false;
  }

  const text = await file.text();
  await startNewArticleDraft({
    sourceType: "txt",
    sourceTitle: file.name
  });
  document.getElementById("inputText").value = text;
  updateStartReadingButtonState();
  return true;
}

const ARTICLE_INPUT_EXAMPLE = "I felt nervous when I asked my friends for advice, but their suggestions helped me solve the problem.";

function updateStartReadingButtonState() {
  const input = document.getElementById("inputText");
  const button = document.getElementById("startReadingButton");
  if (!input || !button) return;
  button.disabled = input.disabled || !input.value.trim();
}

function insertArticleExample() {
  const input = document.getElementById("inputText");
  if (!input) return;

  const currentValue = input.value.trimEnd();
  input.value = currentValue
    ? `${currentValue}\n\n${ARTICLE_INPUT_EXAMPLE}`
    : ARTICLE_INPUT_EXAMPLE;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
}

function setupTextDropZone() {
  const zone = document.getElementById("textDropZone");
  const surface = document.getElementById("articleInputSurface");
  const fileInput = document.getElementById("fileInput");
  const inputText = document.getElementById("inputText");
  if (!zone || !surface || !fileInput) return;

  const title = zone.querySelector(".dropZoneTitle");
  const hint = zone.querySelector(".dropZoneHint");
  let dragDepth = 0;

  const showLoaded = file => {
    if (title) title.textContent = `已载入：${file.name}`;
    if (hint) hint.textContent = "TXT 文件";
  };

  zone.addEventListener("click", () => fileInput.click());

  zone.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });

  surface.addEventListener("dragenter", event => {
    event.preventDefault();
    dragDepth += 1;
    surface.classList.add("dragging");
    if (title) title.textContent = "松开即可导入 TXT";
    if (hint) hint.textContent = "文件只会先载入，不会自动生成文章";
  });

  surface.addEventListener("dragover", event => {
    event.preventDefault();
  });

  surface.addEventListener("dragleave", event => {
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      surface.classList.remove("dragging");
      resetTxtImportUI();
    }
  });

  surface.addEventListener("drop", async event => {
    event.preventDefault();
    dragDepth = 0;
    surface.classList.remove("dragging");

    const file = event.dataTransfer?.files?.[0];
    if (!file) {
      resetTxtImportUI();
      return;
    }

    const ok = await loadTxtFile(file);
    if (ok) showLoaded(file);
    else resetTxtImportUI();
  });

  fileInput.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    const ok = await loadTxtFile(file);
    if (ok) showLoaded(file);

    // 允许用户连续两次选择同一个文件
    event.target.value = "";
  });

  inputText?.addEventListener("input", () => {
    updateStartReadingButtonState();
    if (draftSource.sourceType !== "txt") return;
    draftSource = { sourceType: "paste" };
    resetTxtImportUI();
  });

  updateStartReadingButtonState();
}

function clampReadingProgress(value) {
  const progress = Number(value);
  if (!Number.isFinite(progress)) return 0;
  return Math.min(1, Math.max(0, progress));
}

function getReadingAnchorOffset() {
  return Math.min(240, Math.max(96, window.innerHeight * 0.28));
}

function getArticleReadingMetrics() {
  const layout = document.getElementById("readerLayout");
  const article = document.getElementById("article");
  if (!layout?.classList.contains("show") || !article) return null;

  const rect = article.getBoundingClientRect();
  if (!Number.isFinite(rect.height) || rect.height <= 0) return null;

  const articleTop = window.scrollY + rect.top;
  const articleBottom = articleTop + rect.height;
  const anchorOffset = getReadingAnchorOffset();
  const startY = articleTop - anchorOffset;
  const endY = Math.max(startY, articleBottom - window.innerHeight);
  const scrollRange = Math.max(1, endY - startY);

  return {
    article,
    articleTop,
    articleBottom,
    anchorOffset,
    startY,
    endY,
    scrollRange,
    progress: clampReadingProgress((window.scrollY - startY) / scrollRange)
  };
}

function getParagraphIndexAtReadingAnchor(article, anchorOffset) {
  const words = article.querySelectorAll(".word[data-paragraph-index]");
  if (!words.length) return 0;

  let closestIndex = 0;
  let closestDistance = Infinity;

  for (const word of words) {
    const rect = word.getBoundingClientRect();
    let distance = 0;
    if (anchorOffset < rect.top) distance = rect.top - anchorOffset;
    else if (anchorOffset > rect.bottom) distance = anchorOffset - rect.bottom;

    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = Number(word.dataset.paragraphIndex) || 0;
      if (distance === 0) break;
    }
  }

  return Math.max(0, Math.trunc(closestIndex));
}

function calculateArticleReadingSnapshot(options = {}) {
  const metrics = options.metrics || getArticleReadingMetrics();
  if (!metrics || !activeArticleId ||
      (suppressReadingProgressSave && !options.allowSuppressed)) return null;

  return {
    articleId: activeArticleId,
    progress: Number(metrics.progress.toFixed(6)),
    paragraphIndex: getParagraphIndexAtReadingAnchor(
      metrics.article,
      metrics.anchorOffset
    )
  };
}

function updateReadingProgress() {
  const layout = document.getElementById("readerLayout");
  const progressBar = document.getElementById("readingProgress");
  const topButton = document.getElementById("backToTop");

  if (!layout?.classList.contains("show")) {
    if (progressBar) progressBar.style.width = "0%";
    if (topButton) topButton.classList.remove("show");
    return;
  }

  const metrics = getArticleReadingMetrics();
  const percent = (metrics?.progress || 0) * 100;

  if (progressBar) progressBar.style.width = `${percent}%`;
  if (topButton) topButton.classList.toggle("show", window.scrollY > 500);
}

function requestReadingProgressUIUpdate() {
  if (readingProgressUIFrame !== null) return;
  readingProgressUIFrame = requestAnimationFrame(() => {
    readingProgressUIFrame = null;
    updateReadingProgress();
  });
}

function cancelScheduledReadingSave() {
  clearTimeout(readingProgressSaveTimer);
  readingProgressSaveTimer = null;
}

function initializeReadingProgressSession(article) {
  cancelReadingInput();
  cancelScheduledReadingSave();
  window.LingoFlowProgressSettings?.showArticle(article?.personalOwner ? null : article?.id || null);

  if (!article?.id) {
    readingProgressSession = null;
    return;
  }

  const progress = clampReadingProgress(article.reading?.progress);
  readingProgressSession = {
    articleId: article.id,
    farthest: {
      articleId: article.id,
      progress,
      paragraphIndex: Math.max(
        0,
        Math.trunc(Number(article.reading?.paragraphIndex) || 0)
      )
    },
    enqueuedProgress: progress,
    dirty: false,
    contentFingerprint: null,
    resumeBaseline: null,
    resumeDesired: null,
    resumeMovementReference: null,
    resumeLayoutKey: null,
    resumeLayoutGeneration: 0,
    resumeLayoutPending: false,
    resumeEnqueuedPosition: null,
    resumeCommittedPosition: null,
    resumeDirty: false,
    readingInput: null
  };
}

function establishReadingSessionBaseline(contentFingerprint) {
  const session = readingProgressSession;
  const metrics = getArticleReadingMetrics();
  const baseline = calculateArticleReadingSnapshot({ allowSuppressed: true, metrics });
  if (!session || !baseline || session.articleId !== baseline.articleId) return;
  session.contentFingerprint = contentFingerprint;
  session.resumeBaseline = { ...baseline };
  session.resumeDesired = { ...baseline };
  session.resumeMovementReference = { ...baseline };
  session.resumeLayoutKey = getReadingLayoutKey(metrics);
  session.resumeLayoutGeneration++;
  session.resumeLayoutPending = false;
  session.resumeEnqueuedPosition = { ...baseline };
  session.resumeCommittedPosition = { ...baseline };
  session.resumeDirty = false;
}

function getReadingLayoutKey(metrics) {
  if (!metrics) return null;
  // Rounding avoids treating fractional scroll-coordinate noise as reflow.
  return [innerWidth, innerHeight, Math.round(metrics.articleTop),
    Math.round(metrics.articleBottom - metrics.articleTop), metrics.article.clientWidth].join(":");
}

function observeReadingLayout(metrics, preserveMovementReference = false) {
  const session = readingProgressSession;
  if (!metrics || !session?.resumeBaseline || suppressReadingProgressSave) return;
  const key = getReadingLayoutKey(metrics);
  if (key === session.resumeLayoutKey) return;
  cancelReadingInput();
  session.resumeLayoutKey = key;
  session.resumeLayoutPending = true;
  const generation = ++session.resumeLayoutGeneration;
  // Layout may scroll/clamp/anchor without any reading intent. Rebase only
  // the visual comparison point, NEVER an already dirty/enqueued checkpoint.
  if (!preserveMovementReference) {
    session.resumeMovementReference = calculateArticleReadingSnapshot({ metrics });
  }
  void waitForReadingLayout().then(() => {
    if (session !== readingProgressSession || generation !== session.resumeLayoutGeneration ||
        suppressReadingProgressSave) return;
    const settled = getArticleReadingMetrics();
    if (!settled) return;
    if (getReadingLayoutKey(settled) !== session.resumeLayoutKey) {
      observeReadingLayout(settled);
      return;
    }
    session.resumeMovementReference = calculateArticleReadingSnapshot({ metrics: settled });
    session.resumeLayoutPending = false;
  });
}

function cancelReadingInput() {
  clearTimeout(readingInputIdleTimer);
  readingInputIdleTimer = null;
  if (readingProgressSession) readingProgressSession.readingInput = null;
}

function expireReadingInput(session, input) {
  clearTimeout(readingInputIdleTimer);
  // Native scrollend normally ends the gesture. This idle fallback also
  // handles a key/wheel at a boundary and browsers without scrollend. Every
  // real input/scroll renews it; there is no delay suppressing new user input.
  if (input.held) return;
  readingInputIdleTimer = setTimeout(() => {
    if (readingProgressSession === session && session.readingInput === input) cancelReadingInput();
  }, READING_PROGRESS_DEBOUNCE_MS);
}

function finishReadingInput(event) {
  const session = readingProgressSession, input = session?.readingInput;
  if (!input) return;
  if (event.type === "scrollend") {
    if (!input.held && (event.target === document || event.target === window)) cancelReadingInput();
    return;
  }
  if ((event.type === "keyup" && input.kind === "keydown" && event.key === input.key) ||
      (event.type.startsWith("touch") && input.kind === "touchmove") ||
      (event.type.startsWith("pointer") && input.kind === "scrollbar" && event.pointerId === input.pointerId)) {
    input.held = false;
    expireReadingInput(session, input);
  }
}

function allowReadingInputAfterLayout(event) {
  const session = readingProgressSession;
  if (event.isTrusted && event.type === "keydown" && event.key === "Escape") { cancelReadingInput(); return; }
  if (!event.isTrusted || event.defaultPrevented || !session?.resumeBaseline || suppressReadingProgressSave ||
      document.querySelector(".modalOverlay.show") ||
      event.target?.closest?.("input, textarea, select, [contenteditable], .readerPopover[open]")) return;
  if (event.type === "wheel" && (!event.deltaY || event.ctrlKey)) return;
  if (event.type === "touchmove" && event.touches.length !== 1) return;
  if (event.type === "click" && !event.target?.closest?.("#backToTop")) return;
  if (event.type === "pointerdown" && session.readingInput?.kind === "autoscroll") {
    cancelReadingInput(); return;
  }
  if (event.type === "pointerdown" && !(event.button === 1 ||
      (event.button === 0 && event.clientX >= document.documentElement.clientWidth))) {
    cancelReadingInput(); return;
  }
  if (event.type === "keydown" &&
      (!["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key) ||
       (event.key === " " && event.target?.closest?.("button, summary, [role=button]")))) return;
  const metrics = getArticleReadingMetrics();
  if (!metrics) return;
  observeReadingLayout(metrics, true);
  const input = { kind: event.type === "pointerdown" ? event.button === 1 ? "autoscroll" : "scrollbar" : event.type,
    held: ["pointerdown", "keydown", "touchmove"].includes(event.type), key: event.key, pointerId: event.pointerId };
  session.readingInput = input;
  cancelCloudResumeRestore();
  expireReadingInput(session, input);
  if (!session.resumeLayoutPending) return;
  // Passive wheel/touch may arrive AFTER compositor scrolling. Keep the last
  // layout comparison point instead of sampling an allegedly pre-input one.
  // Genuine input immediately ends the short layout wait; it creates no write
  // itself, and the resulting scroll still has to pass positionChanged().
  session.resumeLayoutPending = false;
  session.resumeLayoutGeneration++; // Invalidate the outstanding layout callback.
}

function clearReadingProgressSession() {
  cancelReadingInput();
  cancelScheduledReadingSave();
  readingProgressSession = null;
  window.LingoFlowProgressSettings?.showArticle(null);
}

function captureFarthestReadingSnapshot(candidate) {
  const session = readingProgressSession;
  if (!candidate || !session || candidate.articleId !== session.articleId) return false;
  if (candidate.progress <= session.farthest.progress) return false;

  session.farthest = { ...candidate };
  session.dirty = true;
  return true;
}

function captureResumeReadingSnapshot(candidate) {
  const session = readingProgressSession;
  if (!candidate || !session || candidate.articleId !== session.articleId ||
      !session.contentFingerprint || !session.resumeBaseline) return false;
  const changed = window.LingoFlowReadingResume.positionChanged;
  if (!changed(candidate, session.resumeMovementReference || session.resumeDesired)) return false;
  readerMovementGeneration++;
  cancelCloudResumeRestore();
  session.resumeDesired = { ...candidate };
  session.resumeMovementReference = { ...candidate };
  session.resumeDirty = changed(candidate, session.resumeEnqueuedPosition);
  return session.resumeDirty;
}

function queueReadingProgressWrite(articleId, furthestSnapshot, resumeSnapshot, contentFingerprint) {
  const reading = {};
  const timestamp = new Date().toISOString();
  if (furthestSnapshot) {
    reading.progress = clampReadingProgress(furthestSnapshot.progress);
    reading.paragraphIndex = Math.max(0, Math.trunc(furthestSnapshot.paragraphIndex));
    reading.updatedAt = timestamp;
  }
  if (resumeSnapshot) {
    reading.resume = window.LingoFlowReadingResume.createCheckpoint(
      resumeSnapshot, contentFingerprint, timestamp
    );
  }

  readingProgressWritesPending++;
  const personal = articleId.startsWith("personal:");
  const owner = personal && currentArticle?.id === articleId ? currentArticle.personalOwner : null;
  const authorizeMovement = personal ? null : window.LingoFlowProgressSettings?.captureMovement(articleId) || null;
  readingProgressWriteQueue = readingProgressWriteQueue
    .then(async () => {
      const library = window.LingoFlowArticleLibrary;
      if (!library) throw new Error("文章数据层未加载，阅读进度无法保存。");

      let updatedArticle;
      let resultStatus = "local-only";
      if (personal) {
        if (!owner) return null;
        updatedArticle = await (await import("./personal-store.mjs")).savePosition(owner,articleId,reading);
        if (!updatedArticle) return null;
      } else if (resumeSnapshot && window.LingoFlowProgressLocalDesired) {
        const result = await window.LingoFlowProgressLocalDesired.writeRealMovement(
          articleId, reading.resume, furthestSnapshot, authorizeMovement
        );
        resultStatus = result.status;
        if (!["confirmed", "local-only", "superseded"].includes(result.status)) {
          throw new Error(`Resume movement deferred: ${result.status}`);
        }
        updatedArticle = result.article || await library.getArticle(articleId);
      } else {
        updatedArticle = await library.updateArticleReading(articleId, reading);
      }
      if (activeArticleId === updatedArticle.id && currentArticle?.id === updatedArticle.id) {
        currentArticle = {
          ...currentArticle,
          reading: updatedArticle.reading
        };
      }
      const session = readingProgressSession;
      if (session?.articleId === articleId && resumeSnapshot &&
          (resultStatus === "confirmed" || resultStatus === "local-only")) {
        session.resumeCommittedPosition = { ...resumeSnapshot };
      }
      readingProgressRetryDelay = 2000;
      return updatedArticle;
    })
    .catch(error => {
      const session = readingProgressSession;
      if (session?.articleId === articleId) {
        if (furthestSnapshot && session.enqueuedProgress === furthestSnapshot.progress) {
          session.enqueuedProgress = clampReadingProgress(currentArticle?.reading?.progress);
          session.dirty = session.farthest.progress > session.enqueuedProgress;
        }
        if (resumeSnapshot && session.resumeEnqueuedPosition === resumeSnapshot) {
          session.resumeEnqueuedPosition = session.resumeCommittedPosition;
          session.resumeDirty = window.LingoFlowReadingResume.positionChanged(
            session.resumeDesired, session.resumeEnqueuedPosition
          );
        }
      }
      console.error("Reading progress save error:", error);
      if (session?.articleId === articleId && (session.dirty || session.resumeDirty) &&
          document.visibilityState !== "hidden") {
        cancelScheduledReadingSave();
        readingProgressSaveTimer = setTimeout(() => {
          readingProgressSaveTimer = null;
          void flushReadingProgress();
        }, readingProgressRetryDelay);
        readingProgressRetryDelay = Math.min(readingProgressRetryDelay * 2, 30000);
      }
      return null;
    }).finally(() => { readingProgressWritesPending--; });

  return readingProgressWriteQueue;
}

// Read-only cancellation token for trial activation, never a save/send API.
// Include queued writes whose dirty flag was already cleared by flush().
window.LingoFlowProgressReaderState = Object.freeze({ capture() {
  const session = readingProgressSession, movement = readerMovementGeneration;
  const render = readingPositionRenderToken, open = readerOpenGeneration;
  const layout = session?.resumeLayoutGeneration;
  const clean = () => readingProgressWritesPending === 0 &&
    !readingProgressSession?.dirty && !readingProgressSession?.resumeDirty &&
    !readingProgressSession?.readingInput &&
    !readingProgressSession?.resumeLayoutPending && !suppressReadingProgressSave &&
    (!readingProgressSession || Boolean(readingProgressSession.resumeBaseline));
  return Object.freeze({ status: clean() ? "ready" : "blocked",
    isCurrent: () => clean() && session === readingProgressSession &&
      movement === readerMovementGeneration && render === readingPositionRenderToken &&
      open === readerOpenGeneration && layout === readingProgressSession?.resumeLayoutGeneration });
} });

function flushReadingProgress() {
  cancelScheduledReadingSave();

  const session = readingProgressSession;
  if (!session?.dirty && !session?.resumeDirty) return readingProgressWriteQueue;

  const furthestSnapshot = session.dirty &&
    session.farthest.progress > session.enqueuedProgress
    ? { ...session.farthest }
    : null;
  const resumeSnapshot = session.resumeDirty ? { ...session.resumeDesired } : null;
  if (!furthestSnapshot && !resumeSnapshot) return readingProgressWriteQueue;
  if (furthestSnapshot) session.enqueuedProgress = furthestSnapshot.progress;
  if (resumeSnapshot) session.resumeEnqueuedPosition = resumeSnapshot;
  session.dirty = false;
  session.resumeDirty = false;
  return queueReadingProgressWrite(
    session.articleId, furthestSnapshot, resumeSnapshot, session.contentFingerprint
  );
}

function scheduleReadingProgressSave() {
  if (suppressReadingProgressSave ||
      (!readingProgressSession?.dirty && !readingProgressSession?.resumeDirty)) return;

  cancelScheduledReadingSave();
  readingProgressSaveTimer = setTimeout(() => {
    readingProgressSaveTimer = null;
    void flushReadingProgress();
  }, READING_PROGRESS_DEBOUNCE_MS);
}

function handleReadingScroll() {
  handleReaderHeaderScroll();
  requestReadingProgressUIUpdate();
  const metrics = getArticleReadingMetrics();
  const candidate = calculateArticleReadingSnapshot({ metrics });
  if (!candidate) return;
  observeReadingLayout(metrics); // Also catches a scroll delivered before resize.
  if (readingProgressSession?.resumeLayoutPending) {
    readingProgressSession.resumeMovementReference = { ...candidate };
    return;
  }
  const session = readingProgressSession;
  if (!session?.readingInput || document.querySelector(".modalOverlay.show")) {
    // A new visual location is not a local reading action. Preserve any
    // already dirty/enqueued real movement, including its historical furthest.
    if (session?.resumeBaseline) session.resumeMovementReference = { ...candidate };
    return;
  }
  expireReadingInput(session, session.readingInput);
  const reference = session.resumeMovementReference;
  if (reference?.progress === candidate.progress && reference.paragraphIndex === candidate.paragraphIndex) return;
  captureFarthestReadingSnapshot(candidate);
  captureResumeReadingSnapshot(candidate);
  scheduleReadingProgressSave();
}

function checkBackupReminder() {
  // This reminder belongs to the legacy backup flow and only counts data that
  // the legacy format can actually preserve.
  const total = Object.keys(getVocabData()).length +
    getLegacyFavoriteBackup().countSnapshot();
  const box = document.getElementById("backupReminder");
  if (!box || total < 10) return;

  const dismissed = localStorage.getItem(BACKUP_DISMISS_KEY);
  const today = new Date().toISOString().slice(0,10);
  if (dismissed === today) return;

  const last = localStorage.getItem(LAST_BACKUP_KEY);
  const overdue = !last || (Date.now() - new Date(last).getTime()) > 7 * 24 * 60 * 60 * 1000;

  box.classList.toggle("show", overdue);
}

function dismissBackupReminder() {
  localStorage.setItem(BACKUP_DISMISS_KEY, new Date().toISOString().slice(0,10));
  document.getElementById("backupReminder")?.classList.remove("show");
}

document.addEventListener("keydown", event => {
  const cmd = event.ctrlKey || event.metaKey;

  if (cmd && event.key.toLowerCase() === "f") {
    const readerShown = document.getElementById("readerLayout")?.classList.contains("show");
    if (readerShown) {
      event.preventDefault();
      const findMenu = document.getElementById("readerFindMenu");
      if (findMenu) findMenu.open = true;
      keepReaderHeaderVisible();
      const input = document.getElementById("articleFindInput");
      requestAnimationFrame(() => {
        input?.focus();
        input?.select();
      });
    }
  }
});

window.addEventListener("scroll", handleReadingScroll, { passive: true });
window.addEventListener("resize", () => observeReadingLayout(getArticleReadingMetrics()));
for (const type of ["wheel", "touchmove", "pointerdown", "keydown", "click"]) {
  window.addEventListener(type, allowReadingInputAfterLayout, { passive: true, capture: true });
}
for (const type of ["scrollend", "keyup", "touchend", "touchcancel", "pointerup", "pointercancel"]) {
  window.addEventListener(type, finishReadingInput, { passive: true });
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { cancelReadingInput(); void flushReadingProgress(); }
});

window.addEventListener("blur", () => {
  cancelReadingInput();
  void flushReadingProgress();
});

window.addEventListener("pagehide", () => {
  cancelReadingInput();
  void flushReadingProgress();
});

// Published only after this Document installed the Reader input protection.
// Diagnostic identity only: never a read/write or synchronization permission.
window.LingoFlowReaderRuntime = Object.freeze({
  version: "reader-passive-input-v1",
  fixCommit: "69217a1b991e75f6a6c5291197fcda956ab64465",
  documentId: crypto.randomUUID()
});

if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    if ((getReadingPreferences().appearance || "system") === "system") applyReadingPreferences();
  });
}

/* =========================
   直接搜索 + 自动补全
   ========================= */

let suggestionItems = [];
let suggestionIndex = -1;
let suggestionTimer = null;
let directSearchLookupRequestId = 0;

async function isECDICTReadyForLookup() {
  if (dictionaryIntegritySnapshot?.ecdict.complete) return true;
  if (dictionaryTaskState === "auto-loading") return false;

  try {
    const integrity = await inspectDictionaryIntegrity();
    dictionaryIntegritySnapshot = integrity;
    return integrity.ecdict.complete;
  } catch {
    return false;
  }
}

function getDictionaryUnavailableMessage(reason = "") {
  if (reason.startsWith("cloud_") || reason.startsWith("lemma_")) {
    return "在线词典暂时不可用，请稍后重试。如需离线查询，可在设置中下载完整离线词典。";
  }
  return reason === "legacy_dictionary_loading"
    ? "完整离线词典正在下载，在线查询暂未找到该词。"
    : "暂未找到该词。完整离线词典未安装；如需更多离线查询，可在设置中下载。";
}

function normalizeDictionaryPresentationText(value) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n");
}

function getDictionaryPresentationLines(value, fallback = "") {
  const lines = normalizeDictionaryPresentationText(value)
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  if (lines.length) return lines;
  return fallback ? [fallback] : [];
}

function getDictionaryRelationPresentation(line) {
  const match = String(line || "").match(
    /^(.*?)\s*[（(]\s*([A-Za-z][A-Za-z'’-]*)\s*的(复数|过去式|过去分词|现在分词|第三人称单数|比较级|最高级)形式\s*[）)]$/
  );
  if (!match) return null;
  return {
    definition: match[1].trim(),
    relation: `${match[2]} 的${match[3]}形式`
  };
}

function renderDictionaryText(container, value, fallback = "", options = {}) {
  if (!container) return [];
  const lines = getDictionaryPresentationLines(value, fallback);
  const fragment = document.createDocumentFragment();

  lines.forEach(line => {
    const relation = options.relationLines
      ? getDictionaryRelationPresentation(line)
      : null;
    if (relation?.definition) {
      const definitionBlock = document.createElement("div");
      definitionBlock.className = "dictionaryDefinitionLine";
      definitionBlock.textContent = relation.definition;
      fragment.appendChild(definitionBlock);
    }
    const block = document.createElement("div");
    block.className = "dictionaryDefinitionLine";
    if (relation) block.classList.add("dictionaryDefinitionRelationLine");
    block.textContent = relation?.relation || line;
    fragment.appendChild(block);
  });

  container.replaceChildren(fragment);
  return lines;
}

function setOptionalDictionaryText(element, value) {
  if (!element) return;
  const text = String(value || "").trim();
  element.textContent = text;
  element.hidden = !text;
}

function setDictionaryPronunciationPresentation(
  identity,
  phoneticElement,
  pronunciationButton,
  phonetic,
  word
) {
  const phoneticText = String(phonetic || "").trim();
  setOptionalDictionaryText(phoneticElement, phoneticText);
  identity?.classList.toggle("dictionaryIdentityNoPhonetic", !phoneticText);
  pronunciationButton?.setAttribute("aria-label", `朗读 ${word}`);
}

function displayPhonetic(word, raw) {
  // Only this exact legacy transcription has a verified in-app equivalent.
  // In particular, ә and ә: cannot be mechanically transliterated to IPA.
  if (String(word).toLowerCase() === "nervous" && raw === "'nә:vәs") {
    return ieltsDictionary.nervous.phonetic;
  }
  return String(raw || "").trim();
}

function createDictionaryPresentation(word, result) {
  const query = String(word || "").trim();
  const normalizedQuery = normalizeWord(query);
  const headword = normalizeWord(result?.baseWord || "") || normalizedQuery;
  const isLemma = Boolean(headword && headword !== normalizedQuery);
  const exchangeItems = formatExchange(result?.exchange || "");

  return {
    query,
    normalizedQuery,
    headword: isLemma ? headword : query,
    phonetic: displayPhonetic(query, result?.phonetic),
    pos: String(result?.pos || "").trim(),
    meaning: result?.meaning || "暂无中文释义",
    isLemma,
    relation: isLemma ? `来自 ${query}` : "",
    surfaceMeaning: isLemma && result?.surfaceMeaning &&
      normalizeDictionaryPresentationText(result.surfaceMeaning) !==
        normalizeDictionaryPresentationText(result.meaning)
      ? `${query}：${result.surfaceMeaning}`
      : "",
    exchangeItems,
    ielts: result?.ielts || "",
    source: result?.source || ""
  };
}

function renderDictionaryMorphology(elements, presentation) {
  const hasContent = Boolean(
    presentation.relation ||
    presentation.surfaceMeaning ||
    presentation.exchangeItems.length
  );
  elements.box?.classList.toggle("show", hasContent);
  if (!hasContent) {
    if (elements.relation) elements.relation.textContent = "";
    elements.surface?.replaceChildren();
    elements.exchange?.replaceChildren();
    return;
  }

  if (elements.relation) elements.relation.textContent = presentation.relation;
  renderDictionaryText(elements.surface, presentation.surfaceMeaning);

  const fragment = document.createDocumentFragment();
  presentation.exchangeItems.forEach(item => {
    const chip = document.createElement("span");
    chip.className = "exchangeChip";
    chip.textContent = item;
    fragment.appendChild(chip);
  });
  elements.exchange?.replaceChildren(fragment);
}

function renderDictionaryPrepareAction(container, reason = "") {
  if (!container) return;
  container.replaceChildren();
  if (reason === "legacy_dictionary_loading") return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary dictionaryActionButton";
  button.textContent = "查看完整离线词典";
  button.addEventListener("click", () => openSettings("offline"));
  container.appendChild(button);
}

function createDictionaryActionButton({
  label,
  ariaLabel,
  className = "secondary",
  pressed,
  onClick
}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `dictionaryActionButton ${className}`.trim();
  button.textContent = label;
  if (ariaLabel) button.setAttribute("aria-label", ariaLabel);
  if (typeof pressed === "boolean") {
    button.setAttribute("aria-pressed", String(pressed));
  }
  button.addEventListener("click", onClick);
  return button;
}

function setDictionaryFavoriteAction(button, word, result) {
  if (!button) return;
  const active = isFavorite(word, result);
  button.innerHTML = active ? learningIconMarkup("check") + "已收藏" : learningIconMarkup("bookmark") + "收藏";
  button.setAttribute("aria-pressed", String(active));
  button.setAttribute(
    "aria-label",
    active ? `${word} 已收藏` : `收藏 ${word}`
  );
  button.classList.toggle("favoriteCardActive", active);
}

function createDirectSearchCard(word, status = "loading") {
  const card = document.createElement("section");
  card.className = "searchResultCard dictionaryResultCard";
  card.dataset.lookupStatus = status;

  const header = document.createElement("div");
  header.className = "dictionaryResultHeader";

  const identity = document.createElement("div");
  identity.className = "dictionaryIdentity dictionaryIdentityNoPhonetic";

  const headword = document.createElement("div");
  headword.className = "searchResultWord dictionaryHeadword";
  headword.textContent = word;

  const pronunciationLine = document.createElement("div");
  pronunciationLine.className = "dictionaryPronunciationLine";

  const phonetic = document.createElement("span");
  phonetic.className = "searchResultPhonetic dictionaryPhonetic";

  const pronunciation = createDictionaryActionButton({
    label: "",
    ariaLabel: `朗读 ${word}`,
    className: "dictionaryPronunciationButton",
    onClick: () => speakWord(word)
  });
  pronunciation.innerHTML = learningIconMarkup("speaker");

  const pos = document.createElement("span");
  pos.className = "searchResultPos dictionaryPos";
  pos.hidden = true;

  pronunciationLine.append(phonetic, pronunciation, pos);
  identity.append(headword, pronunciationLine);
  header.appendChild(identity);

  const meaning = document.createElement("div");
  meaning.className = "searchResultMeaning dictionaryDefinition";

  const morphology = document.createElement("div");
  morphology.className = "morphologyBox dictionaryMorphology";
  const morphologyTitle = document.createElement("div");
  morphologyTitle.className = "morphologyTitle";
  morphologyTitle.textContent = "词形关系";
  const relation = document.createElement("div");
  relation.className = "morphologyRelation";
  const surface = document.createElement("div");
  surface.className = "surfaceMeaning";
  const exchange = document.createElement("div");
  exchange.className = "exchangeList";
  morphology.append(morphologyTitle, relation, surface, exchange);

  const ielts = document.createElement("div");
  ielts.className = "dictionaryIelts";
  ielts.hidden = true;
  const ieltsTitle = document.createElement("div");
  ieltsTitle.className = "dictionaryIeltsTitle";
  ieltsTitle.textContent = "IELTS 雅思提示";
  const ieltsText = document.createElement("div");
  ieltsText.className = "dictionaryIeltsText";
  ielts.append(ieltsTitle, ieltsText);

  const actions = document.createElement("div");
  actions.className = "dictionaryActions";
  const statusBox = document.createElement("div");
  statusBox.className = "dictionaryResultStatus";

  card.append(header, meaning, morphology, ielts, actions, statusBox);

  return {
    card,
    identity,
    headword,
    phonetic,
    pronunciation,
    pos,
    meaning,
    morphology: { box: morphology, relation, surface, exchange },
    ielts,
    ieltsText,
    actions,
    statusBox
  };
}

function renderDirectSearchPresentation(view, presentation) {
  view.headword.textContent = presentation.headword;
  setDictionaryPronunciationPresentation(
    view.identity,
    view.phonetic,
    view.pronunciation,
    presentation.phonetic,
    presentation.query
  );
  setOptionalDictionaryText(view.pos, presentation.pos);
  renderDictionaryText(
    view.meaning,
    presentation.meaning,
    "暂无中文释义",
    { relationLines: true }
  );
  renderDictionaryMorphology(view.morphology, presentation);

  view.ielts.hidden = !presentation.ielts;
  renderDictionaryText(view.ieltsText, presentation.ielts);
  view.card.dataset.dictionarySource = presentation.source;
  view.card.dataset.lookupStatus = "found";
}

function configureDictionaryLookupService() {
  const service = window.LingoFlowDictionaryLookupService;
  const legacyFactory = window.LingoFlowLegacyECDICTProvider;

  if (!service || typeof service.setProviders !== "function" ||
      !legacyFactory || typeof legacyFactory.create !== "function") {
    throw new Error("Dictionary lookup provider foundation is unavailable.");
  }

  const legacyProvider = legacyFactory.create({
    isReady: isECDICTReadyForLookup,
    lookupLegacy: lookupWord,
    getUnavailableReason: () => dictionaryTaskState === "auto-loading"
      ? "legacy_dictionary_loading"
      : "legacy_dictionary_not_ready"
  });

  const auth = window.LingoFlowSupabaseAuth;
  const cloudFactory = window.LingoFlowSupabaseDictionaryProvider;
  const cacheFactory = window.LingoFlowCachedCloudDictionaryProvider;
  const lemmaFactory = window.LingoFlowCloudLemmaResolver;
  const coreLemmaPack = window.LingoFlowCoreLemmaPack;
  if (typeof auth?.getPublicClient !== "function" ||
      typeof cloudFactory?.create !== "function" ||
      typeof cacheFactory?.create !== "function" ||
      typeof lemmaFactory?.create !== "function" ||
      !coreLemmaPack || typeof coreLemmaPack.ensureLoaded !== "function") {
    throw new Error("Dictionary Cloud-first dependencies are unavailable.");
  }

  const cloudProvider = cloudFactory.create({
    getClient: () => auth.getPublicClient(),
    timeoutMs: 2500
  });
  const cachedCloudProvider = cacheFactory.create({ cloudProvider });

  // Production Cloud-first lemma resolution MUST NOT touch
  // EnglishReaderECDICT. Core Lemma Pack is the sole lemma source.
  // Failure semantics:
  //   - pack loads OK and surface has candidates -> try each
  //   - pack loads OK but surface has no candidates -> ready + empty list
  //   - pack unavailable / invalid / version mismatch -> unavailable
  async function getCoreLemmaPackCandidates(form) {
    if (!form || typeof form !== "string") {
      return { status: "ready", candidates: [] };
    }
    const status = await coreLemmaPack.ensureLoaded();
    if (status.status !== "ready") {
      return {
        status: "unavailable",
        reason: status.reason || "lemma_pack_unavailable"
      };
    }
    const candidates = coreLemmaPack.getCandidates(form);
    return {
      status: "ready",
      candidates: Array.isArray(candidates) ? candidates : []
    };
  }

  const cloudLemmaProvider = lemmaFactory.create({
    cloudProvider: cachedCloudProvider,
    getLemmaCandidates: getCoreLemmaPackCandidates
  });

  service.setProviders([cloudLemmaProvider, legacyProvider]);
}

function toLegacyLookupResult(outcome) {
  // Keep the original specialty sense and cached rows intact. Only enrich
  // the two known incomplete exact ECDICT responses, never a contextual gloss.
  const surface = normalizeWord(outcome.query || "");
  if (surface === outcome.headword && ["legacy_ecdict", "supabase_core", "dictionary_cache"].includes(outcome.source)) {
    if (surface === "chasing" && outcome.translation === "[建] 周镂") {
      outcome = { ...outcome, translation: "v. 追赶；追求；追着索要（chase 的现在分词）\nn. 雕花工艺；[建] 周镂" };
    }
    if (surface === "lives" && outcome.translation === "life的复数") {
      outcome = { ...outcome, phonetic: "", translation: "v. 居住；生活；活着（live 的第三人称单数）\nn. 生命；生活；人生（life 的复数）" };
    }
  }
  // The core entry translates "suggestions box". Repair only that exact
  // response after the cache, never the lemma, a context gloss or saved data.
  if ((outcome.source === "supabase_core" || outcome.source === "dictionary_cache") &&
      normalizeWord(outcome.query || "") === "suggestions" && outcome.headword === "suggestions" &&
      outcome.translation === "n. 民众意见箱；员工意见箱") {
    return {
      ...ieltsDictionary.suggestions,
      source: "IELTS 雅思增强词库",
      baseWord: outcome.headword,
      queriedWord: "suggestions",
      relationText: ""
    };
  }
  return {
    phonetic: outcome.phonetic || "",
    pos: outcome.pos || "",
    meaning: outcome.translation || "暂无中文释义",
    surfaceMeaning: outcome.surfaceTranslation || "",
    exchange: outcome.exchange || "",
    ielts: outcome.ielts || "",
    source: outcome.attribution || outcome.source || "",
    baseWord: outcome.headword || normalizeWord(outcome.query || ""),
    queriedWord: normalizeWord(outcome.query || ""),
    relationText: outcome.relation || ""
  };
}

configureDictionaryLookupService();

async function directSearch(explicitWord = "") {
  const input = document.getElementById("directSearchInput");
  const word = (explicitWord || input.value).trim();

  if (!word) {
    input.focus();
    return;
  }

  input.value = word;
  hideSearchSuggestions();
  const lookupRequestId = ++directSearchLookupRequestId;
  const learning = startLearningLookup();

  const resultBox = document.getElementById("directSearchResult");
  const view = createDirectSearchCard(word);
  view.card.classList.add("dictionaryLoading");
  renderDictionaryText(view.meaning, "正在查询词典…");
  resultBox.replaceChildren(view.card);
  resultBox.setAttribute("aria-busy", "true");

  speakWord(word);
  const outcome = await window.LingoFlowDictionaryLookupService.lookup({ word });
  const metadata = await learning.metadata;
  if (lookupRequestId !== directSearchLookupRequestId || !learning.current()) return;

  resultBox.setAttribute("aria-busy", "false");
  view.card.classList.remove("dictionaryLoading");

  if (outcome.status === "unavailable") {
    view.card.dataset.lookupStatus = "unavailable";
    renderDictionaryText(
      view.meaning,
      getDictionaryUnavailableMessage(outcome.reason)
    );
    renderDictionaryPrepareAction(view.statusBox, outcome.reason);
    return;
  }

  if (outcome.status === "not_found") {
    addToVocab(word, null, "search", metadata);

    currentLookupState = {
      word,
      result: null,
      sentence: "",
      source: "search"
    };

    view.card.dataset.lookupStatus = "not_found";
    renderDictionaryText(
      view.meaning,
      "暂未找到该词，但你仍然可以收藏并建立自己的个人词卡。"
    );
    const favoriteButton = createDictionaryActionButton({
      label: "☆ 收藏",
      ariaLabel: `收藏 ${word}`,
      className: "secondary dictionaryFavoriteButton",
      pressed: false,
      onClick: () => favoriteDirectSearchUnknown(word, favoriteButton)
    });
    setDictionaryFavoriteAction(favoriteButton, word, null);
    view.actions.appendChild(favoriteButton);
    return;
  }

  const result = toLegacyLookupResult(outcome);

  addToVocab(word, result, "search", metadata);

  currentLookupState = {
    word,
    result,
    sentence: "",
    source: "search"
  };

  const presentation = createDictionaryPresentation(word, result);
  renderDirectSearchPresentation(view, presentation);

  const favoriteButton = createDictionaryActionButton({
    label: "☆ 收藏",
    ariaLabel: `收藏 ${word}`,
    className: "secondary dictionaryFavoriteButton",
    pressed: false,
    onClick: () => favoriteDirectSearch(word, favoriteButton)
  });
  setDictionaryFavoriteAction(favoriteButton, word, result);
  view.actions.appendChild(favoriteButton);
}

async function favoriteDirectSearchUnknown(word, button) {
  currentLookupState = {
    word,
    result: null,
    sentence: "",
    source: "search"
  };

  if (!isFavorite(word, null)) {
    await saveCurrentFavorite();
  }

  setDictionaryFavoriteAction(button, word, null);
}

async function favoriteDirectSearch(word, button) {
  if (!currentLookupState.result ||
      normalizeWord(currentLookupState.word) !== normalizeWord(word)) {
    return;
  }

  if (!isFavorite(currentLookupState.word, currentLookupState.result)) {
    await saveCurrentFavorite();
  }

  setDictionaryFavoriteAction(
    button,
    currentLookupState.word,
    currentLookupState.result
  );
}

async function refreshSearchSuggestions() {
  const input = document.getElementById("directSearchInput");
  const prefix = input.value.trim().toLowerCase();

  if (!prefix || prefix.length < 2) {
    hideSearchSuggestions();
    return;
  }

  try {
    suggestionItems = await getECDICTPrefix(prefix, 9);
    suggestionIndex = -1;
    renderSearchSuggestions();
  } catch (error) {
    console.error(error);
    hideSearchSuggestions();
  }
}

function renderSearchSuggestions() {
  const box = document.getElementById("searchSuggestions");

  if (!suggestionItems.length) {
    hideSearchSuggestions();
    return;
  }

  box.innerHTML = suggestionItems.map((item, index) => `
    <div class="suggestionItem ${index === suggestionIndex ? "active" : ""}"
         onmousedown="event.preventDefault(); chooseSuggestion(${index});">
      <span class="suggestionWord">${escapeHtml(item.word || "")}</span>
      <span class="suggestionMeaning">${escapeHtml((item.translation || "").split("\n")[0])}</span>
    </div>
  `).join("");

  box.classList.add("show");
}

function hideSearchSuggestions() {
  document.getElementById("searchSuggestions").classList.remove("show");
  suggestionIndex = -1;
}

function chooseSuggestion(index) {
  const item = suggestionItems[index];
  if (!item) return;
  directSearch(item.word);
}

const searchInput = document.getElementById("directSearchInput");

searchInput.addEventListener("input", () => {
  clearTimeout(suggestionTimer);
  suggestionTimer = setTimeout(refreshSearchSuggestions, 160);
});

searchInput.addEventListener("keydown", event => {
  if (event.key === "ArrowDown" && suggestionItems.length) {
    event.preventDefault();
    suggestionIndex = Math.min(suggestionItems.length - 1, suggestionIndex + 1);
    renderSearchSuggestions();
    return;
  }

  if (event.key === "ArrowUp" && suggestionItems.length) {
    event.preventDefault();
    suggestionIndex = Math.max(0, suggestionIndex - 1);
    renderSearchSuggestions();
    return;
  }

  if (event.key === "Escape") {
    hideSearchSuggestions();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    if (suggestionIndex >= 0 && suggestionItems[suggestionIndex]) {
      chooseSuggestion(suggestionIndex);
    } else {
      directSearch();
    }
  }
});

searchInput.addEventListener("blur", () => {
  setTimeout(hideSearchSuggestions, 120);
});

/* =========================
   原文全文定位
   ========================= */

let articleMatches = [];
let articleMatchIndex = -1;

function updateArticleFind() {
  const input = document.getElementById("articleFindInput");
  const query = normalizeWord(input.value || "");
  const words = [...document.querySelectorAll("#article .word")];

  words.forEach(w => w.classList.remove("findMatch", "findCurrent"));
  articleMatches = [];
  articleMatchIndex = -1;

  if (!query) {
    document.getElementById("articleFindCount").textContent = "";
    return;
  }

  articleMatches = words.filter(w => normalizeWord(w.textContent) === query);
  articleMatches.forEach(w => w.classList.add("findMatch"));

  if (articleMatches.length) {
    articleMatchIndex = 0;
    focusArticleMatch();
  } else {
    document.getElementById("articleFindCount").textContent = "0 个";
  }
}

function focusArticleMatch() {
  cancelReadingInput();
  articleMatches.forEach(w => w.classList.remove("findCurrent"));
  if (!articleMatches.length || articleMatchIndex < 0) return;

  const current = articleMatches[articleMatchIndex];
  current.classList.add("findCurrent");
  current.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("articleFindCount").textContent =
    `${articleMatchIndex + 1}/${articleMatches.length}`;
}

function jumpArticleMatch(direction) {
  if (!articleMatches.length) {
    updateArticleFind();
    return;
  }

  articleMatchIndex =
    (articleMatchIndex + direction + articleMatches.length) % articleMatches.length;
  focusArticleMatch();
}

document.getElementById("articleFindInput").addEventListener("input", updateArticleFind);
document.getElementById("articleFindInput").addEventListener("keydown", event => {
  if (event.key === "Enter") jumpArticleMatch(event.shiftKey ? -1 : 1);
});

/* =========================
   模态框与设置
   ========================= */

const modalBackdropPointerIds = new Map();
const modalFocusState = new Map();
const modalOpenStack = [];
const MODAL_FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  "summary",
  "[tabindex]:not([tabindex='-1'])"
].join(",");
let activeContextualPopover = null;

function closeContextualPopovers(except = null) {
  document.querySelectorAll(".collectionManage[open], .itemMore[open]")
    .forEach(popover => {
      if (popover !== except) popover.open = false;
    });
  activeContextualPopover = except?.open ? except : null;
}

function handleContextualPopoverToggle(event) {
  const popover = event.currentTarget;
  if (!popover?.open) {
    if (activeContextualPopover === popover) activeContextualPopover = null;
    return;
  }
  closeContextualPopovers(popover);
}

document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".collectionManage, .itemMore")) {
    closeContextualPopovers();
  }
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !document.querySelector(
    ".collectionManage[open], .itemMore[open]"
  )) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  closeContextualPopovers();
}, true);

function isVisibleModalControl(element) {
  if (!(element instanceof HTMLElement) || element.hidden) return false;
  if (element.closest("[hidden], .modalOverlay:not(.show)")) return false;
  let details = element.closest("details");
  while (details) {
    const summary = details.querySelector(":scope > summary");
    if (!details.open && element !== summary) return false;
    details = details.parentElement?.closest("details") || null;
  }
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden" &&
    element.getClientRects().length > 0;
}

function getModalFocusableElements(modal) {
  if (!modal) return [];
  return [...modal.querySelectorAll(MODAL_FOCUSABLE_SELECTOR)]
    .filter(isVisibleModalControl);
}

function prepareModalCard(modal) {
  if (!modal) return null;
  modal.setAttribute("aria-modal", "true");
  if (!modal.hasAttribute("role")) modal.setAttribute("role", "dialog");
  if (!modal.hasAttribute("tabindex")) modal.setAttribute("tabindex", "-1");

  const card = modal.querySelector(":scope > .modalCard");
  if (!card || card.querySelector(":scope > .modalBody")) return card;
  const header = card.querySelector(":scope > .modalHeader");
  const body = document.createElement("div");
  body.className = "modalBody";
  [...card.children].forEach(child => {
    if (child !== header) body.appendChild(child);
  });
  card.appendChild(body);
  return card;
}

function syncModalBodyLock() {
  const hasOpenModal = Boolean(document.querySelector(".modalOverlay.show"));
  document.body.classList.toggle("modalOpen", hasOpenModal);
}

function getTopOpenModal() {
  for (let index = modalOpenStack.length - 1; index >= 0; index--) {
    const modal = document.getElementById(modalOpenStack[index]);
    if (modal?.classList.contains("show")) return modal;
    modalOpenStack.splice(index, 1);
  }
  const openModals = [...document.querySelectorAll(".modalOverlay.show")];
  return openModals.at(-1) || null;
}

function focusModal(modal, initialFocus = null) {
  if (!modal?.classList.contains("show")) return;
  let target = initialFocus;
  if (typeof initialFocus === "string") target = modal.querySelector(initialFocus);
  if (!isVisibleModalControl(target)) {
    target = modal.querySelector("[data-modal-initial-focus]");
  }
  if (!isVisibleModalControl(target)) {
    target = modal.querySelector(".iconClose") || getModalFocusableElements(modal)[0];
  }
  (isVisibleModalControl(target) ? target : modal).focus({ preventScroll: true });
}

function openModal(id, options = {}) {
  cancelReadingInput();
  const modal = document.getElementById(id);
  if (!modal) return false;
  prepareModalCard(modal);

  if (!modal.classList.contains("show") && !modalFocusState.has(id)) {
    const active = options.trigger || document.activeElement;
    modalFocusState.set(id, {
      trigger: active instanceof HTMLElement && active !== document.body &&
        !modal.contains(active) ? active : null
    });
  }

  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  const existingIndex = modalOpenStack.indexOf(id);
  if (existingIndex >= 0) modalOpenStack.splice(existingIndex, 1);
  modalOpenStack.push(id);
  syncModalBodyLock();
  requestAnimationFrame(() => {
    if (getTopOpenModal() === modal) focusModal(modal, options.initialFocus);
  });
  return true;
}

function finishModalClose(id, options = {}) {
  const modal = document.getElementById(id);
  if (!modal) return false;
  const wasOpen = modal.classList.contains("show");
  if (wasOpen && id === "wordProfile" && !options.suspend) releaseWordProfile();
  if (wasOpen) cancelReadingInput();
  const focusState = modalFocusState.get(id);
  modal.classList.remove("show");
  if (id === "learningSidebar" && wasOpen) {
    document.getElementById("learningMenuButton").setAttribute("aria-expanded", "false");
  }
  modal.setAttribute("aria-hidden", "true");
  modalFocusState.delete(id);
  const stackIndex = modalOpenStack.lastIndexOf(id);
  if (stackIndex >= 0) modalOpenStack.splice(stackIndex, 1);
  syncModalBodyLock();

  if (wasOpen && options.restoreFocus !== false) {
    const parent = getTopOpenModal();
    requestAnimationFrame(() => {
      // A new dialog, or a user already typing elsewhere, owns focus now.
      if (modal.classList.contains("show") || getTopOpenModal() !== parent) return;
      const active = document.activeElement;
      if (active && active !== document.body && !modal.contains(active) && isVisibleModalControl(active)) return;
      const trigger = focusState?.trigger;
      if (isVisibleModalControl(trigger) && (!parent || parent.contains(trigger))) {
        trigger.focus({ preventScroll: true });
      } else if (parent) {
        focusModal(parent);
      } else if (trigger?.closest("#learningSidebar")) {
        document.getElementById("learningMenuButton").focus({ preventScroll: true });
      }
    });
  }
  return wasOpen;
}

function closeModal(id, options = {}) {
  if (id === "wordProfile" && wordVisit) return backToWord();
  closeContextualPopovers();
  modalBackdropPointerIds.delete(id);
  if (id === "myArticlesModal") {
    closeMyArticlesModal();
    return;
  }
  finishModalClose(id, options);
}

function modalBackdropPointerDown(event, id) {
  const modal = document.getElementById(id);
  const pointers = modalBackdropPointerIds.get(id);
  if (event.target !== modal) {
    pointers?.delete(event.pointerId);
    if (pointers && pointers.size === 0) modalBackdropPointerIds.delete(id);
    return;
  }
  if (!pointers) modalBackdropPointerIds.set(id, new Set());
  modalBackdropPointerIds.get(id).add(event.pointerId);
}

function modalBackdropPointerUp(event, id) {
  const pointers = modalBackdropPointerIds.get(id);
  const startedOnBackdrop = pointers?.delete(event.pointerId) || false;
  if (pointers && pointers.size === 0) modalBackdropPointerIds.delete(id);
  if (startedOnBackdrop && event.target === document.getElementById(id)) closeModal(id);
}

function modalBackdropPointerCancel(event, id) {
  const pointers = modalBackdropPointerIds.get(id);
  pointers?.delete(event.pointerId);
  if (pointers && pointers.size === 0) modalBackdropPointerIds.delete(id);
}

function handleModalKeyboard(event) {
  const modal = getTopOpenModal();
  if (!modal) return;

  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeModal(modal.id);
    return;
  }

  if (event.key !== "Tab") return;
  const focusable = getModalFocusableElements(modal);
  if (!focusable.length) {
    event.preventDefault();
    modal.focus({ preventScroll: true });
    return;
  }

  const active = document.activeElement;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!modal.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

function initializeModalSystem() {
  document.querySelectorAll(".modalOverlay").forEach(modal => {
    prepareModalCard(modal);
    if (!modal.classList.contains("show")) modal.setAttribute("aria-hidden", "true");
  });
  document.addEventListener("keydown", handleModalKeyboard, true);
  document.querySelectorAll(".modalOverlay.show").forEach(modal => {
    openModal(modal.id);
  });
}

window.LingoFlowModalSystem = Object.freeze({
  open: openModal,
  close: closeModal,
  getTop: getTopOpenModal
});

function updateSettingsAccountSummary() {
  const authState = window.LingoFlowSupabaseAuth?.getState?.() || {};
  const authenticated = ["authenticated", "password-recovery"].includes(
    authState.status
  );
  const accountValue = document.getElementById("settingsAccountValue");
  const syncValue = document.getElementById("settingsSyncValue");
  const accountButton = document.getElementById("settingsAccountButton");
  const syncBadge = document.getElementById("favoriteSyncStatusBadge");

  const checking = authState.status === "authenticating" &&
    ["restoring-session", "validating-session"].includes(authState.reason);
  if (accountValue) {
    accountValue.textContent = checking ? "正在确认账号状态…" : authenticated
      ? (authState.user?.email || "已登录")
      : "未登录";
  }
  if (syncValue) {
    syncValue.textContent = checking ? "正在核验" : syncBadge?.textContent || (
      authenticated ? "正在检查收藏与学习状态同步…" : "数据保存在当前设备"
    );
  }
  if (accountButton) {
    accountButton.textContent = checking || authenticated ? "管理账号" : "登录 / 注册";
  }
  void window.LingoFlowArticleSyncConflictUI?.refresh?.();
}

function openAccountFromSettings() {
  closeModal("settingsModal", { restoreFocus: false });
  window.LingoFlowFavoriteAuthUI?.open?.(
    document.getElementById("accountButton")
  );
}

function openOfflineDictionaryFromSettings() {
  closeModal("settingsModal", { restoreFocus: false });
  openDictionaryGuide(document.getElementById("homeSettingsButton"));
}

function updateLegacyImportModePresentation() {
  const mode = document.getElementById("learningImportMode")?.value || "merge";
  const hint = document.getElementById("learningImportModeHint");
  if (!hint) return;
  hint.dataset.mode = mode;
  if (mode === "overwrite") {
    hint.textContent = "完全覆盖会替换当前旧版查询记录、阅读／朗读设置和旧格式收藏；当前收藏及其学习状态不受影响。导入前会再次确认。";
  } else if (mode === "preview") {
    hint.textContent = "导入前会先显示旧版查询事件和收藏数量，确认后再执行智能合并。";
  } else {
    hint.textContent = "智能合并会按事件 ID 去重，并保留当前收藏及其学习状态。";
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "未知";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;

  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }

  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

async function openSettings(section = "") {
  applyReadingPreferences();
  loadVoices();
  const disclosureId = section === "compatibility" ? "settingsCompatibilityDisclosure"
    : section === "offline" ? "settingsAdvancedDisclosure" : "";
  const disclosure = disclosureId && document.getElementById(disclosureId);
  if (disclosure) disclosure.open = true;
  openModal("settingsModal", {
    initialFocus: disclosure ? `#${disclosureId} > summary` : "#readerFontSize"
  });
  if (section === "offline" && disclosure) {
    const body = disclosure.closest(".modalBody");
    if (body) body.scrollTop += disclosure.getBoundingClientRect().top - body.getBoundingClientRect().top - 12;
  }
  updateSettingsAccountSummary();
  window.LingoFlowProgressSettings?.refresh();
  void window.LingoFlowProgressTrialUI?.refresh();
  updateLegacyImportModePresentation();

  const ready = await getECDICTMeta("ready");
  const count = await getECDICTMeta("count");
  const lemmaReady = await getECDICTMeta("lemma_ready");
  const lemmaCount = await getECDICTMeta("lemma_count");

  document.getElementById("settingsDictStatus").textContent =
    ready?.value
      ? `已导入 · ${count ? Number(count.value).toLocaleString() : "未知"} 条`
      : "未导入";

  document.getElementById("settingsLemmaStatus").textContent =
    lemmaReady?.value
      ? `已导入 · ${lemmaCount ? Number(lemmaCount.value).toLocaleString() : "未知"} 条映射`
      : "未导入";

  const offlineSummary = document.getElementById("settingsOfflineSummary");
  if (offlineSummary) {
    offlineSummary.textContent = ready?.value && lemmaReady?.value
      ? `已安装完整离线词典 · ${Number(count?.value || 0).toLocaleString()} 条词条`
      : "尚未完整安装；在线查词仍可正常使用。";
    offlineSummary.dataset.state = ready?.value && lemmaReady?.value
      ? "ready"
      : "optional";
  }

  const vocabCount = Object.keys(getVocabData()).length;
  const favoriteCount = getFavoriteRepository().count();

  document.getElementById("settingsVocabCount").textContent =
    `${vocabCount.toLocaleString()} 条查询记录`;
  document.getElementById("settingsVocabSize").textContent =
    `约 ${formatBytes(window.LingoFlowLocalData.QueryData.getVocabStorageBytes())}`;

  document.getElementById("settingsFavoriteCount").textContent =
    `${favoriteCount.toLocaleString()} 个收藏`;
  document.getElementById("settingsFavoriteSize").textContent =
    `约 ${formatBytes(getFavoriteStorageBytes())}`;

  const dictScan = await getECDICTMeta("scan_entries_bytes");
  const lemmaScan = await getECDICTMeta("scan_lemmas_bytes");
  const dictSource = await getECDICTMeta("source_file_size");
  const lemmaSource = await getECDICTMeta("lemma_source_file_size");

  document.getElementById("settingsDictSize").textContent = dictScan?.value
    ? `逻辑数据约 ${formatBytes(Number(dictScan.value))}`
    : dictSource?.value
      ? `导入源文件 ${formatBytes(Number(dictSource.value))}（可点“计算明细”）`
      : "旧版导入，点“计算明细”可估算";

  document.getElementById("settingsLemmaSize").textContent = lemmaScan?.value
    ? `逻辑数据约 ${formatBytes(Number(lemmaScan.value))}`
    : lemmaSource?.value
      ? `导入源文件 ${formatBytes(Number(lemmaSource.value))}（可点“计算明细”）`
      : "旧版导入，点“计算明细”可估算";

  const knownTotalBox = document.getElementById("settingsKnownTotal");
  const overheadBox = document.getElementById("settingsStorageOverhead");

  const vocabBytes = window.LingoFlowLocalData.QueryData.getVocabStorageBytes();
  const favoriteBytes = getFavoriteStorageBytes();
  const learningBytes = vocabBytes + favoriteBytes;

  const cachedKnownBytes =
    Number(dictScan?.value || 0) +
    Number(lemmaScan?.value || 0) +
    learningBytes;

  knownTotalBox.textContent = cachedKnownBytes > learningBytes
    ? `已知数据合计：约 ${formatBytes(cachedKnownBytes)}`
    : `已知数据合计：至少 ${formatBytes(learningBytes)}（点“计算明细”统计词库）`;

  const storageBox = document.getElementById("settingsStorage");

  if (navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const usage = Number(estimate.usage || 0);

      storageBox.textContent =
        `${formatBytes(usage)} 已使用 / ${formatBytes(estimate.quota || 0)} 可用配额`;

      if (cachedKnownBytes > learningBytes && usage > 0) {
        const other = Math.max(0, usage - cachedKnownBytes);
        overheadBox.textContent =
          `数据库开销 / 其他：约 ${formatBytes(other)}（浏览器估算）`;
      } else {
        overheadBox.textContent =
          "数据库开销 / 其他：计算词库明细后可估算";
      }
    } catch {
      storageBox.textContent = "浏览器未提供精确估算";
      overheadBox.textContent = "数据库开销 / 其他：无法估算";
    }
  } else {
    storageBox.textContent = "当前浏览器不支持存储估算";
    overheadBox.textContent = "数据库开销 / 其他：无法估算";
  }
}


async function estimateStoreBytes(storeName, onProgress) {
  const db = await openECDICTDatabase();
  const tx = db.transaction(storeName, "readonly");
  const store = tx.objectStore(storeName);

  return await new Promise((resolve, reject) => {
    let bytes = 0;
    let count = 0;
    const encoder = new TextEncoder();
    const req = store.openCursor();

    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve({ bytes, count });
        return;
      }

      const json = JSON.stringify(cursor.value);
      bytes += encoder.encode(json).length;
      count++;

      if (onProgress && count % 10000 === 0) onProgress(count);
      cursor.continue();
    };

    req.onerror = () => reject(req.error);
  });
}

async function scanStorageBreakdown() {
  const status = document.getElementById("storageScanStatus");
  const dictSize = document.getElementById("settingsDictSize");
  const lemmaSize = document.getElementById("settingsLemmaSize");

  try {
    status.textContent = "正在统计 ECDICT…";
    const dict = await estimateStoreBytes("entries", count => {
      status.textContent = `正在统计 ECDICT… ${count.toLocaleString()} 条`;
    });
    dictSize.textContent = `逻辑数据约 ${formatBytes(dict.bytes)} · ${dict.count.toLocaleString()} 条`;

    status.textContent = "正在统计 Lemma…";
    const lemma = await estimateStoreBytes("lemmas", count => {
      status.textContent = `正在统计 Lemma… ${count.toLocaleString()} 条`;
    });
    lemmaSize.textContent = `逻辑数据约 ${formatBytes(lemma.bytes)} · ${lemma.count.toLocaleString()} 条`;

    await setECDICTMeta("scan_entries_bytes", dict.bytes);
    await setECDICTMeta("scan_lemmas_bytes", lemma.bytes);

    const vocabBytes = window.LingoFlowLocalData.QueryData.getVocabStorageBytes();
    const favoriteBytes = getFavoriteStorageBytes();
    const knownTotal = dict.bytes + lemma.bytes + vocabBytes + favoriteBytes;

    document.getElementById("settingsKnownTotal").textContent =
      `已知数据合计：约 ${formatBytes(knownTotal)}`;

    if (navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        const usage = Number(estimate.usage || 0);
        const other = Math.max(0, usage - knownTotal);

        document.getElementById("settingsStorageOverhead").textContent =
          `数据库开销 / 其他：约 ${formatBytes(other)}（浏览器估算）`;

        document.getElementById("settingsStorage").textContent =
          `${formatBytes(usage)} 已使用 / ${formatBytes(estimate.quota || 0)} 可用配额`;
      } catch {
        document.getElementById("settingsStorageOverhead").textContent =
          "数据库开销 / 其他：无法估算";
      }
    }

    status.textContent =
      `统计完成：ECDICT + Lemma 逻辑数据约 ${formatBytes(dict.bytes + lemma.bytes)}`;
  } catch (error) {
    console.error(error);
    status.textContent = "统计失败，请稍后重试。";
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function setCurrentBackupStatus(message, state = "") {
  const status = document.getElementById("currentBackupStatus");
  if (!status) return;
  status.textContent = message;
  status.dataset.state = state;
}

async function exportCurrentBackup(button = null) {
  const exporter = window.LingoFlowBackupV2Export;
  if (typeof exporter?.exportBackup !== "function") {
    setCurrentBackupStatus("暂时无法导出备份，请稍后再试。", "error");
    return null;
  }

  if (button) button.disabled = true;
  setCurrentBackupStatus("正在整理完整数据备份…", "working");
  try {
    const result = await exporter.exportBackup();
    if (result?.status !== "ready" || !result.payload) {
      setCurrentBackupStatus("备份未能完整生成，本地数据没有改变。请稍后再试。", "error");
      return result || null;
    }
    const blob = new Blob([JSON.stringify(result.payload, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    downloadBlob(
      blob,
      `lingoflow-backup-v2-${new Date().toISOString().slice(0, 10)}.json`
    );
    setCurrentBackupStatus(
      "备份已导出。请将文件保存到安全的位置。",
      "success"
    );
    return result;
  } catch {
    setCurrentBackupStatus("暂时无法导出备份，请稍后再试。", "error");
    return null;
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

function formatCurrentBackupRestoreSummary(result) {
  const summary = result?.summary || {};
  const restored = Number(summary.restored || 0);
  const unchanged = Number(summary.unchanged || 0);
  const conflicts = Number(summary.conflicts || 0);
  if (result?.status === "completed-with-conflicts" || conflicts > 0) {
    return `备份已安全合并：恢复 ${restored} 项，保留 ${unchanged} 项未变，${conflicts} 项冲突继续保留本地版本。`;
  }
  return `备份已安全合并：恢复 ${restored} 项，${unchanged} 项无需更改。`;
}

async function importCurrentBackupFile(file) {
  if (!file) return null;
  const restorer = window.LingoFlowBackupV2;
  if (typeof restorer?.restoreBackup !== "function") {
    setCurrentBackupStatus("暂时无法导入备份，请稍后再试。", "error");
    return null;
  }

  setCurrentBackupStatus("正在检查备份文件…", "working");
  let envelope;
  try {
    const text = await file.text();
    envelope = JSON.parse(text);
  } catch {
    setCurrentBackupStatus("无法识别这个备份文件，本地数据没有改变。", "error");
    return null;
  }

  const confirmed = confirm(
    "导入会把备份中的文章、收藏、学习状态、查询记录和偏好安全合并到当前设备。遇到冲突会保留本地数据，不会执行完全覆盖。继续吗？"
  );
  if (!confirmed) {
    setCurrentBackupStatus("已取消导入，本地数据没有改变。", "info");
    return { status: "cancelled" };
  }

  try {
    setCurrentBackupStatus("正在安全合并备份…", "working");
    const result = await restorer.restoreBackup(envelope);
    if (!["completed", "completed-with-conflicts"].includes(result?.status)) {
      setCurrentBackupStatus("备份文件未通过检查，本地数据没有被覆盖。", "error");
      return result || null;
    }

    applyReadingPreferences();
    updateVocabBadges();
    refreshFavoriteUi();
    if (document.getElementById("vocabModal")?.classList.contains("show")) {
      renderVocabBook();
    }
    if (document.getElementById("favoritesModal")?.classList.contains("show")) {
      renderFavorites();
    }
    void refreshHomeContinueReading();
    setCurrentBackupStatus(formatCurrentBackupRestoreSummary(result), "success");
    return result;
  } catch {
    setCurrentBackupStatus("导入未能完成，请检查当前数据后再试。", "error");
    return null;
  }
}

async function exportLearningBackup() {
  // Legacy V0.5.x backup compatibility only. Current Favorite entities and
  // Favorite Learning State are intentionally outside this historical format.
  const backup = {
    app: "EnglishReader",
    backupType: "learning",
    version: "0.5.2",
    createdAt: new Date().toISOString(),
    vocab: getVocabData(),
    favorites: getLegacyFavoriteBackup().readSnapshot(),
    historyBaselines: getCompatibilityHistoryBaselinesMap(),
    queryEvents: getCompatibilityQueryEventsMap(),
    preferences: {
      speed: getSpeechRate(),
      reading: getReadingPreferences()
    }
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json;charset=utf-8"
  });

  downloadBlob(blob, `english-reader-learning-${new Date().toISOString().slice(0,10)}.json`);
  localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
  document.getElementById("backupReminder")?.classList.remove("show");
  document.getElementById("backupStatus").textContent =
    "旧版学习备份已导出；当前收藏及其学习状态不在此格式中。";
}

async function appendStoreToBackupParts(storeName, type, parts, statusEl, batchSize = 600) {
  const db = await openECDICTDatabase();
  const tx = db.transaction(storeName, "readonly");
  const store = tx.objectStore(storeName);

  return await new Promise((resolve, reject) => {
    let lines = [];
    let count = 0;
    const req = store.openCursor();

    req.onsuccess = () => {
      const cursor = req.result;

      if (!cursor) {
        if (lines.length) parts.push(lines.join("\n") + "\n");
        resolve(count);
        return;
      }

      lines.push(JSON.stringify({ type, data: cursor.value }));
      count++;

      if (lines.length >= batchSize) {
        parts.push(lines.join("\n") + "\n");
        lines = [];
      }

      if (statusEl && count % 20000 === 0) {
        statusEl.textContent = `正在打包 ${type}… ${count.toLocaleString()} 条`;
      }

      cursor.continue();
    };

    req.onerror = () => reject(req.error);
  });
}

async function exportFullBackup() {
  const status = document.getElementById("backupStatus");

  if (!confirm("完整备份会包含整个 ECDICT 和 Lemma，文件可能很大，并且导出需要一些时间。继续吗？")) return;

  try {
    status.textContent = "正在准备完整备份，请不要关闭页面…";
    const parts = [];

    parts.push(JSON.stringify({
      type: "header",
      app: "EnglishReader",
      version: "0.5.2",
      createdAt: new Date().toISOString()
    }) + "\n");

    parts.push(JSON.stringify({ type: "vocab", data: getVocabData() }) + "\n");
    parts.push(JSON.stringify({
      type: "favorites",
      data: getLegacyFavoriteBackup().readSnapshot()
    }) + "\n");
    parts.push(JSON.stringify({
      type: "historyBaselines",
      data: getCompatibilityHistoryBaselinesMap()
    }) + "\n");
    parts.push(JSON.stringify({
      type: "queryEvents",
      data: getCompatibilityQueryEventsMap()
    }) + "\n");
    parts.push(JSON.stringify({
      type: "preferences",
      data: {
        speed: getSpeechRate(),
        reading: getReadingPreferences()
      }
    }) + "\n");

    const entryCount = await appendStoreToBackupParts("entries", "entry", parts, status, 500);
    const lemmaCount = await appendStoreToBackupParts("lemmas", "lemma", parts, status, 1000);

    parts.push(JSON.stringify({
      type: "footer",
      entryCount,
      lemmaCount
    }) + "\n");

    status.textContent = "正在生成备份文件…";
    const blob = new Blob(parts, { type: "application/x-ndjson;charset=utf-8" });
    downloadBlob(blob, `english-reader-full-${new Date().toISOString().slice(0,10)}.erbackup`);
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
    document.getElementById("backupReminder")?.classList.remove("show");
    status.textContent =
      `✅ 旧版完整备份（legacy）已生成：ECDICT ${entryCount.toLocaleString()} 条，` +
      `Lemma ${lemmaCount.toLocaleString()} 条；当前收藏及其学习状态不在此格式中。`;
  } catch (error) {
    console.error(error);
    status.textContent = "❌ 完整备份失败：" + (error.message || "未知错误");
  }
}

async function importBackupFile(file, expectedType = "auto") {
  const status = document.getElementById("backupStatus");

  // Small JSON learning backup
  if (file.name.toLowerCase().endsWith(".json")) {
    if (expectedType === "full") {
      throw new Error("这里请选择 .erbackup 完整备份文件，而不是学习数据 JSON。");
    }

    const text = await file.text();
    const data = JSON.parse(text);

    if (data.app !== "EnglishReader" || data.backupType !== "learning") {
      throw new Error("不是有效的 English Reader 学习数据备份。");
    }

    const mode = document.getElementById("learningImportMode")?.value || "merge";

    if (mode === "preview") {
      const incomingEventCount = Object.keys(data.queryEvents || {}).length;
      const incomingLegacyFavoriteCount = Object.keys(data.favorites || {}).length;
      const currentEventCount = Object.keys(getCompatibilityQueryEventsMap()).length;
      const currentLegacyFavoriteCount = getLegacyFavoriteBackup().countSnapshot();

      const ok = confirm(
        `准备智能合并：\n\n` +
        `当前：${currentEventCount} 条 V0.5.2 查询事件，${currentLegacyFavoriteCount} 个旧格式收藏\n` +
        `导入：${incomingEventCount} 条 V0.5.2 查询事件，${incomingLegacyFavoriteCount} 个旧格式收藏\n\n` +
        `相同事件 ID 会自动去重；备份中的阅读／发音设置也会应用。` +
        `当前收藏及其学习状态不受影响。继续吗？`
      );
      if (!ok) return;
    }

    if (mode === "overwrite") {
      if (!confirm("完全覆盖会替换当前查询记录、阅读／发音设置和旧格式收藏，不影响当前收藏及其学习状态。确定继续吗？")) return;

      getLegacyFavoriteBackup().replaceSnapshot(data.favorites || {});
      setCompatibilityHistoryBaselinesMap(
        data.historyBaselines || convertLegacyBackupToBaseline(data, file)
      );
      setCompatibilityQueryEventsMap(data.queryEvents || {});
      if (!Object.keys(data.historyBaselines || {}).length && !Object.keys(data.queryEvents || {}).length) {
        setVocabData(data.vocab || {});
      } else {
        rebuildVocabFromMergeData();
      }
    } else {
      ensureHistoryMigration();

      const incomingBaselines = Object.keys(data.historyBaselines || {}).length
        ? data.historyBaselines
        : convertLegacyBackupToBaseline(data, file);

      setCompatibilityHistoryBaselinesMap(mergeUniqueMaps(
        getCompatibilityHistoryBaselinesMap(),
        incomingBaselines
      ));
      setCompatibilityQueryEventsMap(mergeUniqueMaps(
        getCompatibilityQueryEventsMap(),
        data.queryEvents || {}
      ));
      const legacyFavoriteBackup = getLegacyFavoriteBackup();
      legacyFavoriteBackup.replaceSnapshot(
        legacyFavoriteBackup.mergeSnapshots(
          legacyFavoriteBackup.readSnapshot(),
          data.favorites || {}
        )
      );
      rebuildVocabFromMergeData();
    }

    if (data.preferences?.reading || data.preferences?.speed) {
      const importedReading = { ...(data.preferences?.reading || {}) };
      if (!importedReading.speechRate && data.preferences?.speed) {
        importedReading.speechRate = normalizeSpeechRate(data.preferences.speed);
      }
      window.LingoFlowLocalData.PreferenceData.patch(importedReading);
      applyReadingPreferences();
    }

    const finalEventCount = Object.keys(getCompatibilityQueryEventsMap()).length;
    const finalLegacyFavoriteCount = getLegacyFavoriteBackup().countSnapshot();

    if (mode === "overwrite") {
      status.textContent =
        `✅ 已完全覆盖：当前 ${finalEventCount} 条查询事件，${finalLegacyFavoriteCount} 个旧格式收藏。`;
    } else {
      const incomingEventCount = Object.keys(data.queryEvents || {}).length;
      const incomingLegacyFavoriteCount = Object.keys(data.favorites || {}).length;

      status.textContent =
        `✅ 智能合并完成：导入包包含 ${incomingEventCount} 条查询事件、${incomingLegacyFavoriteCount} 个旧格式收藏；` +
        `合并后共有 ${finalEventCount} 条查询事件、${finalLegacyFavoriteCount} 个旧格式收藏。重复事件已自动去重。`;
    }
    return;
  }

  if (expectedType === "learning") {
    throw new Error("这里请选择由“导出学习数据”生成的 .json 文件。");
  }

  const preview = await file.slice(0, 4096).text();
  const firstLine = preview.split(/\r?\n/).find(line => line.trim());

  if (!firstLine) throw new Error("备份文件是空的。");

  let headerPreview;
  try {
    headerPreview = JSON.parse(firstLine);
  } catch {
    throw new Error("无法识别备份文件格式。");
  }

  if (headerPreview.type !== "header" || headerPreview.app !== "EnglishReader") {
    throw new Error("不是有效的 English Reader 完整备份。");
  }

  if (!confirm("恢复旧版完整备份会覆盖当前 ECDICT、Lemma、查询记录、阅读／发音设置和旧格式收藏，不影响当前收藏及其学习状态。确定继续吗？")) return;

  status.textContent = "正在清空旧词库…";
  await clearECDICTEntries();
  await clearLemmaEntries();

  const reader = file.stream().getReader();
  const decoder = new TextDecoder("utf-8");
  let carry = "";
  let entryBatch = [];
  let lemmaBatch = [];
  let vocab = null;
  let legacyFavorites = null;
  let historyBaselines = null;
  let queryEvents = null;
  let importedPreferences = null;
  let entries = 0;
  let lemmas = 0;
  let sawHeader = false;

  async function flush() {
    if (entryBatch.length) {
      await writeECDICTBatch(entryBatch);
      entries += entryBatch.length;
      entryBatch = [];
    }

    if (lemmaBatch.length) {
      await writeLemmaBatch(lemmaBatch);
      lemmas += lemmaBatch.length;
      lemmaBatch = [];
    }
  }

  async function processLine(line) {
    if (!line.trim()) return;
    const obj = JSON.parse(line);

    if (obj.type === "header") {
      if (obj.app !== "EnglishReader") throw new Error("备份文件格式不正确。");
      sawHeader = true;
      return;
    }

    if (obj.type === "vocab") {
      vocab = obj.data || {};
      return;
    }

    if (obj.type === "favorites") {
      legacyFavorites = obj.data || {};
      return;
    }

    if (obj.type === "historyBaselines") {
      historyBaselines = obj.data || {};
      return;
    }

    if (obj.type === "queryEvents") {
      queryEvents = obj.data || {};
      return;
    }

    if (obj.type === "preferences") {
      importedPreferences = obj.data || {};
      return;
    }

    if (obj.type === "entry" && obj.data) entryBatch.push(obj.data);
    if (obj.type === "lemma" && obj.data) lemmaBatch.push(obj.data);

    if (entryBatch.length >= 1200 || lemmaBatch.length >= 2200) {
      await flush();
      status.textContent = `正在恢复… ECDICT ${entries.toLocaleString()} / Lemma ${lemmas.toLocaleString()}`;
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    carry += decoder.decode(value, { stream: true });
    const lines = carry.split(/\r?\n/);
    carry = lines.pop() || "";

    for (const line of lines) await processLine(line);
  }

  carry += decoder.decode();
  if (carry.trim()) await processLine(carry);
  await flush();

  if (!sawHeader) throw new Error("没有找到备份文件头。文件可能损坏。");

  await setECDICTMeta("ready", entries > 0);
  await setECDICTMeta("count", entries);
  await setECDICTMeta("lemma_ready", lemmas > 0);
  await setECDICTMeta("lemma_count", lemmas);

  if (legacyFavorites) {
    getLegacyFavoriteBackup().replaceSnapshot(legacyFavorites);
  }

  if (historyBaselines || queryEvents) {
    setCompatibilityHistoryBaselinesMap(historyBaselines || {});
    setCompatibilityQueryEventsMap(queryEvents || {});
    rebuildVocabFromMergeData();
  } else if (vocab) {
    // Older full backups carried only the derived Vocab map. Preserve those
    // legacy facts explicitly before the modern Projector becomes authoritative.
    const importedBaselines = convertLegacyBackupToBaseline({
      createdAt: headerPreview.createdAt || "",
      vocab
    }, file);
    setCompatibilityHistoryBaselinesMap(importedBaselines);
    setCompatibilityQueryEventsMap({});
    if (!ensureHistoryMigration()) {
      const error = new Error(
        "Query History migration prerequisite could not be completed."
      );
      error.code = "query-history-migration-prerequisite-failed";
      throw error;
    }
    rebuildVocabFromMergeData();
  }

  if (importedPreferences?.reading || importedPreferences?.speed) {
    const restoredReading = { ...(importedPreferences?.reading || {}) };
    if (!restoredReading.speechRate && importedPreferences?.speed) {
      restoredReading.speechRate = normalizeSpeechRate(importedPreferences.speed);
    }
    window.LingoFlowLocalData.PreferenceData.replace(restoredReading);
    applyReadingPreferences();
  }

  await refreshDictionaryStatus();
  status.textContent =
    `✅ 旧版恢复完成：ECDICT ${entries.toLocaleString()} 条，Lemma ${lemmas.toLocaleString()} 条；` +
    "旧格式收藏已恢复到 legacy 兼容存储。";
}

document.getElementById("currentBackupFileInput")?.addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  const button = document.getElementById("currentBackupImportButton");
  if (button) button.disabled = true;
  try {
    await importCurrentBackupFile(file);
  } finally {
    event.target.value = "";
    if (button) button.disabled = false;
  }
});

document.getElementById("learningBackupFileInput").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    document.getElementById("backupStatus").textContent = "正在导入学习数据…";
    await importBackupFile(file, "learning");
  } catch (error) {
    console.error(error);
    document.getElementById("backupStatus").textContent =
      "❌ 学习数据导入失败：" + (error.message || "未知错误");
  } finally {
    event.target.value = "";
  }
});

document.getElementById("fullBackupFileInput").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    document.getElementById("backupStatus").textContent = "正在读取完整备份…";
    await runManualDictionaryTask(() => importBackupFile(file, "full"));
  } catch (error) {
    console.error(error);
    document.getElementById("backupStatus").textContent =
      "❌ 完整备份导入失败：" + (error.message || "未知错误");
  } finally {
    event.target.value = "";
  }
});

function openChangelog() {
  openModal("changelogModal");
}

async function deleteECDICTOnly() {
  if (!confirm("确定删除本地 ECDICT 词库吗？")) return;

  await runManualDictionaryTask(async () => {
    await clearECDICTEntries();
    await setECDICTMeta("ready", false);
    await setECDICTMeta("count", 0);
    await setECDICTMeta("scan_entries_bytes", 0);
  });

  await refreshDictionaryStatus();
  await openSettings();
}

async function deleteLemmaOnly() {
  if (!confirm("确定删除本地 Lemma 词形库吗？")) return;

  await runManualDictionaryTask(async () => {
    await clearLemmaEntries();
    await setECDICTMeta("lemma_ready", false);
    await setECDICTMeta("lemma_count", 0);
    await setECDICTMeta("scan_lemmas_bytes", 0);
  });

  await refreshDictionaryStatus();
  await openSettings();
}

async function deleteAllLocalDictionary() {
  if (!confirm("确定删除 ECDICT 和 Lemma 两个本地词库吗？查询记录和收藏都会保留。")) return;

  await runManualDictionaryTask(async () => {
    await clearECDICTEntries();
    await clearLemmaEntries();

    await setECDICTMeta("ready", false);
    await setECDICTMeta("count", 0);
    await setECDICTMeta("lemma_ready", false);
    await setECDICTMeta("lemma_count", 0);
    await setECDICTMeta("scan_entries_bytes", 0);
    await setECDICTMeta("scan_lemmas_bytes", 0);
  });

  await refreshDictionaryStatus();
  await openSettings();
}


document.getElementById("lemmaFileInput").addEventListener(
  "change",
  async function(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      await runManualDictionaryTask(() => importLemmaFile(file));
      await refreshDictionaryStatus({ forceGuide: true, manual: true });
    } catch (error) {
      console.error(error);
      document.getElementById("lemmaImportStatus").textContent =
        "❌ Lemma 导入失败：" + (error.message || "未知错误");
      setDictionarySetupState(
        "error",
        "Lemma 手动导入失败",
        error.message || "未知错误",
        { showRetry: true, showManual: true, hideProgress: true }
      );
    } finally {
      event.target.value = "";
    }
  }
);

/* =========================
   单词卡片
   ========================= */

let wordCardLookupRequestId = 0;

let readerGlossIndex = new Map();
function glossAt(start, end, phrase) {
  const hit = readerGlossIndex.get(start + ":" + end);
  return hit?.phrase === phrase && currentArticleText.slice(start, end) === hit.surface ? hit : null;
}

function renderGloss(box, hit) {
  box.replaceChildren();
  box.hidden = !hit;
  if (!hit) return;
  const label = document.createElement("span");
  label.className = "edDictLabel";
  label.textContent = "本文中";
  const lead = document.createElement("strong");
  lead.textContent = [hit.partOfSpeech, hit.meaningZh].filter(Boolean).join("  ");
  const detail = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = hit.definition ? "英文释义与来源" : "释义来源";
  detail.append(summary);
  const lines = [
    hit.phrase && hit.expression && hit.expression !== hit.surface ? hit.expression : "",
    hit.definition,
    hit.credit, hit.source.replace("原创候选稿", "原创"),
    "中文释义由 AI 辅助制作，未经人工专家审核。"
  ];
  for (const value of lines.filter(Boolean)) {
    const line = document.createElement("div");
    line.textContent = value;
    detail.append(line);
  }
  box.append(label, lead, detail);
  box.scrollTop = 0;
}

async function showWordCard(word, contextSentence = "", sourceType = "article", gloss = null) {
  const card = document.getElementById("wordCard");
  // Reserve space before clearing the old gloss. A longer definition can still
  // grow the sheet, and a fresh opening starts at its natural height.
  if (card.classList.contains("show") && matchMedia("(max-width: 820px)").matches) {
    card.style.setProperty("--word-card-floor", card.offsetHeight + "px");
  } else {
    card.style.removeProperty("--word-card-floor");
  }
  renderGloss(document.getElementById("readerGloss"), gloss);
  const quote = document.getElementById("lookupSentence");
  quote.textContent = gloss?.sentence || "";
  quote.hidden = !quote.textContent;
  const general = document.getElementById("otherMeanings");
  general.open = true;
  general.querySelector("summary").hidden = !gloss;
  // Only the query event receives the contextual definition. Favorites use the provider result.
  const forHistory = result => gloss
    ? { ...result, meaning: gloss.meaningZh, pos: gloss.partOfSpeech } : result;
  const lookupRequestId = ++wordCardLookupRequestId;
  const learning = startLearningLookup(sourceType === "article" ? contextSentence : "");
  const emptySide = document.getElementById("emptySide");
  const identity = card.querySelector(".dictionaryIdentity");
  const headword = document.getElementById("currentWord");
  const phonetic = document.getElementById("phonetic");
  const pronunciation = document.getElementById("wordCardPronunciation");
  const pos = document.getElementById("partOfSpeech");
  const meaning = document.getElementById("meaning");
  const morphology = {
    box: document.getElementById("morphologyBox"),
    relation: document.getElementById("morphologyRelation"),
    surface: document.getElementById("surfaceMeaning"),
    exchange: document.getElementById("exchangeList")
  };
  const ieltsBox = document.getElementById("ieltsBox");
  const ieltsText = document.getElementById("ieltsText");
  const statusBox = document.getElementById("dictionaryStatus");

  headword.textContent = word;
  setDictionaryPronunciationPresentation(
    identity,
    phonetic,
    pronunciation,
    "",
    word
  );
  setOptionalDictionaryText(pos, "");
  renderDictionaryText(meaning, "正在查询词典…");
  renderDictionaryMorphology(morphology, {
    relation: "",
    surfaceMeaning: "",
    exchangeItems: []
  });
  ieltsBox.style.display = "none";
  renderDictionaryText(ieltsText, "");
  statusBox.replaceChildren();
  card.dataset.lookupStatus = "loading";
  card.dataset.dictionarySource = "";
  card.setAttribute("aria-busy", "true");
  card.classList.add("dictionaryLoading");
  currentLookupState = {
    word,
    result: null,
    awaitingDictionary: Boolean(gloss),
    sentence: contextSentence || "",
    source: sourceType
  };
  updateFavoriteButton();

  emptySide.style.display = "none";
  card.classList.add("show");
  card.scrollTop = 0;
  card.querySelector(".cardHeader").scrollTop = 0;
  card.querySelector(".wordCardDetails").scrollTop = 0;
  document.body.classList.add("readerWordCardOpen");
  resetReaderHeaderScrollIntent();

  const outcome = await window.LingoFlowDictionaryLookupService.lookup({
    word,
    context: currentArticle?.personalOwner ? "" : contextSentence || ""
  });

  const metadata = await learning.metadata;
  if (lookupRequestId !== wordCardLookupRequestId || !learning.current() ||
      headword.textContent !== word) return;

  card.setAttribute("aria-busy", "false");
  card.classList.remove("dictionaryLoading");

  if (gloss && outcome.status !== "found") {
    currentLookupState.awaitingDictionary = false;
    updateFavoriteButton();
    addToVocab(word, forHistory(null), sourceType, metadata);
    card.dataset.lookupStatus = "found";
    renderDictionaryText(meaning, "通用词典暂无可用释义。");
    return;
  }

  if (outcome.status === "unavailable") {
    card.dataset.lookupStatus = "unavailable";
    renderDictionaryText(
      meaning,
      getDictionaryUnavailableMessage(outcome.reason)
    );
    renderDictionaryPrepareAction(statusBox, outcome.reason);
    return;
  }

  if (outcome.status === "found") {
    const result = toLegacyLookupResult(outcome);
    addToVocab(word, forHistory(result), sourceType, metadata);

    currentLookupState = {
      word,
      result,
      sentence: contextSentence || "",
      source: sourceType
    };
    updateFavoriteButton();

    const presentation = createDictionaryPresentation(word, result);
    headword.textContent = presentation.headword;
    setDictionaryPronunciationPresentation(
      identity,
      phonetic,
      pronunciation,
      presentation.phonetic,
      presentation.query
    );
    setOptionalDictionaryText(pos, gloss ? "" : presentation.pos);
    renderDictionaryText(
      meaning,
      presentation.meaning,
      "暂无中文释义",
      { relationLines: true }
    );
    renderDictionaryMorphology(morphology, presentation);
    card.dataset.lookupStatus = "found";
    card.dataset.dictionarySource = presentation.source;

    if (result.ielts) {
      ieltsBox.style.display = "block";
      renderDictionaryText(ieltsText, result.ielts);
    } else {
      ieltsBox.style.display = "none";
    }
  } else {
    currentLookupState = {
      word,
      result: null,
      sentence: contextSentence || "",
      source: sourceType
    };
    updateFavoriteButton();

    addToVocab(word, null, sourceType, metadata);

    card.dataset.lookupStatus = "not_found";
    setOptionalDictionaryText(phonetic, "");
    setOptionalDictionaryText(pos, "");
    renderDictionaryText(
      meaning,
      "暂未找到该词。你仍然可以收藏，并在“我的收藏”里补充释义、词性、上下文和备注。"
    );
    ieltsBox.style.display = "none";
    renderDictionaryMorphology(morphology, {
      relation: "",
      surfaceMeaning: "",
      exchangeItems: []
    });
    statusBox.textContent = "已记入查询记录";
  }
}

// At the end of a mobile article the viewport may extend into the extra
// space behind the sheet. Release it only once the viewport fits without it.
function releaseDictionarySpace() {
  const layout = document.getElementById("readerLayout");
  const extra = parseFloat(getComputedStyle(layout).paddingBottom);
  if (extra && document.body.classList.contains("readerActive") &&
      window.scrollY + document.documentElement.clientHeight > document.documentElement.scrollHeight - extra) {
    layout.classList.add("keepDictionarySpace");
    window.addEventListener("scroll", releaseDictionarySpace, { passive:true });
    return;
  }
  layout.classList.remove("keepDictionarySpace");
  window.removeEventListener("scroll", releaseDictionarySpace);
}

function closeWordCard() {
  wordCardLookupRequestId += 1;
  const card = document.getElementById("wordCard");
  card.classList.remove("show", "dictionaryLoading");
  card.setAttribute("aria-busy", "false");
  if (document.body.classList.contains("readerWordCardOpen")) releaseDictionarySpace();
  document.body.classList.remove("readerWordCardOpen");
  resetReaderHeaderScrollIntent();
  currentLookupState = { word: "", result: null, sentence: "", source: "" };
  updateFavoriteButton();

  if (window.innerWidth > 1190) {
    document.getElementById("emptySide").style.display = "block";
  }

  document.querySelectorAll(".word").forEach(el => {
    el.classList.remove("active");
  });
}

/* =========================
   文章处理
   ========================= */

function normalizeDraftSource(source = {}) {
  const sourceType = ["paste", "txt", "library"].includes(source.sourceType)
    ? source.sourceType
    : "paste";
  const normalized = { sourceType };

  if (sourceType === "library" && String(source.sourceId || "").trim()) {
    normalized.sourceId = String(source.sourceId).trim();
  }
  if (String(source.sourceTitle || "").trim()) {
    normalized.sourceTitle = String(source.sourceTitle).trim();
  }
  if (String(source.sourceAttribution || "").trim()) {
    normalized.sourceAttribution = String(source.sourceAttribution).trim();
  }

  return normalized;
}

function getArticleSource(article) {
  return normalizeDraftSource({
    sourceType: article?.sourceType,
    sourceId: article?.sourceId,
    sourceTitle: article?.sourceTitle,
    sourceAttribution: article?.sourceAttribution
  });
}

function getArticleSourceLabel(article) {
  if (article?.sourceType === "txt") {
    const filename = String(article.sourceTitle || "").trim();
    return filename ? `TXT 导入 · ${filename}` : "TXT 导入";
  }
  if (article?.sourceType === "library") return article.sourceId?.startsWith("featured:") ? "精选阅读" : "内置文章";
  return "粘贴文本";
}

function getArticleReadingStatus(article) {
  const progress = clampReadingProgress(article?.reading?.progress);
  const percent = Math.round(progress * 100);

  if (progress === 0 && !article?.reading?.updatedAt) {
    return hasOpenedArticle(article)
      ? { key: "opened", label: "已打开", progress, percent }
      : { key: "not-started", label: "未开始", progress, percent };
  }
  if (progress >= ARTICLE_COMPLETED_PROGRESS) {
    return { key: "completed", label: "已读完", progress, percent };
  }
  if (progress >= ARTICLE_NEAR_COMPLETE_PROGRESS) {
    return { key: "near-complete", label: "接近读完", progress, percent };
  }
  return { key: "reading", label: "阅读中", progress, percent };
}

function hasOpenedArticle(article) {
  return Boolean(article?.lastReadAt && article?.createdAt && article.lastReadAt > article.createdAt);
}

function articleOpenedAt(article) {
  const now = Date.now();
  // Creation initializes lastReadAt. Preserve evidence of an open in the same millisecond.
  return new Date(now === Date.parse(article.createdAt) ? now + 1 : now).toISOString();
}

function getArticleReadingLabel(article) {
  const status = getArticleReadingStatus(article);
  return status.key === "not-started" || status.key === "opened"
    ? status.label
    : `${status.label} · ${status.percent}%`;
}

function calculateArticleReadingSummary(articles) {
  const counts = {
    "not-started": 0,
    opened: 0,
    reading: 0,
    "near-complete": 0,
    completed: 0
  };
  const activeArticles = Array.isArray(articles)
    ? articles.filter(article => !article?.deletedAt)
    : [];

  activeArticles.forEach(article => {
    counts[getArticleReadingStatus(article).key] += 1;
  });

  return { total: activeArticles.length, counts };
}

function updateMyArticlesSummary(articles, deletedView = false) {
  const summaryElement = document.getElementById("myArticlesSummary");
  if (!summaryElement) return;

  if (deletedView || !Array.isArray(articles)) {
    summaryElement.hidden = true;
    summaryElement.textContent = "";
    return;
  }

  const summary = calculateArticleReadingSummary(articles);
  summaryElement.textContent =
    `共 ${summary.total} 篇 · 未开始 ${summary.counts["not-started"]} · ` +
    (summary.counts.opened ? `已打开 ${summary.counts.opened} · ` : "") +
    `阅读中 ${summary.counts.reading} · 接近读完 ${summary.counts["near-complete"]} · ` +
    `已读完 ${summary.counts.completed}`;
  summaryElement.hidden = false;
}

function filterMyArticlesByStatus(articles, filterKey = myArticlesFilter) {
  if (!Array.isArray(articles)) return [];
  if (filterKey === "all") return articles;
  return articles.filter(article => getArticleReadingStatus(article).key === filterKey);
}

function normalizeArticleSearchText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function articleMatchesSearch(article, normalizedQuery) {
  if (!normalizedQuery) return true;

  if (normalizeArticleSearchText(article?.title).includes(normalizedQuery)) {
    return true;
  }

  if (article?.sourceType !== "txt" && article?.sourceType !== "library") {
    return false;
  }

  return normalizeArticleSearchText(article?.sourceTitle).includes(normalizedQuery);
}

function filterMyArticlesBySearch(articles, normalizedQuery = myArticlesSearchQuery) {
  if (!Array.isArray(articles)) return [];
  if (!normalizedQuery) return articles;
  return articles.filter(article => articleMatchesSearch(article, normalizedQuery));
}

function getContinueReadingArticle(articles) {
  if (!Array.isArray(articles)) return null;

  return articles
    .filter(article => {
      if (article?.deletedAt) return false;
      const statusKey = getArticleReadingStatus(article).key;
      return statusKey === "reading" || statusKey === "near-complete";
    })
    .sort((a, b) => String(b.lastReadAt || "").localeCompare(String(a.lastReadAt || "")))[0]
    || null;
}

function renderHomeRecentReading(articles) {
  const section = document.getElementById("homeRecentReading");
  const list = document.getElementById("homeRecentList");
  const template = document.getElementById("homeRecentRow");
  const recent = articles.filter(article => !article.deletedAt && (
    article.reading?.updatedAt || hasOpenedArticle(article)
  )).slice(0, 4);

  list.replaceChildren(...recent.map(article => {
    const entry = template.content.firstElementChild.cloneNode(true);
    const button = entry.querySelector("button");
    entry.querySelector(".learningRecentName").textContent = article.title || "未命名文章";
    entry.querySelector(".learningRecentStatus").textContent = getArticleReadingLabel(article);
    button.addEventListener("click", () => void openSavedArticle(article.id));
    return entry;
  }));
  section.hidden = !recent.length;
}

function renderHomeRecentFavorites(records) {
  const section = document.getElementById("homeRecentFavorites");
  const list = document.getElementById("homeFavoriteList");
  if (!section || !list) return;
  const favorites = records.filter(favorite => favorite.type === "word").slice(0, 3);
  list.replaceChildren(...favorites.map(favorite => {
    const entry = document.createElement("li");
    const word = document.createElement("strong");
    const meaning = document.createElement("span");
    entry.className = "learningFavoriteRow";
    word.textContent = favorite.displayText || favorite.text;
    meaning.className = "learningFavoriteMeaning";
    meaning.textContent = getDictionaryPresentationLines(favorite.meaning)[0] || "";
    entry.append(word, meaning);
    return entry;
  }));
  section.hidden = !favorites.length;
}

function getHomeArticleExcerpt(content, title) {
  const text = String(content || "").trimStart();
  const firstBreak = text.indexOf("\n");
  const body = firstBreak > 0 && text.slice(0, firstBreak).trim() === title
    ? text.slice(firstBreak + 1).trimStart()
    : text;
  const excerpt = body.slice(0, 310).replace(/\s+/g, " ").trimEnd();
  return body.length > 310 ? excerpt + "…" : excerpt;
}

let homeReadingRenderVersion = 0;
let homeReviewGeneration = 0;

async function refreshHomeReview() {
  const generation = ++homeReviewGeneration;
  const home = document.getElementById("learningHome");
  const card = document.getElementById("homeReviewCard");
  const button = document.getElementById("homeReviewButton");
  const intro = document.getElementById("homeLearningIntro");
  const hasReading = !document.getElementById("homeRecentReading").hidden ||
    !document.getElementById("homeContinueReading").hidden;
  function renderState(hasRecords) {
    const returning = hasReading || hasRecords;
    home.dataset.learningState = returning ? "returning" : "first";
    intro.hidden = returning;
  }
  card.hidden = true;
  renderHomeRecentFavorites([]);
  if (home.hidden) return;
  renderState(false);
  try {
    const scope = await readLearningScope();
    if (!scope || generation !== homeReviewGeneration) return;
    const [{ buildReviewMaterials }, { learningQueries, listAttempts }] = await Promise.all([
      import("./review-materials.mjs?v=1.1"), import("./learning-memory.mjs?v=recommendations-v1")
    ]);
    const attempts = await listAttempts(scope.owner, { create: false });
    const latest = await readLearningScope();
    if (home.hidden || generation !== homeReviewGeneration || latest?.owner !== scope.owner ||
        latest.includeWorkspace !== scope.includeWorkspace) return;
    const data = getLearningData(scope);
    const queries = learningQueries(data.queryEvents, data.baselines, scope, data.project);
    const hasRecords = Boolean(queries.length || attempts.length || data.favorites.length);
    renderState(hasRecords);
    renderHomeRecentFavorites(data.favorites);
    if (!hasRecords) return;
    const options = [
      ["word", "回忆查过的单词", "用中文提示回忆查过或收藏的单词。"],
      ["cloze", "回到原文填空", "用真实查词或收藏的语境练习。"],
      ["phrase", "回忆收藏的短语", "用中文含义提示，回忆收藏过的英文表达。"]
    ];
    const [mode, label, description] = options.find(([type]) => buildReviewMaterials(type, data, scope).length)
      || ["", "查看学习档案", "回顾本机的查词、收藏和练习记录。"];
    button.dataset.learningView = mode ? "practice" : "memory";
    button.dataset.review = mode;
    button.textContent = label;
    document.getElementById("homeReviewDescription").textContent = description;
    card.hidden = false;
  } catch {
    // Reading and navigation remain available if the optional archive cannot be opened.
  }
}

async function refreshHomeContinueReading(articles = null) {
  const container = document.getElementById("homeContinueReading");
  const start = document.getElementById("learningStartCard");
  const progress = document.getElementById("homeContinueProgress");
  const button = document.getElementById("homeContinueButton");
  const titleElement = document.getElementById("homeContinueTitle");
  const metaElement = document.getElementById("homeContinueMeta");
  const preview = document.getElementById("homeContinuePreview");
  const excerptElement = document.getElementById("homeContinueExcerpt");
  if (!container || !start || !progress || !button || !titleElement || !metaElement) return false;

  const renderVersion = ++homeReadingRenderVersion;
  try {
    const library = window.LingoFlowArticleLibrary;
    if (!library) throw new Error("article_library_unavailable");
    const availableArticles = Array.isArray(articles)
      ? articles
      : await library.listArticles();
    if (renderVersion !== homeReadingRenderVersion) return false;
    renderHomeRecentReading(availableArticles);
    const article = getContinueReadingArticle(availableArticles) ??
      availableArticles.find(item => !item.deletedAt && getArticleReadingStatus(item).key === "opened");

    if (!article) {
      container.hidden = true;
      start.hidden = false;
      button.disabled = false;
      delete button.dataset.articleId;
      button.removeAttribute("aria-label");
      titleElement.textContent = "";
      metaElement.textContent = "";
      container.dispatchEvent(new Event("editions:resume"));
      void refreshHomeReview();
      return false;
    }

    const title = article.title || "未命名文章";
    const status = getArticleReadingStatus(article);
    container.hidden = false;
    start.hidden = true;
    button.disabled = false;
    button.dataset.articleId = article.id;
    button.dataset.featuredId = article.sourceType === "library" && article.sourceId?.startsWith("featured:")
      ? article.sourceId.slice(9) : "";
    button.setAttribute("aria-label", `继续阅读文章：${title}，${status.key === "opened" ? "已打开" : `已阅读 ${status.percent}%`}`);
    titleElement.textContent = title;
    metaElement.textContent = status.key === "opened" ? "已打开" : `已阅读 ${status.percent}%`;
    progress.hidden = status.key === "opened";
    progress.value = status.percent;
    excerptElement.textContent = getHomeArticleExcerpt(article.content, title);
    preview.hidden = !excerptElement.textContent;
    container.dispatchEvent(new Event("editions:resume"));
    void refreshHomeReview();
    return true;
  } catch (_) {
    if (renderVersion !== homeReadingRenderVersion) return false;
    renderHomeRecentReading([]);
    container.hidden = true;
    start.hidden = false;
    delete button.dataset.articleId;
    container.dispatchEvent(new Event("editions:resume"));
    void refreshHomeReview();
    return false;
  }
}

async function continueReadingFromHome() {
  const button = document.getElementById("homeContinueButton");
  const articleId = button?.dataset.articleId;
  if (!button || !articleId || button.disabled) return false;

  button.disabled = true;
  const opened = await openSavedArticle(articleId);
  if (!opened) button.disabled = false;
  return opened;
}

function updateMyArticlesFilterUI(deletedView = false) {
  const filterGroup = document.getElementById("myArticlesFilters");
  if (!filterGroup) return;

  filterGroup.hidden = deletedView;
  filterGroup.querySelectorAll("[data-filter]").forEach(button => {
    button.setAttribute(
      "aria-pressed",
      String(!deletedView && button.dataset.filter === myArticlesFilter)
    );
  });
}

function updateMyArticlesSearchUI(deletedView = false) {
  const container = document.getElementById("myArticlesSearch");
  if (container) container.hidden = deletedView;
}

function cancelMyArticlesSearchDebounce() {
  if (myArticlesSearchTimer === null) return;
  clearTimeout(myArticlesSearchTimer);
  myArticlesSearchTimer = null;
}

function resetMyArticlesSearchState() {
  cancelMyArticlesSearchDebounce();
  myArticlesSearchQuery = "";
  myArticlesSearchComposing = false;
  myArticlesRenderVersion += 1;

  const input = document.getElementById("myArticlesSearchInput");
  if (input) input.value = "";
}

function applyMyArticlesSearchInput(value, force = false) {
  const normalizedQuery = normalizeArticleSearchText(value);
  if (!force && normalizedQuery === myArticlesSearchQuery) return;

  cancelMyArticlesSearchDebounce();
  myArticlesSearchQuery = normalizedQuery;
  myArticlesRenderVersion += 1;

  if (myArticlesView !== "active") return;
  if (!normalizedQuery) {
    void renderMyArticles();
    return;
  }

  myArticlesSearchTimer = setTimeout(() => {
    myArticlesSearchTimer = null;
    if (myArticlesView === "active" &&
        document.getElementById("myArticlesModal")?.classList.contains("show")) {
      void renderMyArticles();
    }
  }, MY_ARTICLES_SEARCH_DEBOUNCE_MS);
}

function handleMyArticlesSearchInput(event) {
  if (myArticlesSearchComposing || event?.isComposing) return;
  const input = event?.target || document.getElementById("myArticlesSearchInput");
  applyMyArticlesSearchInput(input?.value || "");
}

function handleMyArticlesSearchCompositionStart() {
  myArticlesSearchComposing = true;
  cancelMyArticlesSearchDebounce();
  myArticlesRenderVersion += 1;
}

function handleMyArticlesSearchCompositionEnd(value) {
  myArticlesSearchComposing = false;
  applyMyArticlesSearchInput(value, true);
}

function createMyArticlesHistorySessionId() {
  if (window.crypto?.randomUUID) return `my-articles:${window.crypto.randomUUID()}`;
  return `my-articles:${Date.now()}:${Math.random().toString(36).slice(2)}`;
}

function getHistoryStateObject(state = history.state) {
  return state && typeof state === "object" && !Array.isArray(state) ? state : {};
}

function getAppNavigationState(state = history.state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;

  const navigation = state[APP_NAVIGATION_HISTORY_KEY];
  if (!navigation || typeof navigation !== "object" ||
      navigation.version !== APP_NAVIGATION_HISTORY_VERSION ||
      !Number.isInteger(navigation.depth) || navigation.depth < 0) {
    return null;
  }

  if (["home", "import", "practice", "featured", "memory"].includes(navigation.view)) {
    return {
      version: APP_NAVIGATION_HISTORY_VERSION,
      view: navigation.view,
      depth: navigation.depth
    };
  }

  if (navigation.view === "reader") {
    if (typeof navigation.articleId !== "string" || !navigation.articleId.trim()) {
      return null;
    }
    return {
      version: APP_NAVIGATION_HISTORY_VERSION,
      view: "reader",
      depth: navigation.depth,
      articleId: navigation.articleId
    };
  }

  if (navigation.view === "article-library") {
    const expectedLibraryDepth = navigation.libraryView === "active"
      ? 1
      : (navigation.libraryView === "deleted" ? 2 : 0);
    if (!expectedLibraryDepth || navigation.libraryDepth !== expectedLibraryDepth ||
        typeof navigation.sessionId !== "string" || !navigation.sessionId) {
      return null;
    }
    return {
      version: APP_NAVIGATION_HISTORY_VERSION,
      view: "article-library",
      depth: navigation.depth,
      libraryView: navigation.libraryView,
      libraryDepth: expectedLibraryDepth,
      sessionId: navigation.sessionId,
      ...(["import", "practice", "featured", "memory"].includes(navigation.workspaceView) ? { workspaceView: navigation.workspaceView } : {})
    };
  }

  return null;
}

function getLegacyMyArticlesHistoryMarker(state = history.state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;

  const marker = state[LEGACY_MY_ARTICLES_HISTORY_KEY];
  if (!marker || typeof marker !== "object" ||
      marker.version !== MY_ARTICLES_HISTORY_VERSION ||
      typeof marker.sessionId !== "string" || !marker.sessionId) {
    return null;
  }

  const expectedDepth = marker.view === "active"
    ? 1
    : (marker.view === "deleted" ? 2 : 0);
  if (!expectedDepth || marker.depth !== expectedDepth) return null;

  return {
    version: MY_ARTICLES_HISTORY_VERSION,
    view: marker.view,
    depth: expectedDepth,
    sessionId: marker.sessionId
  };
}

function createHomeNavigationState(depth = 0) {
  return {
    version: APP_NAVIGATION_HISTORY_VERSION,
    view: "home",
    depth
  };
}

function createNavigationHistoryState(navigation, state = history.state) {
  const nextState = { ...getHistoryStateObject(state) };
  delete nextState[LEGACY_MY_ARTICLES_HISTORY_KEY];
  delete nextState.wordSheet;
  delete nextState.wordVisit;
  nextState[APP_NAVIGATION_HISTORY_KEY] = navigation;
  return nextState;
}

function replaceAppNavigationState(navigation) {
  history.replaceState(createNavigationHistoryState(navigation), "");
  return navigation;
}

function pushAppNavigationState(navigation) {
  history.pushState(createNavigationHistoryState(navigation), "");
  return navigation;
}

function getMyArticlesHistoryMarker(state = history.state) {
  const navigation = getAppNavigationState(state);
  if (!navigation || navigation.view !== "article-library") return null;

  return {
    version: MY_ARTICLES_HISTORY_VERSION,
    view: navigation.libraryView,
    depth: navigation.libraryDepth,
    sessionId: navigation.sessionId
  };
}

function pushMyArticlesHistoryState(view) {
  const currentNavigation = getAppNavigationState();
  const libraryDepth = view === "deleted" ? 2 : 1;
  const workspaceView = document.getElementById("inputPanel").dataset.view;
  const navigation = {
    version: APP_NAVIGATION_HISTORY_VERSION,
    view: "article-library",
    depth: (currentNavigation?.depth || 0) + 1,
    libraryView: view,
    libraryDepth,
    sessionId: myArticlesHistorySessionId,
    ...(["import", "practice", "featured", "memory"].includes(workspaceView) ? { workspaceView } : {})
  };

  pushAppNavigationState(navigation);
  return getMyArticlesHistoryMarker();
}

// View state only. Keep private search text out of browser history and disk.
let libraryReturn;
function leaveLibraryForReader() {
  const modal = document.getElementById("myArticlesModal");
  if (modal.classList.contains("show") && myArticlesView === "active") {
    libraryReturn = {
      sessionId: myArticlesHistorySessionId,
      source: document.getElementById("edSource").value,
      search: document.getElementById("myArticlesSearchInput").value,
      filter: myArticlesFilter,
      top: modal.querySelector(".myArticlesModalCard").scrollTop
    };
  }
  hideMyArticlesModalUI();
}

function hideMyArticlesModalUI() {
  myArticlesRenderVersion++;
  document.getElementById("myArticlesList").replaceChildren();
  document.getElementById("edSource").value = "";
  finishModalClose("myArticlesModal");
  resetMyArticlesSearchState();
  myArticlesFilter = "all";
  myArticlesView = "active";
  updateMyArticlesViewUI();
}

async function applyMyArticlesHistoryState(marker, options = {}) {
  const modal = document.getElementById("myArticlesModal");
  if (!modal || !marker) return false;

  const wasOpen = modal.classList.contains("show");
  myArticlesHistorySessionId = marker.sessionId;
  myArticlesHistoryNavigationPending = false;
  cancelMyArticlesSearchDebounce();

  const returning = !wasOpen && marker.view === "active" &&
    libraryReturn?.sessionId === marker.sessionId ? libraryReturn : null;
  if (!wasOpen || options.resetSessionState) {
    resetMyArticlesSearchState();
    myArticlesFilter = returning?.filter ?? "all";
    if (returning) {
      document.getElementById("edSource").value = returning.source;
      document.getElementById("myArticlesSearchInput").value = returning.search;
      myArticlesSearchQuery = normalizeArticleSearchText(returning.search);
    }
  }

  myArticlesView = marker.view;
  openModal("myArticlesModal", { initialFocus: matchMedia("(max-width: 660px)").matches ? ".iconClose" : "#myArticlesSearchInput" });
  updateMyArticlesViewUI();
  setMyArticlesMessage("正在读取文章…", "loading");

  if (!wasOpen) await flushReadingProgress();
  const rendering = renderMyArticles();
  const version = myArticlesRenderVersion;
  await rendering;
  if (returning && returning === libraryReturn && version === myArticlesRenderVersion &&
      modal.classList.contains("show")) {
    modal.querySelector(".myArticlesModalCard").scrollTop = returning.top;
    libraryReturn = null;
  }
}

function closeMyArticlesModal() {
  const modal = document.getElementById("myArticlesModal");
  if (!modal?.classList.contains("show") || myArticlesHistoryNavigationPending) {
    return false;
  }

  const marker = getMyArticlesHistoryMarker();
  if (!marker || marker.sessionId !== myArticlesHistorySessionId) {
    hideMyArticlesModalUI();
    return true;
  }

  myArticlesHistoryNavigationPending = true;
  hideMyArticlesModalUI();
  history.go(-marker.depth);
  return true;
}

function returnToActiveMyArticlesView() {
  if (myArticlesHistoryNavigationPending) return false;

  const marker = getMyArticlesHistoryMarker();
  if (marker?.view === "deleted" &&
      marker.sessionId === myArticlesHistorySessionId) {
    myArticlesHistoryNavigationPending = true;
    history.back();
    return true;
  }

  myArticlesView = "active";
  updateMyArticlesViewUI();
  void renderMyArticles();
  return true;
}

function closeTransientNavigationUI() {
  closeReaderPopovers();
  closeWordCard();
  hidePhraseSelectionToolbar(true);
  hideSearchSuggestions();
  if (document.getElementById("learningSidebar")?.classList.contains("show")) {
    closeModal("learningSidebar", { restoreFocus: false });
  }
  TRANSIENT_NAVIGATION_MODAL_IDS.forEach(id => {
    finishModalClose(id, { restoreFocus: false });
  });
}

function hasOpenTransientModal() {
  return TRANSIENT_NAVIGATION_MODAL_IDS.some(id =>
    document.getElementById(id)?.classList.contains("show")
  );
}

function isReaderViewActive() {
  return document.body.classList.contains("readerActive") ||
    document.getElementById("readerLayout")?.classList.contains("show");
}

let practicePage;
let practicePageLoad;
let featuredPage;
let featuredPageLoad;

function getLearningAccount(state = window.LingoFlowSupabaseAuth?.getState()) {
  return state?.status === "authenticated" ? state.user?.id ?? null : null;
}

function getLearningOwner(state = window.LingoFlowSupabaseAuth?.getState()) {
  if (state?.status === "authenticated" && /^[a-zA-Z0-9-]{1,120}$/.test(state.user?.id ?? "")) {
    return `account:${state.user.id}`;
  }
  if (state?.status === "signed-out" ||
      (state?.status === "unavailable" && state.reason === "public-config-unavailable")) return "guest";
  return null;
}

let learningOwner = getLearningOwner();
let learningIdentityEpoch = 0;
window.addEventListener("lingoflow:auth-state", event => {
  const next = getLearningOwner(event.detail);
  if (learningOwner !== next) {
    learningIdentityEpoch++;
    libraryReturn = null;
    if (!document.getElementById("learningArchive").hidden) void selectJournal("review", false);
    if (document.getElementById("myArticlesModal").classList.contains("show")) void renderMyArticles();
    showPersonal(!document.getElementById("learningArchive").hidden && !isReaderViewActive());
    if (currentArticle?.personalOwner) {
      closeWordCard();
      document.getElementById("article").replaceChildren();
      void openLearningView("home");
    }
  }
  learningOwner = next;
  if (!document.getElementById("learningHome").hidden) void refreshHomeReview();
});

async function readLearningScope() {
  const owner = getLearningOwner();
  const epoch = learningIdentityEpoch;
  if (!owner) return null;
  try {
    const [binding, transition] = await Promise.all([
      window.LingoFlowSyncStateRepository.getWorkspaceBinding(),
      window.LingoFlowArticleLibrary.getWorkspaceTransition()
    ]);
    if (transition || owner !== getLearningOwner() || epoch !== learningIdentityEpoch ||
        !["missing", "ready"].includes(binding.status)) return null;
    const boundOwner = binding.binding?.ownerId ? `account:${binding.binding.ownerId}` : null;
    if (owner !== "guest" && boundOwner && owner !== boundOwner) return null;
    return { owner, bindingId: binding.binding?.bindingId ?? null, includeWorkspace: boundOwner === owner || (owner === "guest" && binding.status === "missing") };
  } catch {
    return null;
  }
}

function startLearningLookup(sentence = "") {
  const articleId = activeArticleId;
  const title = readerArticleTitleState;
  const epoch = learningIdentityEpoch;
  const owner = getLearningOwner();
  return {
    current: () => learningIdentityEpoch === epoch && getLearningOwner() === owner,
    metadata: readLearningScope().then(scope => ({
      learningOwner: scope?.owner ?? "unassigned",
      ...(scope?.includeWorkspace && articleId && title?.trim() && sentence.trim() ? {
        readerContext: { articleId, title: title.trim().slice(0, 240), sentence: sentence.trim().slice(0, 600) }
      } : {})
    }))
  };
}

let learningArchivePage;
let learningArchiveLoad;
function getLearningData(scope) {
  return {
    queryEvents: getQueryEventRepository().list(),
    baselines: scope.includeWorkspace ? getHistoryBaselineRepository().list() : [],
    favorites: scope.includeWorkspace ? window.LingoFlowFavoriteRepository.list().map(item =>
      item.context ? item : {...item, context:privateExcerpt(item.id)}) : [],
    project: getQueryHistoryProjector().project
  };
}

async function readReadingRecommendationProfile() {
  const epoch = learningIdentityEpoch;
  const scope = await readLearningScope();
  if (!scope) return null;
  const { learningQueries, listAttempts } = await import("./learning-memory.mjs?v=recommendations-v1");
  const [attempts, localArticles] = await Promise.all([
    listAttempts(scope.owner, { create: false }),
    scope.includeWorkspace ? window.LingoFlowArticleLibrary.listArticles({ includeDeleted: true }) : []
  ]);
  const current = await readLearningScope();
  if (epoch !== learningIdentityEpoch || current?.owner !== scope.owner ||
      current.includeWorkspace !== scope.includeWorkspace) return null;
  const data = getLearningData(scope);
  return {
    owner: scope.owner, attempts, localArticles, favorites: data.favorites,
    queries: learningQueries(data.queryEvents, data.baselines, scope, data.project)
  };
}

let privateDraft;
async function openPrivateReader(id, fromHistory = false) {
  const epoch = learningIdentityEpoch;
  const generation = ++readerOpenGeneration;
  const view = getAppNavigationState()?.view;
  const scope = await readLearningScope();
  if (!scope || !id.startsWith("personal:")) return false;
  const { getPrivate } = await import("./personal-store.mjs");
  const { parsePersonal } = await import("./personal-content.mjs?v=1.1");
  await flushReadingProgress();
  const row = await getPrivate(scope.owner,id);
  if (!row || generation !== readerOpenGeneration || epoch !== learningIdentityEpoch || scope.owner !== getLearningOwner() ||
      getAppNavigationState()?.view !== view || (!fromHistory && view !== "memory" &&
        !(view === "article-library" && document.getElementById("myArticlesModal").classList.contains("show")))) return false;
  const { article, glossIndex } = parsePersonal(JSON.stringify(row.data));
  if (view === "article-library") leaveLibraryForReader();
  closeWordCard();
  privateDraft ??= { activeArticleId, currentArticle, articleDraftMode };
  activeArticleId = id;
  currentArticle = { id, personalOwner:scope.owner, title:article.title, reading:row.reading };
  articleDraftMode = "personal";
  initializeReadingProgressSession(currentArticle);
  if (!fromHistory) pushReaderHistoryState(id);
  await renderArticleText(article.content,{ glossIndex, articleTitle:article.title, featured:article, restoreReading:row.reading });
  return true;
}

let personalGeneration = 0;
let personalReady;
function showPersonal(visible) {
  const generation = ++personalGeneration;
  const root = document.getElementById("personalReading");
  root.replaceChildren();
  if (!visible) return;
  const current = () => generation === personalGeneration;
  personalReady = import("./personal-page.mjs?v=1.1").then(page => page.mountPersonal(root,{
    current, readLearningScope, readReadingRecommendationProfile, openPrivateReader,
    onRemove: () => { if (current()) void learningArchivePage?.refresh(); },
    openLearningView, openLingoTypePractice, getLearningOwner
  })).catch(() => { if (current()) root.textContent = "暂时无法打开本机短文。"; });
}

// A context visit is transient. Only a navigation flag enters browser history.
let wordVisit;
function backToWord() {
  if (!wordVisit || wordVisit.leaving) return;
  wordVisit.leaving = true;
  history.back();
}

function stopWordVisit(discard) {
  const trip = wordVisit;
  if (!trip) return;
  wordVisit = null;
  trip.cleanup(discard);
  window.scrollTo({ top:trip.y, behavior:"instant" });
  return trip;
}

async function startWordVisit({ match, item, valid, resume },scope,signal) {
  if (wordVisit || !history.state?.wordSheet) return false;
  const controller = item ? await loadPracticePage() : null;
  if (!item) await flushReadingProgress();
  if (!await valid() || signal.aborted || wordVisit || !history.state?.wordSheet) return false;
  const modal = document.getElementById("wordProfile");
  const body = modal.querySelector(".modalBody");
  if (!history.state.wordVisit) history.pushState({...history.state,wordVisit:true},"");
  const trip = wordVisit = { y:window.scrollY, resume, status:{} };
  if (item) {
    // Move the existing workspace instead of duplicating its controls or IDs.
    const practice = document.getElementById("learningPractice");
    const slot = document.createComment("LingoType");
    practice.replaceWith(slot);
    // Keep keyboard-driven scrolling in the exercise, away from the returning profile.
    const questionBody = body.cloneNode(false);
    questionBody.append(practice);
    body.replaceWith(questionBody);
    body.replaceChildren();
    practice.hidden = false;
    const close = modal.querySelector(".iconClose");
    close.setAttribute("aria-label","返回词汇档案");
    trip.cleanup = discard => {
      controller.unmount({discard});
      practice.hidden = true;
      slot.replaceWith(practice);
      questionBody.replaceWith(body);
      close.setAttribute("aria-label","关闭词汇档案");
    };
    controller.mount();
    if (!controller.startTarget(item,scope,backToWord,trip.status)) backToWord();
    return true;
  }

  // Do not open/save a library copy, mark an article read or start a progress
  // session. Even deliberate scrolling here must leave both checkpoints alone.
  const { source, span } = match;
  const previous = { activeArticleId, currentArticle, articleDraftMode };
  finishModalClose("wordProfile",{restoreFocus:false,suspend:true});
  clearReadingProgressSession();
  activeArticleId = source.id || null;
  currentArticle = { id:activeArticleId, title:source.title,
    ...(source.private ? {personalOwner:scope.owner} : {}) };
  articleDraftMode = "context";
  document.body.classList.add("wpReading");
  const back = document.querySelector(".readerBackText");
  back.textContent = "词汇档案";
  trip.cleanup = () => {
    ++readingPositionRenderToken;
    cancelReadingInput();
    hidePhraseSelectionToolbar(true);
    closeWordCard();
    cancelEnglishSpeech();
    readerGlossIndex = new Map();
    currentArticleText = "";
    document.getElementById("article").replaceChildren();
    for (const id of ["readerHeading","readerSubtitle","readerArticleMeta","readerArticleTitle"]) {
      document.getElementById(id).textContent = "";
    }
    ({ activeArticleId, currentArticle, articleDraftMode } = previous);
    suppressReadingProgressSave = false;
    back.textContent = "返回";
    document.body.classList.remove("wpReading");
    setReaderShellActive(false);
    document.getElementById("inputPanel").style.display = "block";
  };
  try {
    await renderArticleText(source.content,{articleTitle:source.title, featured:source.featured,
      glossIndex:source.glosses, wordSpan:span.split(":").map(Number)});
  } catch {
    if (trip === wordVisit) backToWord();
    return false;
  }
  return true;
}

let wordSheet;
let returningFromWord = false;
let lastWordTrigger;
function profileButton(kind, value, label) {
  return `<button type="button" class="homeTextButton wordProfileLink" data-profile-${kind}="${escapeHtml(value)}"
    aria-label="查看 ${escapeHtml(label)} 的词汇档案" aria-haspopup="dialog">词汇档案 ${learningIconMarkup("arrow")}</button>`;
}

function releaseWordProfile() {
  stopWordVisit(true);
  wordSheet?.abort();
  wordSheet = null;
  document.querySelector("#wordProfile .modalBody").replaceChildren();
  if (history.state?.wordSheet && getAppNavigationState()?.view === "memory") {
    returningFromWord = true;
    history.go(history.state.wordVisit ? -2 : -1);
  }
}

document.getElementById("edCollection").addEventListener("click", async event => {
  const button = event.target.closest(".wordProfileLink");
  if (!button || wordSheet || returningFromWord || !journalHost) return;
  const sheet = wordSheet = new AbortController();
  const { signal } = sheet;
  const trigger = { favoriteId:button.dataset.profileFavorite, word:button.dataset.profileWord };
  const epoch = learningIdentityEpoch;
  const body = document.querySelector("#wordProfile .modalBody");
  body.textContent = "正在整理本机记录…";
  body.scrollTop = 0;
  lastWordTrigger = button;
  if (getAppNavigationState()?.view === "memory" && !history.state?.wordSheet) {
    history.pushState({ ...history.state, wordSheet:true }, "");
  }
  openModal("wordProfile", { trigger:button });
  const dismiss = () => {
    if (signal.aborted) return;
    void selectJournal(document.getElementById("learningArchive").dataset.journal);
  };
  // A different tab or a background pull can remove an open entry.
  window.addEventListener("storage", event => {
    if (!event.key || /^(EnglishReaderV052(QueryEvents|HistoryBaselines)|LingoFlow(Favorite|PrivateExcerpt))/.test(event.key)) dismiss();
  }, { signal });
  window.addEventListener("lingoflow:favorite-sync-applied", dismiss, { signal });
  try {
    const [{ showProfile }, scope] = await Promise.all([import("./word-profile.mjs?v=1.1.1"), readLearningScope()]);
    if (signal.aborted) return;
    const current = async () => {
      if (signal.aborted) return false;
      const latest = await readLearningScope();
      if (signal.aborted) return false;
      if (epoch !== learningIdentityEpoch || !scope?.includeWorkspace || !latest?.includeWorkspace ||
          latest.owner !== scope.owner || latest.bindingId !== scope.bindingId) {
        dismiss();
        return false;
      }
      return true;
    };
    if (!await current()) return;
    window.addEventListener("focus", current, { signal });
    window.addEventListener("pageshow", async event => {
      // LingoType releases its controls on pagehide, including BFCache entry.
      if (await current() && event.persisted && wordVisit && !isReaderViewActive()) backToWord();
    }, { signal });
    document.addEventListener("visibilitychange", current, { signal });
    await showProfile(body, { scope, trigger, current, signal, displayPhonetic,
      visit: options => startWordVisit(options,scope,signal),
      bookStatus: async article => {
        const copy = await window.LingoFlowArticleLibrary.findArticleBySource("library","featured:"+article.id);
        if (!copy) return "本机暂无阅读记录";
        if (copy.deletedAt || copy.content !== article.content) return "此版本阅读情况未知";
        return getArticleReadingStatus(copy).key === "not-started" ? "本机暂无阅读记录" : getArticleReadingLabel(copy);
      },
      read: () => getLearningData(scope),
      selfRating: id => getFavoriteLearningRepository().get(id)?.mastered,
      getBook: id => window.LingoFlowArticleLibrary.getArticle(id) });
  } catch {
    if (!signal.aborted) body.textContent = "暂时无法读取词汇档案，请稍后重新打开。";
  }
});

// Move the existing management controls, including their handlers, without
// duplicating IDs or creating a second edit / CSV / deletion implementation.
let journalQueries;
let journalHost;
let journalRequest = 0;
function releaseJournalControls() {
  journalRequest++;
  journalQueries = null;
  lastWordTrigger = null;
  if (wordSheet && !finishModalClose("wordProfile", { restoreFocus:false })) releaseWordProfile();
  if (!journalHost) return;
  closeContextualPopovers();
  document.querySelector("#edCollection :is(#vocabList,#favoritesList)")?.replaceChildren();
  journalHost.append(document.querySelector("#edCollection > .modalBody"));
  journalHost = null;
}

async function selectJournal(tab, refresh = true) {
  const root = document.getElementById("learningArchive");
  releaseJournalControls();
  const token = journalRequest;
  const host = document.getElementById("edCollection");
  const collection = tab === "favorites" || tab === "vocab";
  root.dataset.journal = tab;
  root.querySelectorAll(".edTabs button").forEach(b => b.setAttribute("aria-pressed",String(b.dataset.journal === tab)));
  host.hidden = !collection;
  root.querySelector("[data-memory=history]").open = tab === "practice";
  if (!collection) {
    if (refresh && learningArchivePage && !root.hidden) void learningArchivePage.refresh();
    return;
  }
  host.textContent = "正在读取本机资料…";
  const { scopedQueryEvents } = await import("./learning-memory.mjs?v=recommendations-v1");
  const scope = await readLearningScope();
  if (token !== journalRequest || root.hidden) return;
  if (!scope?.includeWorkspace || scope.owner !== getLearningOwner()) {
    host.textContent = "请先在设置中确认当前账号与本机资料的关联。";
    return;
  }
  const modal = document.getElementById(tab + "Modal");
  if (modal.classList.contains("show")) return;
  journalHost = prepareModalCard(modal);
  host.replaceChildren(journalHost.querySelector(":scope > .modalBody"));
  if (tab === "favorites") renderFavorites();
  else {
    journalQueries = () => getQueryHistoryProjector().project(
      scopedQueryEvents(getQueryEventRepository().list(), scope), getHistoryBaselineRepository().list());
    renderVocabBook();
  }
}

function showLearningArchive(visible) {
  showPersonal(visible);
  const root = document.getElementById("learningArchive");
  root.hidden = !visible;
  releaseJournalControls();
  if (!visible) {
    learningArchivePage?.unmount();
    return;
  }
  void selectJournal("review", false);
  learningArchiveLoad ??= import("./learning-memory-page.mjs?v=1.1.1").then(({ createLearningArchive }) => {
    learningArchivePage = createLearningArchive(root, {
      readScope: readLearningScope,
      getData: getLearningData,
      openBook: openSavedArticle, openPrivateReader, getArticleReadingLabel,
      openPractice: (sentences, options, canOpen) => openLingoTypePractice(
        { kind: "sentences", sentences }, { ...options, canOpen }),
      dictionaryLines: getDictionaryPresentationLines,
      download: downloadBlob
    });
    return learningArchivePage;
  });
  void learningArchiveLoad.then(page => {
    if (!root.hidden && !isReaderViewActive()) page.mount();
  }).catch(() => {
    if (!root.hidden) root.querySelector('[data-memory="notice"]').textContent = "暂时无法打开学习档案。";
  });
}

function loadPracticePage() {
  practicePageLoad ??= import("./lingotype-page.mjs?v=1.1").then(({ createPracticePage }) => {
    practicePage = createPracticePage(document.getElementById("learningPractice"), {
      speak: playEnglishSpeech,
      getAccount: getLearningOwner,
      readScope: readLearningScope,
      getLearningData
    });
    return practicePage;
  });
  return practicePageLoad;
}

async function openLingoTypePractice(source, { canOpen = () => true, articleTitle, memorySource, articleTitles, reason, ...extra } = {}) {
  const account = getLearningAccount();
  const request = new AbortController();
  window.addEventListener("lingoflow:auth-state", event => {
    if (getLearningAccount(event.detail) !== account) request.abort();
  }, { signal: request.signal });
  try {
    const controller = await loadPracticePage();
    if (request.signal.aborted || !canOpen() || !await openLearningView("practice") ||
        request.signal.aborted || getAppNavigationState()?.view !== "practice") return false;
    controller.mount();
    controller.selectSource(source, { articleTitle, memorySource, articleTitles, reason, ...extra });
    return true;
  } finally {
    request.abort();
  }
}

async function openFeaturedArticle(article, signal, view = "featured") {
  if (articleSavePromise || signal?.aborted || getAppNavigationState()?.view !== view ||
      !confirmReplacingUnsavedDraft()) return false;
  const library = window.LingoFlowArticleLibrary;
  const writer = window.LingoFlowArticleSyncWriteService;
  const draft = document.getElementById("inputText");
  const draftBefore = draft.value;
  const account = getLearningAccount();
  const isCurrent = () => !signal?.aborted && getLearningAccount() === account && getAppNavigationState()?.view === view &&
    (!hasUnsavedArticleDraft() || draft.value === draftBefore);
  const sourceId = `featured:${article.id}`;
  let saved = await library.findArticleBySource("library", sourceId);
  if (!isCurrent()) return false;
  if (!saved) {
    try {
      saved = await writer.createArticle({
        title: article.titleEn,
        content: article.content,
        sourceType: "library",
        sourceId,
        sourceTitle: article.titleEn,
        sourceAttribution: `${article.source.attribution} · ${article.source.rights}`
      });
    } catch {
      // A competing tab or cloud pull may have committed the same copy.
      if (!isCurrent()) return false;
      saved = await library.findArticleBySource("library", sourceId);
      if (!saved) throw new Error("暂时无法保存这篇文章，请稍后重试。");
    }
  }
  if (!isCurrent()) return false;
  if (saved.deletedAt) throw new Error("这篇文章在「私人藏书 → 最近删除」中。恢复后可以继续阅读。");
  if (view === "featured") featuredPage?.rememberPosition(article.id);
  return openSavedArticle(saved.id, { draftConfirmed: true, isCurrent, featured: article });
}

function showFeaturedView(visible) {
  const section = document.getElementById("learningFeatured");
  section.hidden = !visible;
  if (!visible) {
    featuredPage?.unmount();
    return;
  }
  featuredPageLoad ??= import("./featured-page.mjs?v=editions-a").then(({ createFeaturedPage }) => {
    featuredPage = createFeaturedPage(section, {
      getAccount: getLearningAccount,
      getOwner: getLearningOwner,
      readScope: readLearningScope,
      readProfile: readReadingRecommendationProfile,
      openArticle: openFeaturedArticle,
      openPractice: (article, signal, sentences) => openLingoTypePractice({
        kind: "article", articleId: article.id, sentences
      }, {
        canOpen: () => !signal.aborted,
        articleTitle: article.titleZh
      })
    });
    return featuredPage;
  });
  void featuredPageLoad.then(controller => {
    if (!section.hidden && !isReaderViewActive()) controller.mount();
  }).catch(() => {
    section.querySelector('[data-featured="status"]').textContent = "精选阅读暂时无法加载，请刷新页面后重试。";
  });
}

function showLearningView(view) {
  const panel = document.getElementById("inputPanel");
  panel.dataset.view = view;
  document.getElementById("learningHome").hidden = view !== "home";
  document.getElementById("learningImport").hidden = view !== "import";
  showFeaturedView(view === "featured");
  showLearningArchive(view === "memory");
  const practice = document.getElementById("learningPractice");
  practice.hidden = view !== "practice";
  if (practice.hidden) practicePage?.unmount();
  else {
    void loadPracticePage().then(controller => {
      if (!practice.hidden && !isReaderViewActive()) controller.mount();
    }).catch(() => {
      practice.querySelector('[data-practice="notice"]').textContent = "练习暂时无法加载，请刷新页面后重试。";
    });
  }
  document.getElementById("learningImportTitle").textContent = articleDraftMode === "editing" ? "编辑文章" : "导入文章";
  document.querySelectorAll(".learningNav [data-learning-view]").forEach(button => {
    if (button.dataset.learningView === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

async function openLearningView(view, { focus = true } = {}) {
  if (articleSavePromise) return false;
  if (view === "import" && !isReaderViewActive() && document.getElementById("inputPanel").dataset.view !== "import" &&
      (articleDraftMode === "active" || articleDraftMode === "editing" && !hasUnsavedArticleDraft())) {
    await startNewArticleDraft();
  } else {
    pushLearningHistoryState(view);
    await restoreHomeView(view);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  if (focus) {
    const focusId = {
      home: "learningHome", import: "learningImportTitle", practice: "learningPracticeTitle", featured: "learningFeaturedTitle", memory: "learningArchiveTitle"
    }[view];
    if (focusId) document.getElementById(focusId).focus({ preventScroll: view === "home" });
  }
  return true;
}

async function openHomeLookup() {
  if (await openLearningView("home", { focus: false })) document.getElementById("directSearchInput").focus();
}

async function openPersonalEditor() {
  const ready = personalReady;
  const owner = getLearningOwner();
  await selectJournal("review");
  await ready;
  const editor = document.querySelector("#personalReading [data-p=editor]");
  if (ready !== personalReady || !editor || owner !== getLearningOwner() ||
      getAppNavigationState()?.view !== "memory") return;
  editor.open = true;
  editor.querySelector("summary").focus({ preventScroll:true });
  editor.scrollIntoView({ block:"start" });
}

// Mirror only static ink, never controls. The real buttons keep focus, hit
// testing and aria-current; the browser retargets an interrupted clip in place.
function initializeDockGlide(dock) {
  if (!window.ResizeObserver || !CSS.supports("clip-path", "inset(0 round 30px)")) return;
  const buttons = [...dock.querySelectorAll("button")];
  const ink = document.createElement("div");
  ink.className = "edDockInk";
  ink.setAttribute("aria-hidden", "true");
  const labels = buttons.map(button => {
    const label = document.createElement("span");
    label.dataset.label = button.textContent.trim();
    label.append(button.querySelector("svg").cloneNode(true));
    ink.append(label);
    return label;
  });
  dock.append(ink);

  let current;
  function align(resize) {
    const active = dock.querySelector("button[aria-current=page]");
    if (!resize && active === current) return;
    current = active;
    dock.classList.toggle("edGlide", !!active);
    if (!active) return;
    const box = ink.getBoundingClientRect();
    if (!box.width) return;
    if (resize) {
      const rects = buttons.map(button => button.getBoundingClientRect());
      const style = getComputedStyle(active);
      ink.style.font = style.font;
      labels.forEach((label, i) => {
        const rect = rects[i];
        Object.assign(label.style, {
          left: (rect.left - box.left) + "px", top: (rect.top - box.top) + "px",
          width: rect.width + "px", height: rect.height + "px",
          flexDirection: style.flexDirection, gap: style.gap
        });
      });
    }
    const target = active.getBoundingClientRect();
    const edges = [target.top - box.top, box.right - target.right, box.bottom - target.bottom, target.left - box.left];
    ink.style.setProperty("--glide", resize ? "0ms" : "");
    ink.style.clipPath = "inset(" + edges.join("px ") + "px round 36px)";
  }
  const layout = new ResizeObserver(() => align(true));
  for (const element of [ink, ...buttons]) layout.observe(element);
  new MutationObserver(() => align(false)).observe(dock, {
    subtree:true, attributes:true, attributeFilter:["aria-current"]
  });
  align(true);
}

function initializeLearningSpace() {
  initializeDockGlide(document.querySelector(".edDock"));
  // Text zoom can make the floating dock taller than its default 62px.
  // Reserve space on the footer only, never on the Reader scroll surface.
  if (window.ResizeObserver) {
    const footer = document.querySelector(".appFooter");
    new ResizeObserver(([entry]) => {
      const height = entry.target.offsetHeight;
      if (height) footer.style.setProperty("--ed-dock-height", height + "px");
    }).observe(document.querySelector(".edDock"));
  }
  document.querySelectorAll(".edTabs button").forEach(button => {
    button.onclick = () => {
      if (button.getAttribute("aria-pressed") !== "true") void selectJournal(button.dataset.journal);
    };
  });
  document.getElementById("edCompose").onclick = openPersonalEditor;
  document.getElementById("edShelfCustom").onclick = async () => {
    const owner = getLearningOwner();
    if (await openLearningView("memory") && getLearningOwner() === owner) await openPersonalEditor();
  };
  document.getElementById("edSource").onchange = () => void renderMyArticles();
  document.getElementById("edShelfMode").onclick = event => {
    const compact = document.getElementById("myArticlesList").classList.toggle("edCompact");
    event.currentTarget.setAttribute("aria-pressed", String(compact));
    event.currentTarget.textContent = compact ? "书架模式" : "紧凑列表";
  };
  const sidebar = document.getElementById("learningSidebar");
  const menu = document.getElementById("learningMenuButton");
  // Keep the actual auth/settings controls and their listeners across breakpoints.
  const narrowHeader = matchMedia("(max-width: 760px)");
  const account = document.getElementById("accountButton");
  const settings = document.getElementById("homeSettingsButton");
  function placeHeaderControls() {
    if (narrowHeader.matches) sidebar.querySelector("nav").prepend(account, settings);
    else document.querySelector(".edModes").before(account, settings);
  }
  placeHeaderControls();
  narrowHeader.addEventListener("change", placeHeaderControls);
  document.getElementById("edListen").addEventListener("click", () =>
    speakWord(document.getElementById("edQuote").textContent));
  document.querySelectorAll("[data-appearance]").forEach(button => {
    button.addEventListener("click", () => syncQuickReadingSetting("appearance", button.dataset.appearance));
  });
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", "true");
    openModal(sidebar.id, { trigger: menu });
  });
  sidebar.querySelector("nav").addEventListener("click", event => {
    if (!sidebar.classList.contains("show") || !event.target.closest("button")) return;
    closeModal(sidebar.id, { restoreFocus: false });
    menu.focus({ preventScroll: true });
  }, true);
  document.getElementById("inputPanel").addEventListener("click", event => {
    const link = event.target.closest("[data-learning-view], [data-learning-example]");
    if (!link) return;
    void (async () => {
      if (link.hasAttribute("data-learning-example")) {
        if (await openLearningView("import") && !document.getElementById("inputText").value.trim()) insertArticleExample();
      } else {
        const { learningView, review } = link.dataset;
        const owner = getLearningOwner();
        if (!await openLearningView(learningView)) return;
        if (link.hasAttribute("data-open-history")) {
          await selectJournal("practice");
          return;
        }
        if (link.id === "edCustom" && owner === getLearningOwner()) await openPersonalEditor();
        if (!review) return;
        const controller = await loadPracticePage();
        if (owner === getLearningOwner() && getAppNavigationState()?.view === "practice") controller.selectActivity(review);
      }
    })();
  });
}

async function restoreHomeView(view = "home") {
  myArticlesHistoryNavigationPending = false;
  if (document.getElementById("myArticlesModal")?.classList.contains("show")) {
    hideMyArticlesModalUI();
  }
  closeTransientNavigationUI();

  if (isReaderViewActive()) {
    await editArticle(view);
    return true;
  }

  document.getElementById("inputPanel").style.display = "block";
  showLearningView(view);
  setReaderShellActive(false);
  void refreshHomeContinueReading();
  return true;
}

async function restoreViewFromHistory(navigation, options = {}) {
  if (!navigation || ["home", "import", "practice", "featured", "memory"].includes(navigation.view)) {
    return restoreHomeView(navigation?.view);
  }

  if (navigation.view === "article-library") {
    closeTransientNavigationUI();
    const view = navigation.workspaceView || "home";
    if (isReaderViewActive()) await editArticle(view);
    else showLearningView(view);
    const marker = getMyArticlesHistoryMarker({
      [APP_NAVIGATION_HISTORY_KEY]: navigation
    });
    return applyMyArticlesHistoryState(marker, {
      resetSessionState: Boolean(options.resetSessionState)
    });
  }

  if (navigation.view === "reader") {
    myArticlesHistoryNavigationPending = false;
    if (document.getElementById("myArticlesModal")?.classList.contains("show")) {
      hideMyArticlesModalUI();
    }
    closeTransientNavigationUI();
    if (isReaderViewActive() && activeArticleId === navigation.articleId) {
      return true;
    }
    const opened = navigation.articleId.startsWith("personal:")
      ? await openPrivateReader(navigation.articleId,true).catch(() => false)
      : await openSavedArticle(navigation.articleId, { fromHistory: true });
    if (opened) return true;

    replaceAppNavigationState(createHomeNavigationState(navigation.depth));
    await restoreHomeView();
    return false;
  }

  replaceAppNavigationState(createHomeNavigationState());
  return restoreHomeView();
}

function resolveAppNavigationBackRequests(result) {
  const resolvers = appNavigationBackResolvers.splice(0);
  resolvers.forEach(resolve => resolve(result));
}

function queueAppNavigationRestore(navigation, options = {}) {
  appNavigationRestoreQueue = appNavigationRestoreQueue
    .catch(() => false)
    .then(() => restoreViewFromHistory(navigation, options))
    .catch(error => {
      console.error("Navigation restore error:", error);
      replaceAppNavigationState(createHomeNavigationState(navigation?.depth || 0));
      return restoreHomeView().then(() => false);
    })
    .finally(() => {
      resolveAppNavigationBackRequests(true);
    });
  return appNavigationRestoreQueue;
}

function handleAppNavigationPopState(event) {
  if (wordVisit) {
    if (event.state?.wordSheet && !event.state.wordVisit) {
      if (isReaderViewActive() && hasOpenTransientModal()) {
        closeTransientNavigationUI();
        history.forward();
        return;
      }
      const visit = stopWordVisit(false);
      openModal("wordProfile", { trigger:lastWordTrigger });
      void visit.resume(visit.status);
      return;
    }
    if (event.state?.wordVisit) return;
    releaseWordProfile();
    finishModalClose("wordProfile",{restoreFocus:false});
  }
  // A forward entry has no durable source or answer. Never replay a practice.
  if (event.state?.wordSheet && wordSheet) {
    if (event.state.wordVisit) history.back();
    return;
  }
  const dismissing = returningFromWord || wordSheet;
  returningFromWord = false;
  if (getAppNavigationState(event.state)?.view === "memory") {
    if (dismissing) {
      finishModalClose("wordProfile");
      return;
    }
    // Forward may reopen only the same live list. Never store words or IDs in browser history.
    if (event.state.wordSheet && lastWordTrigger?.isConnected) {
      lastWordTrigger.click();
      return;
    }
  }
  cancelReadingInput();
  cancelCloudResumeRestore();
  myArticlesHistoryNavigationPending = false;
  if (isReaderViewActive() && hasOpenTransientModal()) {
    closeTransientNavigationUI();
    history.forward();
    return;
  }

  let navigation = getAppNavigationState(event.state);
  if (!navigation) {
    navigation = createHomeNavigationState();
    replaceAppNavigationState(navigation);
  }
  // Forward can reset window.scrollY before the asynchronous article open.
  if (navigation.view === "reader" && !isReaderViewActive()) featuredPage?.rememberPosition();
  if (isReaderViewActive() && navigation.view !== "reader") {
    // Browser history may restore the destination scroll position before the
    // asynchronous Reader teardown finishes. That scroll is not reading.
    suppressReadingProgressSave = true;
  }
  void queueAppNavigationRestore(navigation);
}

function handleAppNavigationPageShow(event) {
  if (!event.persisted) return;

  let navigation = getAppNavigationState();
  if (!navigation) {
    navigation = createHomeNavigationState();
    replaceAppNavigationState(navigation);
  }
  void queueAppNavigationRestore(navigation, { resetSessionState: true });
}

function initializeAppNavigation() {
  if (appNavigationInitialized) return;
  appNavigationInitialized = true;
  window.addEventListener("popstate", handleAppNavigationPopState);
  window.addEventListener("pageshow", handleAppNavigationPageShow);

  let navigation = getAppNavigationState();
  if (!navigation) {
    const legacyMarker = getLegacyMyArticlesHistoryMarker();
    navigation = legacyMarker
      ? {
        version: APP_NAVIGATION_HISTORY_VERSION,
        view: "article-library",
        depth: legacyMarker.depth,
        libraryView: legacyMarker.view,
        libraryDepth: legacyMarker.depth,
        sessionId: legacyMarker.sessionId
      }
      : createHomeNavigationState();
  }

  replaceAppNavigationState(navigation);
  if (navigation.view !== "home") {
    void queueAppNavigationRestore(navigation, { resetSessionState: true });
  }
}

function pushReaderHistoryState(articleId) {
  const currentNavigation = getAppNavigationState();
  if (currentNavigation?.view === "reader" &&
      currentNavigation.articleId === articleId) {
    return currentNavigation;
  }

  return pushAppNavigationState({
    version: APP_NAVIGATION_HISTORY_VERSION,
    view: "reader",
    depth: (currentNavigation?.depth || 0) + 1,
    articleId
  });
}

function pushLearningHistoryState(view) {
  const currentNavigation = getAppNavigationState();
  if (currentNavigation?.view === view) return currentNavigation;

  return pushAppNavigationState({ ...createHomeNavigationState((currentNavigation?.depth || 0) + 1), view });
}

async function returnFromReader() {
  if (wordVisit) return backToWord();
  const navigation = getAppNavigationState();
  if (navigation?.view === "reader" && navigation.depth > 0) {
    return new Promise(resolve => {
      const shouldNavigate = appNavigationBackResolvers.length === 0;
      appNavigationBackResolvers.push(resolve);
      if (shouldNavigate) history.back();
    });
  }

  const homeNavigation = createHomeNavigationState();
  replaceAppNavigationState(homeNavigation);
  return restoreViewFromHistory(homeNavigation);
}

function updateMyArticlesContinueReading(article, deletedView = false) {
  const container = document.getElementById("myArticlesContinue");
  const button = document.getElementById("myArticlesContinueButton");
  const titleElement = document.getElementById("myArticlesContinueTitle");
  const progressElement = document.getElementById("myArticlesContinueProgress");
  if (!container || !button || !titleElement || !progressElement) return;

  if (deletedView || !article) {
    container.hidden = true;
    button.disabled = false;
    delete button.dataset.articleId;
    button.removeAttribute("aria-label");
    titleElement.textContent = "";
    progressElement.textContent = "";
    return;
  }

  const title = article.title || "未命名文章";
  const status = getArticleReadingStatus(article);
  container.hidden = false;
  button.disabled = false;
  button.dataset.articleId = article.id;
  button.setAttribute("aria-label", `继续阅读文章：${title}，已阅读 ${status.percent}%`);
  titleElement.textContent = title;
  progressElement.textContent = `· ${status.percent}%`;
}

function setMyArticlesFilter(filterKey) {
  if (myArticlesView !== "active" || !MY_ARTICLES_FILTER_KEYS.has(filterKey)) {
    return Promise.resolve(false);
  }
  if (filterKey === myArticlesFilter) return Promise.resolve(true);

  myArticlesFilter = filterKey;
  cancelMyArticlesSearchDebounce();
  updateMyArticlesFilterUI(false);
  return renderMyArticles();
}

async function continueReadingFromMyArticles() {
  const button = document.getElementById("myArticlesContinueButton");
  const articleId = button?.dataset.articleId;
  if (!button || !articleId || button.disabled) return false;

  button.disabled = true;
  const opened = await openSavedArticle(articleId);
  if (!opened) button.disabled = false;
  return opened;
}

function waitForReadingLayout() {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

async function restoreArticleReadingPosition(reading, renderToken) {
  cancelReadingInput();
  await waitForReadingLayout();
  if (renderToken !== readingPositionRenderToken) return;

  const metrics = getArticleReadingMetrics();
  if (!metrics) {
    suppressReadingProgressSave = false;
    return;
  }

  const progress = clampReadingProgress(reading?.progress);
  let targetY = metrics.startY + progress * metrics.scrollRange;
  const paragraphIndex = Math.max(
    0,
    Math.trunc(Number(reading?.paragraphIndex) || 0)
  );
  const paragraphWord = reading?.updatedAt
    ? metrics.article.querySelector(`.word[data-paragraph-index="${paragraphIndex}"]`)
    : null;

  if (paragraphWord) {
    targetY = window.scrollY + paragraphWord.getBoundingClientRect().top - metrics.anchorOffset;
  }

  window.scrollTo({ top: Math.max(0, targetY), behavior: "auto" });
  await waitForReadingLayout();
  if (renderToken !== readingPositionRenderToken) return;

  updateReadingProgress();
  establishReadingSessionBaseline(readingProgressSession?.contentFingerprint || null);
  suppressReadingProgressSave = false;
}

function hasUnsavedArticleDraft() {
  const inputPanel = document.getElementById("inputPanel");
  const input = document.getElementById("inputText");
  if (!inputPanel || !input || inputPanel.style.display === "none") return false;

  if (articleDraftMode === "new") return Boolean(input.value.trim());
  if (articleDraftMode === "editing" && currentArticle) {
    return input.value !== currentArticle.content;
  }
  return false;
}

function confirmReplacingUnsavedDraft() {
  if (!hasUnsavedArticleDraft()) return true;
  return confirm("当前草稿还没有保存。继续后会放弃这些修改，是否继续？");
}

function updateMyArticlesViewUI() {
  const deletedView = myArticlesView === "deleted";
  const title = document.getElementById("myArticlesViewTitle");
  const subtitle = document.getElementById("myArticlesSubtitle");
  const viewButton = document.getElementById("myArticlesViewButton");
  const newDraftButton = document.getElementById("newDraftFromArticlesButton");

  if (title) title.textContent = deletedView ? "最近删除" : "私人藏书";
  document.getElementById("edShelfCustom").hidden = deletedView;
  document.getElementById("edShelfTools").hidden = deletedView;
  if (subtitle) {
    subtitle.textContent = deletedView
      ? "可恢复已删除的普通文章。定制短文仅可从已导出的 JSON 重新导入。"
      : "按最近阅读或收录时间排序";
  }
  if (viewButton) viewButton.textContent = deletedView ? "← 私人藏书" : "最近删除";
  if (newDraftButton) newDraftButton.hidden = deletedView;
  updateMyArticlesFilterUI(deletedView);
  updateMyArticlesSearchUI(deletedView);
  if (deletedView) updateMyArticlesSummary(null, true);
  if (deletedView) updateMyArticlesContinueReading(null, true);
}

function toggleMyArticlesView() {
  if (myArticlesHistoryNavigationPending) return Promise.resolve(false);
  cancelMyArticlesSearchDebounce();

  if (myArticlesView === "deleted") {
    return Promise.resolve(returnToActiveMyArticlesView());
  }

  const currentMarker = getMyArticlesHistoryMarker();
  if (!currentMarker || currentMarker.view !== "active" ||
      currentMarker.sessionId !== myArticlesHistorySessionId) {
    return Promise.resolve(false);
  }

  const deletedMarker = pushMyArticlesHistoryState("deleted");
  return applyMyArticlesHistoryState(deletedMarker);
}

function setMyArticleBusy(articleId, item, busy) {
  if (busy) myArticleOperations.add(articleId);
  else myArticleOperations.delete(articleId);

  item?.classList.toggle("busy", busy);
  item?.querySelectorAll("button, input").forEach(control => {
    control.disabled = busy;
  });
}

function beginMyArticleOperation(articleId, item) {
  if (myArticleOperations.has(articleId)) return false;
  setMyArticleBusy(articleId, item, true);
  return true;
}

function setMyArticlesMessage(message, state, allowRetry = false) {
  const box = document.getElementById("myArticlesList");
  if (!box) return;

  box.dataset.state = state;
  const content = document.createElement("div");
  content.className = "searchEmpty";
  content.textContent = message;

  if (allowRetry) {
    const retry = document.createElement("button");
    retry.className = "secondary compactButton";
    retry.type = "button";
    retry.textContent = "重试";
    retry.addEventListener("click", () => void renderMyArticles());
    content.append(document.createElement("br"), retry);
  }

  box.replaceChildren(content);
}

function setMyArticleEditing(item, editing) {
  item.classList.toggle("editing", editing);
  if (editing) item.querySelector(".myArticleMore")?.removeAttribute("open");
  const input = item.querySelector(".myArticleTitleInput");
  if (!editing || !input) return;

  input.setCustomValidity("");
  input.focus();
  input.select();
}

async function saveMyArticleTitle(articleId, item) {
  const input = item.querySelector(".myArticleTitleInput");
  if (!input) return;

  const title = input.value.trim();
  if (!title) {
    input.setCustomValidity("标题不能为空。");
    input.reportValidity();
    return;
  }

  if (!beginMyArticleOperation(articleId, item)) return;

  try {
    const writer = window.LingoFlowArticleSyncWriteService;
    if (!writer) throw new Error("文章数据层未加载，请刷新页面后重试。");

    const updatedArticle = await writer.updateArticle(articleId, { title });
    if (activeArticleId === updatedArticle.id && !updatedArticle.deletedAt) {
      currentArticle = updatedArticle;
      if (document.body.classList.contains("readerActive")) {
        setReaderArticleTitleState(updatedArticle.title);
      }
    }
    await renderMyArticles();
  } catch (error) {
    setMyArticleBusy(articleId, item, false);
    input.setCustomValidity(error.message || "标题保存失败，请稍后重试。");
    input.reportValidity();
    return;
  }

  setMyArticleBusy(articleId, item, false);
}

async function deleteMyArticle(articleId, item) {
  const deletingCurrentArticle = activeArticleId === articleId;
  if (deletingCurrentArticle && !confirmReplacingUnsavedDraft()) return false;
  if (!beginMyArticleOperation(articleId, item)) return false;

  try {
    await flushReadingProgress();

    const writer = window.LingoFlowArticleSyncWriteService;
    if (!writer) throw new Error("文章数据层未加载，请刷新页面后重试。");

    await writer.deleteArticle(articleId);

    if (deletingCurrentArticle) {
      await startNewArticleDraft({ sourceType: "paste" }, { updateHistory: false });
    }

    await renderMyArticles();
    return true;
  } catch (error) {
    alert(`文章删除失败：${error.message || "未知错误"}`);
    return false;
  } finally {
    setMyArticleBusy(articleId, item, false);
  }
}

async function restoreMyArticle(articleId, item) {
  if (!beginMyArticleOperation(articleId, item)) return false;

  try {
    const writer = window.LingoFlowArticleSyncWriteService;
    if (!writer) throw new Error("文章数据层未加载，请刷新页面后重试。");

    await writer.restoreArticle(articleId);
    await renderMyArticles();
    return true;
  } catch (error) {
    alert(`文章恢复失败：${error.message || "未知错误"}`);
    return false;
  } finally {
    setMyArticleBusy(articleId, item, false);
  }
}

function createMyArticleListItem(article, options = {}) {
  const deletedView = Boolean(options.deletedView);
  const readingStatus = getArticleReadingStatus(article);
  const item = document.createElement("div");
  item.className = "myArticleItem";
  item.dataset.articleId = article.id;
  item.dataset.readingStatus = readingStatus.key;

  const main = document.createElement("div");
  main.className = "myArticleMain";

  const icon = document.createElement("span");
  icon.className = "learningArticleIcon";
  icon.innerHTML = learningIconMarkup("article");

  const summary = document.createElement("div");
  summary.className = "myArticleSummary";

  const title = document.createElement("div");
  title.className = "myArticleTitle";
  title.textContent = article.title || "未命名文章";

  const meta = document.createElement("div");
  meta.className = "myArticleMeta";
  const readingMeta = document.createElement("span");
  readingMeta.className = "myArticleReadingMeta";
  readingMeta.textContent = deletedView
    ? `删除于：${formatLearningDate(article.deletedAt)}`
    : getArticleReadingLabel(article);
  const sourceMeta = document.createElement("span");
  sourceMeta.className = "myArticleSourceMeta";
  sourceMeta.textContent = getArticleSourceLabel(article);
  sourceMeta.title = sourceMeta.textContent;
  if (!deletedView && readingStatus.key !== "not-started" && readingStatus.key !== "opened") {
    const meter = document.createElement("progress");
    meter.className = "myArticleProgress";
    meter.max = 100;
    meter.value = readingStatus.percent;
    meter.setAttribute("aria-hidden", "true");
    readingMeta.append(meter);
  }
  meta.append(readingMeta);
  if (!deletedView) {
    const lastRead = document.createElement("span");
    lastRead.textContent = (hasOpenedArticle(article) ? "最近阅读：" : "收录于：") + formatLearningDate(article.lastReadAt);
    meta.append(lastRead);
  }
  meta.append(sourceMeta);
  const overview = document.createElement("div");
  overview.append(title, meta);
  summary.append(icon, overview);

  if (deletedView) {
    main.append(summary);

    const actions = document.createElement("div");
    actions.className = "myArticleButtons";

    const restoreButton = document.createElement("button");
    restoreButton.className = "secondary compactButton";
    restoreButton.type = "button";
    restoreButton.textContent = "恢复";
    restoreButton.setAttribute("aria-label", `恢复文章：${article.title || "未命名文章"}`);
    restoreButton.addEventListener("click", () => {
      void restoreMyArticle(article.id, item);
    });

    actions.append(restoreButton);
    item.append(main, actions);
    return item;
  }

  const editor = document.createElement("div");
  editor.className = "myArticleTitleEditor";

  const input = document.createElement("input");
  input.className = "myArticleTitleInput";
  input.type = "text";
  input.value = article.title || "未命名文章";
  input.setAttribute("aria-label", `编辑标题：${article.title || "未命名文章"}`);
  input.addEventListener("input", () => input.setCustomValidity(""));

  const saveButton = document.createElement("button");
  saveButton.className = "compactButton";
  saveButton.type = "button";
  saveButton.textContent = "保存";
  saveButton.addEventListener("click", () => void saveMyArticleTitle(article.id, item));

  const cancelButton = document.createElement("button");
  cancelButton.className = "secondary compactButton";
  cancelButton.type = "button";
  cancelButton.textContent = "取消";
  cancelButton.addEventListener("click", () => {
    input.value = article.title || "未命名文章";
    setMyArticleEditing(item, false);
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveMyArticleTitle(article.id, item);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      input.value = article.title || "未命名文章";
      setMyArticleEditing(item, false);
    }
  });

  editor.append(input, saveButton, cancelButton);
  main.append(summary, editor);

  const actions = document.createElement("div");
  actions.className = "myArticleButtons";

  const openButton = document.createElement("button");
  const openLabel = readingStatus.key === "reading" || readingStatus.key === "near-complete"
    ? "继续阅读"
    : "打开";
  openButton.className = "compactButton myArticleOpenButton";
  openButton.type = "button";
  openButton.textContent = openLabel;
  openButton.setAttribute(
    "aria-label",
    `${openLabel}文章：${article.title || "未命名文章"}`
  );
  openButton.addEventListener("click", async () => {
    openButton.disabled = true;
    const opened = await openSavedArticle(article.id);
    if (!opened) openButton.disabled = false;
  });

  const editButton = document.createElement("button");
  editButton.className = "secondary compactButton";
  editButton.type = "button";
  editButton.textContent = "编辑标题";
  editButton.setAttribute("aria-label", `编辑文章标题：${article.title || "未命名文章"}`);
  editButton.addEventListener("click", () => setMyArticleEditing(item, true));

  const deleteButton = document.createElement("button");
  deleteButton.className = "secondary compactButton myArticleDeleteButton";
  deleteButton.type = "button";
  deleteButton.textContent = "删除";
  deleteButton.setAttribute("aria-label", `删除文章：${article.title || "未命名文章"}`);
  deleteButton.addEventListener("click", () => {
    more.removeAttribute("open");
    void deleteMyArticle(article.id, item);
  });

  const more = document.createElement("details");
  more.className = "myArticleMore itemMore";
  more.addEventListener("toggle", handleContextualPopoverToggle);

  const moreSummary = document.createElement("summary");
  moreSummary.innerHTML = learningIconMarkup("more");
  moreSummary.setAttribute("aria-label", `更多文章操作：${article.title || "未命名文章"}`);

  const moreMenu = document.createElement("div");
  moreMenu.className = "myArticleMoreMenu";
  moreMenu.append(editButton, deleteButton);
  more.append(moreSummary, moreMenu);

  actions.append(openButton, more);
  item.append(main, actions);
  return item;
}

function shelfCover(cover, read, fadeCover) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "edShelfCover";
  button.setAttribute("aria-label", "阅读 " + cover.querySelector(".edName").textContent);
  button.append(cover);
  read.addEventListener("click", () => fadeCover(cover), { capture: true });
  button.onclick = () => read.click();
  return button;
}

async function renderMyArticles() {
  const box = document.getElementById("myArticlesList");
  if (!box) return;

  const renderVersion = ++myArticlesRenderVersion;
  const identity = learningIdentityEpoch;
  const source = document.getElementById("edSource").value;
  const warning = document.getElementById("edShelfWarning");
  warning.textContent = "";
  const renderView = myArticlesView;
  const renderFilter = myArticlesFilter;
  const renderSearchQuery = myArticlesSearchQuery;
  const deletedView = renderView === "deleted";
  updateMyArticlesSummary(null, deletedView);
  updateMyArticlesContinueReading(null, deletedView);
  updateMyArticlesFilterUI(deletedView);
  updateMyArticlesSearchUI(deletedView);
  setMyArticlesMessage("正在读取文章…", "loading");
  box.dataset.view = renderView;
  if (deletedView) {
    delete box.dataset.filter;
    delete box.dataset.searchQuery;
  } else {
    box.dataset.filter = renderFilter;
    box.dataset.searchQuery = renderSearchQuery;
  }

  try {
    const library = window.LingoFlowArticleLibrary;
    if (!library) throw new Error("文章数据层未加载，请刷新页面后重试。");

    // Only presentation models are combined. Keep the original workspace rows for
    // home / continue and never pass personal IDs to the ordinary action builders.
    const [articles, { jacket, fadeCover }] = await Promise.all([
      library.listArticles(deletedView ? { deletedOnly: true } : {}), import("./edition-covers.mjs")
    ]);
    let privateShelf;
    if (!deletedView) {
      try {
        const scope = await readLearningScope();
        if (scope) {
          const { listPrivate } = await import("./personal-store.mjs");
          const { personalCard } = await import("./personal-page.mjs?v=1.1");
          const rows = await listPrivate(scope.owner);
          if ((await readLearningScope())?.owner === scope.owner) privateShelf = { rows, personalCard, owner: scope.owner };
        }
      } catch { /* Keep the ordinary library available if the separate store fails. */ }
    }
    if (renderVersion !== myArticlesRenderVersion ||
        renderView !== myArticlesView || renderFilter !== myArticlesFilter ||
        renderSearchQuery !== myArticlesSearchQuery) return;

    if (identity !== learningIdentityEpoch) return;
    if (!deletedView && !privateShelf) warning.textContent = "暂时无法读取本机定制短文，请检查账号或浏览器存储。";
    const personal = new Map();
    const shelf = articles.slice();
    for (const row of privateShelf?.rows || []) {
      const book = {
        id: row.id, title: row.data.title.en, titleZh: row.data.title.zh,
        level: row.data.suggestedLevel, reading: row.reading,
        lastReadAt: row.reading?.resume?.updatedAt || row.reading?.updatedAt || new Date(row.created).toISOString()
      };
      personal.set(book, row);
      shelf.push(book);
    }
    if (personal.size) shelf.sort((a,b) => Date.parse(b.lastReadAt) - Date.parse(a.lastReadAt));
    updateMyArticlesSummary(shelf, deletedView);
    updateMyArticlesContinueReading(
      deletedView ? null : getContinueReadingArticle(articles),
      deletedView
    );
    if (!deletedView) void refreshHomeContinueReading(articles);

    if (!shelf.length) {
      setMyArticlesMessage(
        deletedView
          ? "最近删除中没有文章。"
          : "还没有保存的文章。导入一篇英文文章开始阅读。",
        "empty"
      );
      return;
    }

    const statusFilteredArticles = deletedView
      ? articles
      : filterMyArticlesByStatus(shelf, renderFilter).filter(book => {
          const kind = personal.has(book) ? "personal" :
            book.sourceType === "library" && book.sourceId?.startsWith("featured:") ? "featured" : "import";
          return !source || source === kind;
        });
    const visibleArticles = deletedView
      ? statusFilteredArticles
      : statusFilteredArticles.filter(book => articleMatchesSearch(book, renderSearchQuery) ||
          (personal.has(book) && normalizeArticleSearchText(book.titleZh).includes(renderSearchQuery)));
    if (!visibleArticles.length) {
      const emptyMessage = renderSearchQuery
        ? (renderFilter === "all"
          ? "没有找到相关文章"
          : "没有符合搜索和筛选条件的文章")
        : source ? "没有符合当前来源和阅读状态的藏书" : "没有符合当前状态的文章";
      setMyArticlesMessage(emptyMessage, "empty");
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const article of visibleArticles) {
      const row = personal.get(article);
      if (!row) {
        const item = createMyArticleListItem(article, { deletedView });
        const cover = jacket(article);
        if (deletedView) item.querySelector(".learningArticleIcon").replaceWith(cover);
        else item.querySelector(".learningArticleIcon").replaceWith(shelfCover(cover, item.querySelector(".myArticleOpenButton"), fadeCover));
        fragment.append(item);
        continue;
      }
      const valid = () => identity === learningIdentityEpoch && renderVersion === myArticlesRenderVersion &&
        privateShelf.owner === getLearningOwner() && document.getElementById("myArticlesModal").classList.contains("show");
      const item = privateShelf.personalCard(row, {
        owner: privateShelf.owner, valid, refresh: renderMyArticles,
        api: { readLearningScope, openPrivateReader, openLingoTypePractice }
      });
      item.className = "edPrivateItem";
      const actions = item.querySelector(".learningCardActions");
      const read = actions.firstElementChild;
      const more = document.createElement("details");
      more.innerHTML = "<summary>练习与管理</summary>";
      more.append(...Array.from(actions.children).slice(1));
      actions.append(more);
      const label = document.createElement("small");
      label.textContent = "AI 定制 · 仅本机" + (row.reading?.resume ? " · 可续读" : "");
      actions.before(label);
      item.prepend(shelfCover(jacket(article), read, fadeCover));
      fragment.append(item);
    }
    box.dataset.state = "ready";
    box.replaceChildren(fragment);
  } catch (error) {
    if (renderVersion !== myArticlesRenderVersion ||
        renderView !== myArticlesView || renderFilter !== myArticlesFilter ||
        renderSearchQuery !== myArticlesSearchQuery) return;
    setMyArticlesMessage(
      `文章读取失败：${error.message || "未知错误"}`,
      "error",
      true
    );
  }
}

async function openMyArticles() {
  if (myArticlesHistoryNavigationPending) return false;

  const modal = document.getElementById("myArticlesModal");
  const currentMarker = getMyArticlesHistoryMarker();
  if (modal?.classList.contains("show") && currentMarker) return true;
  if (currentMarker) {
    return applyMyArticlesHistoryState(currentMarker, { resetSessionState: true });
  }

  myArticlesHistorySessionId = createMyArticlesHistorySessionId();
  const activeMarker = pushMyArticlesHistoryState("active");
  return applyMyArticlesHistoryState(activeMarker, { resetSessionState: true });
}

async function openSavedArticle(articleId, options = {}) {
  cancelReadingInput();
  if (!options.fromHistory && !options.draftConfirmed && !confirmReplacingUnsavedDraft()) return false;
  const openGeneration = ++readerOpenGeneration;
  const renderGeneration = readingPositionRenderToken;
  const movementGeneration = readerMovementGeneration;
  cancelCloudResumeRestore();
  const openCurrent = () => openGeneration === readerOpenGeneration && renderGeneration === readingPositionRenderToken &&
    options.isCurrent?.() !== false;

  try {
    await flushReadingProgress();

    const library = window.LingoFlowArticleLibrary;
    if (!library) throw new Error("文章数据层未加载，请刷新页面后重试。");

    const article = await library.getArticle(articleId);
    if (!article || article.deletedAt) throw new Error("这篇文章已经不存在。");
    if (!openCurrent()) return false;
    const presentation = options.featured?.content === article.content ? options.featured :
      article.sourceType === "library" && article.sourceId?.startsWith("featured:")
        ? import("./featured-page.mjs?v=editions-a")
          .then(page => page.featuredReaderPresentation(article)).catch(() => null)
        : null;
    const restore = new AbortController();
    pendingCloudResumeRestore = restore;
    try {
      if (!options.skipCloudRestore) await window.LingoFlowProgressRestoreApp?.restoreForOpen(articleId, {
        signal: restore.signal,
        isCurrent: () => openCurrent() && movementGeneration === readerMovementGeneration
      });
    } finally {
      if (pendingCloudResumeRestore === restore) pendingCloudResumeRestore = null;
      restore.abort();
    }
    if (!openCurrent()) return false;

    const openedArticle = await library.updateArticleReading(article.id, {
      lastReadAt: articleOpenedAt(article)
    });
    const featured = await presentation;
    if (!openCurrent()) return false;
    const glossIndex = featured && openedArticle.sourceType === "library" &&
      openedArticle.sourceId === "featured:" + featured.id && featured.content === openedArticle.content
      ? await import("./featured-page.mjs?v=editions-a").then(page => page.readerGlosses(featured)).catch(() => null)
      : null;
    if (!openCurrent()) return false;

    cancelEnglishSpeech();
    hidePhraseSelectionToolbar(true);
    closeWordCard();
    resetTxtImportUI();

    privateDraft = null;
    activeArticleId = openedArticle.id;
    currentArticle = openedArticle;
    articleDraftMode = "active";
    draftSource = getArticleSource(openedArticle);
    initializeReadingProgressSession(openedArticle);

    leaveLibraryForReader();
    await renderArticleText(openedArticle.content, {
      glossIndex,
      articleTitle: openedArticle.title,
      featured: featured?.content === openedArticle.content ? featured : null,
      restoreReading: openedArticle.reading
    });
    if (!options.fromHistory) pushReaderHistoryState(openedArticle.id);
    return true;
  } catch (error) {
    if (!options.fromHistory && options.isCurrent?.() !== false) {
      alert(`无法打开文章：${error.message || "未知错误"}`);
    }
    return false;
  }
}

async function startNewDraftFromMyArticles() {
  if (!confirmReplacingUnsavedDraft()) return false;
  await startNewArticleDraft();
  closeModal("myArticlesModal");
  return true;
}

function deriveArticleTitle(text, source) {
  if (source.sourceType === "txt" && source.sourceTitle) {
    const filenameTitle = source.sourceTitle.replace(/\.txt$/i, "").trim();
    if (filenameTitle) return filenameTitle;
  }

  const firstLine = String(text || "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .find(Boolean);
  return firstLine ? firstLine.slice(0, 80) : "未命名文章";
}

function getEditedArticleTitle(article, text) {
  const nextDerivedTitle = deriveArticleTitle(text, getArticleSource(article));
  const storedTitle = String(article?.title || "").trim();
  if (!storedTitle) return nextDerivedTitle;

  const previousDerivedTitle = deriveArticleTitle(
    article?.content || "",
    getArticleSource(article)
  );
  return storedTitle === previousDerivedTitle ? nextDerivedTitle : storedTitle;
}

function setReaderArticleTitleState(title) {
  readerArticleTitleState = String(title || "").trim() || "未命名文章";
  const titleElement = document.getElementById("readerArticleTitle");
  const titleMarker = document.getElementById("readerDocumentTitleMarker");
  if (titleElement) titleElement.textContent = readerArticleTitleState;
  if (titleMarker) titleMarker.dataset.title = readerArticleTitleState;
}

function renderReaderIntroduction(text, featured) {
  const heading = document.getElementById("readerHeading");
  const subtitle = document.getElementById("readerSubtitle");
  const meta = document.getElementById("readerArticleMeta");
  heading.textContent = readerArticleTitleState;
  heading.lang = featured ? "en" : "";
  heading.hidden = text.trimStart().split(/\r?\n/, 1)[0]?.trim() === readerArticleTitleState;
  subtitle.textContent = featured?.titleZh ?? "";
  subtitle.hidden = !subtitle.textContent;
  meta.replaceChildren();
  if (featured) {
    const level = document.createElement("span");
    level.textContent = featured.level;
    meta.append(level, ` · ${featured.topic} · 约 ${featured.minutes} 分钟`);
  }
  meta.hidden = !meta.textContent;
  document.getElementById("article").setAttribute("aria-labelledby", heading.hidden ? "readerArticleTitle" : heading.id);
}

function setReaderShellActive(active) {
  if (active && !wordVisit) {
    practicePage?.unmount();
    featuredPage?.unmount();
    learningArchivePage?.unmount();
    showPersonal(false);
  }
  const toolbar = document.getElementById("readingToolbar");
  const layout = document.getElementById("readerLayout");

  if (!active && document.body.classList.contains("readerActive")) document.querySelector(".edTurning")?.remove();
  document.body.classList.toggle("readerActive", active);
  if (!active && layout?.classList.contains("keepDictionarySpace")) releaseDictionarySpace();
  toolbar?.classList.toggle("show", active);
  layout?.classList.toggle("show", active);

  if (!active) {
    updateReadingProgress();
    const sizeNotice = document.getElementById("articleCloudSizeNotice");
    if (sizeNotice) sizeNotice.hidden = true;
    closeReaderPopovers();
    toolbar?.classList.remove("readerHeaderHidden", "readerTitleVisible");
    readerTitleVisibilityObserver?.disconnect();
    readerTitleVisibilityObserver = null;
    readerHeaderIgnoreScrollUntil = 0;
    readerArticleTitleState = "";
    resetReaderHeaderScrollIntent();
    return;
  }

  if (!readerArticleTitleState) setReaderArticleTitleState("未命名文章");
  keepReaderHeaderVisible(350);
  observeReaderDocumentTitle();
}

function getDraftArticlePayload(text) {
  const source = normalizeDraftSource(draftSource);
  const payload = {
    title: deriveArticleTitle(text, source),
    content: text,
    sourceType: source.sourceType
  };

  if (source.sourceId) payload.sourceId = source.sourceId;
  if (source.sourceTitle) payload.sourceTitle = source.sourceTitle;
  if (source.sourceAttribution) payload.sourceAttribution = source.sourceAttribution;
  return payload;
}

async function persistArticleDraft(text) {
  const writer = window.LingoFlowArticleSyncWriteService;
  if (!writer) throw new Error("文章数据层未加载，请刷新页面后重试。");

  const now = new Date().toISOString();
  const editingCurrent = Boolean(
    activeArticleId &&
    currentArticle?.id === activeArticleId &&
    (articleDraftMode === "editing" || articleDraftMode === "active")
  );

  if (editingCurrent) {
    const changes = {
      title: getEditedArticleTitle(currentArticle, text),
      content: text,
      lastReadAt: now
    };

    if (currentArticle.sourceType === "txt" && draftSource.sourceType === "paste") {
      changes.sourceType = "paste";
      changes.sourceTitle = "";
      changes.sourceAttribution = "";
    }

    return await writer.updateArticle(activeArticleId, changes);
  }

  return await writer.createArticle(getDraftArticlePayload(text));
}

async function renderArticleText(text, options = {}) {
  cancelReadingInput();
  cancelCloudResumeRestore();
  const article = document.getElementById("article");
  const renderToken = ++readingPositionRenderToken;
  const fingerprintPromise = options.wordSpan ? null : window.LingoFlowReadingResume.fingerprintContent(text)
    .catch(error => {
      console.warn("Resume checkpoint fingerprint unavailable:", error?.message || "unknown");
      return null;
    });

  suppressReadingProgressSave = true;
  cancelScheduledReadingSave();
  hidePhraseSelectionToolbar(true);
  readerGlossIndex = options.glossIndex ?? new Map();
  currentArticleText = text;
  article.innerHTML = "";
  const titleMarker = document.createElement("span");
  titleMarker.id = "readerDocumentTitleMarker";
  titleMarker.className = "readerDocumentTitleMarker";
  titleMarker.setAttribute("aria-hidden", "true");
  article.appendChild(titleMarker);
  setReaderArticleTitleState(
    options.articleTitle ||
    currentArticle?.title ||
    deriveArticleTitle(text, getArticleSource(currentArticle))
  );
  renderReaderIntroduction(text, options.featured);
  articleMatches = [];
  articleMatchIndex = -1;

  const findInput = document.getElementById("articleFindInput");
  if (findInput) findInput.value = "";

  const findCount = document.getElementById("articleFindCount");
  if (findCount) findCount.textContent = "";

  const regex = currentArticle?.personalOwner
    ? /[A-Za-z]+(?:['’-][A-Za-z]+)*/g
    : /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      article.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index))
      );
    }

    const piece = match[0];
    const start = match.index;
    const span = document.createElement("span");
    span.className = "word";
    span.textContent = piece;
    if (options.wordSpan && start >= options.wordSpan[0] && start + piece.length <= options.wordSpan[1]) {
      span.classList.add("wpAnchor");
    }
    span.dataset.sentence = extractSentenceAt(text, match.index);
    span.dataset.paragraphIndex = String(getArticleParagraphIndex(text, match.index));

    span.addEventListener("click", function(event) {
      if (consumePhraseSelectionWordClick()) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      document.querySelectorAll(".word").forEach(item => {
        item.classList.remove("active");
      });

      span.classList.add("active");
      speakWord(piece);
      const gloss = glossAt(start, start + piece.length, false);
      showWordCard(piece, gloss?.sentence || span.dataset.sentence || "", "article", gloss);
    });

    article.appendChild(span);
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    article.appendChild(
      document.createTextNode(text.slice(lastIndex))
    );
  }

  document.getElementById("inputPanel").style.display = "none";
  setReaderShellActive(true);
  if (options.wordSpan) {
    await waitForReadingLayout();
    if (renderToken !== readingPositionRenderToken) return;
    const anchor = article.querySelector(".wpAnchor");
    if (!anchor) throw new Error("Source position unavailable");
    anchor.scrollIntoView({block:"center", behavior:"instant"});
    if (window.scrollY < 100) window.scrollTo({top:0, behavior:"instant"});
    updateReadingProgress();
    return;
  }
  const sizeNotice = document.getElementById("articleCloudSizeNotice");
  if (sizeNotice) {
    const signedIn = window.LingoFlowSupabaseAuth?.getState?.().status === "authenticated";
    sizeNotice.hidden = !signedIn || window.LingoFlowArticleSyncSize
      .validateArticleCloudSyncSize({ content: text }).status === "valid";
    sizeNotice.textContent = sizeNotice.hidden ? "" :
      "这篇文章超过 1 MB 云同步上限，已保存在本机，但不会同步到其他设备。";
  }

  const contentFingerprint = await fingerprintPromise;
  if (renderToken !== readingPositionRenderToken) return;
  if (readingProgressSession?.articleId === activeArticleId) {
    readingProgressSession.contentFingerprint = contentFingerprint;
  }
  const matchingResume = window.LingoFlowReadingResume.validForContent(
    options.restoreReading, contentFingerprint
  );
  const restoreReading = matchingResume || options.restoreReading;
  if (restoreReading?.updatedAt) {
    await restoreArticleReadingPosition(restoreReading, renderToken);
    return;
  }

  window.scrollTo({ top: 0, behavior: "auto" });
  await waitForReadingLayout();
  if (renderToken !== readingPositionRenderToken) return;
  updateReadingProgress();
  establishReadingSessionBaseline(contentFingerprint);
  suppressReadingProgressSave = false;
}

function generateArticle() {
  const input = document.getElementById("inputText");
  const text = input.value;
  const restoreExistingReading = Boolean(
    activeArticleId &&
    currentArticle?.id === activeArticleId &&
    articleDraftMode === "editing"
  );

  if (!text.trim()) {
    alert("请先粘贴英文文章。");
    return Promise.resolve(null);
  }

  if (articleSavePromise) return articleSavePromise;

  const startButton = document.querySelector('.controls button[onclick="generateArticle()"]');
  if (startButton) startButton.disabled = true;
  input.disabled = true;

  const savePromise = (async () => {
    try {
      const savedArticle = await persistArticleDraft(text);
      activeArticleId = savedArticle.id;
      currentArticle = savedArticle;
      articleDraftMode = "active";
      draftSource = getArticleSource(savedArticle);
      initializeReadingProgressSession(savedArticle);
      await renderArticleText(savedArticle.content, {
        articleTitle: savedArticle.title,
        restoreReading: restoreExistingReading ? savedArticle.reading : null
      });
      if (!hasOpenedArticle(savedArticle)) {
        await window.LingoFlowArticleLibrary.updateArticleReading(savedArticle.id, {
          lastReadAt: articleOpenedAt(savedArticle)
        }).catch(() => {});
      }
      pushReaderHistoryState(savedArticle.id);
      void requestPersistentStorageBestEffort();
      return savedArticle;
    } catch (error) {
      console.error("Article save error:", error);
      alert(
        "文章保存失败：" + (error.message || "未知错误") +
        "\n\n草稿仍保留在当前页面，请稍后重试。"
      );
      return null;
    } finally {
      input.disabled = false;
      updateStartReadingButtonState();
    }
  })();

  articleSavePromise = savePromise;
  savePromise.finally(() => {
    if (articleSavePromise === savePromise) articleSavePromise = null;
  });
  return savePromise;
}

async function editArticle(view = "import") {
  cancelReadingInput();
  cancelCloudResumeRestore();
  await flushReadingProgress();
  readingPositionRenderToken += 1;
  suppressReadingProgressSave = false;
  cancelEnglishSpeech();
  hidePhraseSelectionToolbar(true);
  closeWordCard();

  if (privateDraft) {
    clearReadingProgressSession();
    ({activeArticleId,currentArticle,articleDraftMode} = privateDraft);
    privateDraft = null;
    readerGlossIndex.clear();
    currentArticleText = "";
    document.getElementById("article").replaceChildren();
  } else if (currentArticle && activeArticleId === currentArticle.id) {
    articleDraftMode = "editing";
    draftSource = getArticleSource(currentArticle);
    document.getElementById("inputText").value = currentArticle.content;
    updateStartReadingButtonState();
  }

  document.getElementById("inputPanel").style.display = "block";
  showLearningView(view);
  setReaderShellActive(false);
  void refreshHomeContinueReading();

  if (view !== "featured") window.scrollTo({ top: 0, behavior: "smooth" });
}

async function startNewArticleDraft(source = { sourceType: "paste" }, options = {}) {
  cancelReadingInput();
  cancelCloudResumeRestore();
  await flushReadingProgress();
  clearReadingProgressSession();
  readingPositionRenderToken += 1;
  suppressReadingProgressSave = false;
  cancelEnglishSpeech();
  hidePhraseSelectionToolbar(true);
  closeWordCard();

  privateDraft = null;
  activeArticleId = null;
  currentArticle = null;
  currentArticleText = "";
  articleDraftMode = "new";
  draftSource = normalizeDraftSource(source);

  if (draftSource.sourceType !== "txt") {
    resetTxtImportUI();
  }

  document.getElementById("inputText").value = "";
  updateStartReadingButtonState();
  document.getElementById("inputPanel").style.display = "block";
  showLearningView("import");
  setReaderShellActive(false);
  updateReadingProgress();
  void refreshHomeContinueReading();

  if (options.updateHistory !== false) pushLearningHistoryState("import");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =========================
   TXT 导入
   ========================= */

/* Esc 键关闭释义卡 */
document.addEventListener("keydown", function(event) {
  if (event.key === "Escape") {
    hidePhraseSelectionToolbar(true);
    closeWordCard();
  }
});

function initializeFavoriteSync() {
  const coordinator = window.LingoFlowFavoriteAppSync;
  if (!coordinator || typeof coordinator.bootstrap !== "function") return;

  window.addEventListener("lingoflow:favorite-sync-applied", () => {
    refreshFavoriteUi();
    const modal = document.getElementById("favoritesModal");
    if (modal?.classList.contains("show") || journalHost?.parentNode === modal) renderFavorites();
  });

  void coordinator.bootstrap().then(result => {
    if (result.status === "ready") return coordinator.syncNow();
    return null;
  }).catch(error => {
    console.warn("Favorite Sync startup unavailable:", error?.message || "unknown");
  });
}

function initializeArticleSync() {
  const coordinator = window.LingoFlowArticleSyncApp;
  if (!coordinator || typeof coordinator.start !== "function") return;
  void coordinator.start().catch(error => {
    console.warn("Article Sync startup unavailable:", error?.message || "unknown");
  });
}

async function initializeAfterWorkspaceRecovery() {
  const recovery = await window.LingoFlowAccountSwitchService?.recoverInterruptedSwitch();
  if (recovery && !["ready", "rolled-back", "finalized"].includes(recovery.status)) {
    console.warn("Workspace transition recovery required:", recovery.reason || "unknown");
    return;
  }
  initializeModalSystem();
  initializeLearningSpace();
  void import("./featured-page.mjs?v=editions-a").then(({ renderHomeFeatured }) => renderHomeFeatured(
    document.getElementById("learningHome"), article => openFeaturedArticle(article, undefined, "home")
  )).catch(error => console.warn("Home featured preview unavailable:", error?.message));
  window.LingoFlowAnnouncements?.initialize();
  updateLegacyImportModePresentation();
  window.addEventListener("lingoflow:auth-state", updateSettingsAccountSummary);
  window.addEventListener("lingoflow:favorite-sync-status", updateSettingsAccountSummary);
  window.addEventListener("lingoflow:article-sync-status", updateSettingsAccountSummary);
  ensureHistoryMigration();
  initializeFavoriteSync();
  initializeArticleSync();
  initializeDictionaryOnStartup();
  updateVocabBadges();
  applyReadingPreferences();
  initializeSpeechPreferences();
  setupTextDropZone();
  setupPhraseSelection();
  initializeReaderShell();
  checkBackupReminder();
  updateReadingProgress();
  initializeAppNavigation();
  void refreshHomeContinueReading();
}
void initializeAfterWorkspaceRecovery();

document.addEventListener("keydown", function(event) {
  if (event.key === "Escape") {
    closeReaderPopovers();
    hideSearchSuggestions();
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    if (getTopOpenModal()) return;
    event.preventDefault();
    const search = document.getElementById("directSearchInput");
    void (async () => {
      if (!await openLearningView("home", { focus: false })) return;
      search.focus();
      search.select();
      search.scrollIntoView({ behavior: "smooth", block: "center" });
    })();
  }
});
