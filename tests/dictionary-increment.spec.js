const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const additions = fs.readFileSync(path.resolve(__dirname, "../scripts/core-additions.tsv"), "utf8")
  .trim().split("\n").slice(1).map(line => line.split("\t")[0].toLowerCase());

test.beforeEach(async ({ page }) => {
  await page.route("**/js/supabase-config.js*", route => route.fulfill({
    contentType: "application/javascript", body: "window.LingoFlowSupabaseConfig = {};"
  }));
  await page.goto("/");
  await expect(page.locator(".edLead")).toBeVisible();
});

test("isolate all additions from old misses, retain old positive entries through reload and rollback", async ({ page }) => {
  await page.evaluate(async words => {
    const cache = LingoFlowCachedCloudDictionaryProvider;
    const old = cache.create({
      dataVersion: cache.DICTIONARY_DATA_VERSION,
      cloudProvider: {
        lookup: async ({ word }) => word === "window"
          ? { status: "found", headword: word, translation: "窗户" }
          : { status: "not_found" }
      }
    });
    for (const word of [...words, "window", "unlistedlexeme"]) await old.lookup({ word });
  }, additions);
  await page.reload();
  const verified = await page.evaluate(async words => {
    const cache = LingoFlowCachedCloudDictionaryProvider;
    let available = false;
    const calls = [];
    const cloudProvider = {
      lookup: async ({ word }) => {
        calls.push(word);
        return available ? { status: "found", headword: word, translation: "测试释义" }
          : { status: "not_found" };
      }
    };
    const current = cache.create({ cloudProvider });
    await current.lookup({ word: "radio" });
    available = true;
    const found = [];
    for (const word of words) {
      if ((await current.lookup({ word })).status === "found") found.push(word);
    }
    const explicitSnapshot = cache.create({
      cloudProvider, dataVersion: LingoFlowCoreLemmaPack.EXPECTED_DATA_VERSION
    });
    await explicitSnapshot.lookup({ word: "radio" });
    const unchanged = await current.lookup({ word: "window" });
    const unknown = await current.lookup({ word: "unlistedlexeme" });
    return { calls, found, unchanged, unknown };
  }, additions);
  expect(verified.calls).toEqual(["radio", ...additions]);
  expect(verified.found).toEqual(additions);
  expect(verified.unchanged.translation).toBe("窗户");
  expect(verified.unknown.status).toBe("not_found");
  await page.reload();
  const results = await page.evaluate(async () => {
    const cache = LingoFlowCachedCloudDictionaryProvider;
    const cloudProvider = { lookup: async () => ({ status: "unavailable" }) };
    const old = cache.create({ cloudProvider, dataVersion: cache.DICTIONARY_DATA_VERSION });
    const current = cache.create({ cloudProvider });
    return [
      await old.lookup({ word: "radio" }), await current.lookup({ word: "radio" }),
      await current.lookup({ word: "window" }), await current.lookup({ word: "unseen" })
    ];
  });
  expect(results.map(value => value.status)).toEqual(["not_found", "found", "found", "unavailable"]);
});

test("wrong acronym and ambiguous inflection stay unresolved after an exact miss", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const calls = [];
    const resolver = LingoFlowCloudLemmaResolver.create({
      cloudProvider: { lookup: async ({ word }) => {
        calls.push(word);
        return { status: "not_found" };
      } },
      getLemmaCandidates: word => word === "less" ? ["les"] : ["life", "live"]
    });
    await resolver.lookup({ word: "Less" });
    await resolver.lookup({ word: "lives" });
    return calls;
  });
  expect(result).toEqual(["less", "lives"]);
});

test("offline legacy data keeps both senses, custom definitions and technical meanings", async ({ page }) => {
  const values = await page.evaluate(async () => {
    const db = await openECDICTDatabase();
    const transaction = db.transaction(["entries", "lemmas"], "readwrite");
    const rows = { radio: "收音机", lives: "life的复数", life: "生命", less: "较少", les: "发射脱离系统", chasing: "[建] 周镂" };
    for (const [word, translation] of Object.entries(rows)) {
      transaction.objectStore("entries").put({ word, translation });
    }
    transaction.objectStore("lemmas").put({ form: "less", lemma: "les" });
    transaction.objectStore("lemmas").put({ form: "lives", lemma: "life" });
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    const legacy = LingoFlowLegacyECDICTProvider.create({ isReady: () => true, lookupLegacy: lookupWord });
    const unavailableCloud = LingoFlowCachedCloudDictionaryProvider.create({
      cloudProvider: { lookup: async () => ({ status: "unavailable" }) }
    });
    LingoFlowDictionaryLookupService.setProviders([unavailableCloud, legacy]);
    const offline = await LingoFlowDictionaryLookupService.lookup({ word: "radio" });
    if (offline.source !== "legacy_ecdict" || offline.translation !== "收音机") {
      throw new Error("A cold offline lookup must still reach the installed ECDICT.");
    }
    const answers = [];
    for (const word of ["less", "lives", "chasing"]) {
      answers.push(toLegacyLookupResult(await legacy.lookup({ word })).meaning);
    }
    for (const source of ["supabase_core", "dictionary_cache"]) {
      for (const translation of ["[建] 周镂", "原有自定义释义"]) {
        answers.push(toLegacyLookupResult({ query: "chasing", headword: "chasing", source, translation }).meaning);
      }
    }
    return answers;
  });
  expect(values[0]).toBe("较少");
  expect(values[1]).toMatch(/居住.*live[\s\S]*生命.*life/);
  for (const i of [2, 3, 5]) expect(values[i]).toMatch(/追赶[\s\S]*周镂/);
  for (const i of [4, 6]) expect(values[i]).toBe("原有自定义释义");
});
