const { test, expect } = require("./progress-strict-test");
const { contentBundle } = require("./public-content-fixture");

const publicPath = "**/rest/v1/lingoflow_public_content?**";
const card = page => page.locator(".featuredArticle").filter({ hasText: "窗边的香草" });
const personalArticles = page => page.evaluate(() => window.LingoFlowArticleLibrary.listArticles({ includeDeleted: true }));

async function prepare(page, handler) {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.route("**/js/supabase-config.js*", route => route.fulfill({ contentType: "application/javascript",
    body: 'window.LingoFlowSupabaseConfig = { projectUrl: location.origin, publishableKey: "sb_publishable_mock", publicContentEnabled: true };' }));
  await page.route(publicPath, handler);
}

async function openFeatured(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "精选阅读", exact: true }).click();
  await expect(page.getByRole("heading", { name: "精选阅读", exact: true, level: 2 })).toBeVisible();
}

test("published reading and its exercises are paired; cache survives network failure; updates preserve the personal copy", async ({ page }) => {
  let remote = contentBundle();
  remote.article.content += " The kitchen smells fresh every morning.".repeat(110);
  remote.assets.wordCount += 770;
  let failure = false;
  let requests = 0;
  await prepare(page, async route => {
    requests++;
    expect(route.request().method()).toBe("GET");
    expect(route.request().headers().apikey).toBe("sb_publishable_mock");
    expect(route.request().headers().authorization).toBeUndefined();
    if (failure) return route.fulfill({ status: 503 });
    return route.fulfill({ json: [{ revision: remote.article.contentVersion,
      payload: { schemaVersion: 1, articles: [remote] } }] });
  });
  await openFeatured(page);
  await expect(page.locator(".featuredArticle")).toHaveCount(6);
  await card(page).getByRole("button", { name: "句子练习" }).click();
  await page.getByRole("button", { name: "开始本轮" }).click();
  await expect(page.locator('[data-practice="studyEnglish"]')).toHaveText(remote.sentences[0].english);
  expect(await personalArticles(page)).toEqual([]);
  await page.goBack();
  await card(page).getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerArticleTitle")).toHaveText(remote.article.titleEn);
  await expect.poll(() => page.evaluate(() => suppressReadingProgressSave)).toBe(false);
  await page.mouse.move(620, 430);
  await page.mouse.wheel(0, 800);
  await expect.poll(async () => (await personalArticles(page))[0]?.reading?.resume?.progress ?? 0).toBeGreaterThan(0);
  const [saved] = await personalArticles(page);
  expect(saved.id).toBe("article:featured:mock-garden");
  expect(saved.content).toBe(remote.article.content);
  expect(requests).toBe(1);

  await page.goBack();
  await expect(card(page)).toBeVisible();
  failure = true;
  await page.reload();
  await expect(card(page).getByRole("button", { name: "句子练习" })).toBeVisible();
  expect(requests).toBe(2);

  failure = false;
  remote = contentBundle({ version: 2, english: "Fresh herbs grow in the garden." });
  await page.reload();
  await card(page).getByRole("button", { name: "句子练习" }).click();
  await page.getByRole("button", { name: "开始本轮" }).click();
  await expect(page.locator('[data-practice="studyEnglish"]')).toHaveText(remote.sentences[0].english);
  await page.goBack();
  await card(page).getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerArticleTitle")).toHaveText(remote.article.titleEn);
  const [after] = await personalArticles(page);
  expect(after.id).toBe(saved.id);
  expect(after.content).toBe(saved.content);
  expect(after.reading).toEqual(saved.reading);
  expect(requests).toBe(3);
});

test("a fresh browser with an invalid or unavailable public release still reads the bundled catalog", async ({ page }) => {
  const broken = contentBundle();
  broken.sentences[0].articleId = "unrelated";
  await prepare(page, route => route.fulfill({ json: [{ revision: 1,
    payload: { schemaVersion: 1, articles: [broken] } }] }));
  await openFeatured(page);
  await expect(page.locator(".featuredArticle")).toHaveCount(5);
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator(".featuredArticle").first().getByRole("button", { name: "句子练习" })).toBeVisible();
  expect(await personalArticles(page)).toEqual([]);
});

test("Reader keeps occurrence meanings local to a specific range, including after cached reopen", async ({ page }) => {
  const english = "A rose rose near the window.";
  const bundle = contentBundle({ english });
  bundle.assets.occurrences = [2, 7].map((offset, i) => ({
    expression: "rose", kind: "word", partOfSpeech: i ? "v." : "n.",
    meaningZh: i ? "升起" : "玫瑰", credit: "fixture",
    context: { sentence: english, form: "rose", offset, paragraphIndex: 0, sentenceIndex: 0 }
  }));
  let offline = false;
  await prepare(page, route => offline ? route.abort() : route.fulfill({
    json: [{ revision: 1, payload: { schemaVersion: 1, articles: [bundle] } }]
  }));
  await openFeatured(page);
  const read = () => card(page).locator('[data-card="read"]').click();
  await read();
  const roses = page.locator("#article .word").filter({ hasText: /^rose$/ });
  const gloss = page.locator("#readerGloss");
  const history = () => page.evaluate(() => getQueryEventRepository().list());
  expect(await history()).toHaveLength(0);
  await page.evaluate(() => {
    const common = Object.freeze({ status: "found", headword: "rose", translation: "通用义" });
    window.LingoFlowDictionaryLookupService.setProviders([{ name: "fixture", lookup: async () => common }]);
    window.nextLookup = common;
  });
  await roses.first().click();
  await expect(gloss).toContainText("玫瑰");
  await expect(page.locator("#meaning")).toHaveText("通用义");
  await expect(page.locator("#meaning")).toBeVisible();
  await page.locator("#favoriteCurrentButton").click();
  await expect(page.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed", "true");
  const favorites = () => page.evaluate(() => window.LingoFlowFavoriteRepository.list());
  const first = await favorites();
  expect(first).toMatchObject([{ meaning: "通用义", context: english, origin: { kind: "article" } }]);
  await roses.last().click();
  await expect(gloss).toContainText("升起");
  await expect.poll(history).toHaveLength(2);
  expect((await history()).map(row => row.meaning)).toEqual(expect.arrayContaining(["玫瑰", "升起"]));
  await expect(page.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed", "true");
  expect(await favorites()).toEqual(first);
  expect(await page.evaluate(() => window.nextLookup.translation)).toBe("通用义");
  await page.evaluate(() => {
    window.LingoFlowDictionaryLookupService.setProviders([{ name: "delayed", lookup: ({ word }) => word === "rose"
      ? new Promise(resolve => { window.finishOld = () => resolve(window.nextLookup); })
      : Promise.resolve({ status: "found", headword: word, translation: "窗户" }) }]);
  });
  await roses.first().click();
  await expect(page.locator("#favoriteCurrentButton")).toBeDisabled();
  await page.locator("#article .word").last().click();
  await page.evaluate(() => window.finishOld());
  await expect(gloss).toBeHidden();
  await expect(page.locator("#meaning")).toHaveText("窗户");
  await page.goBack();
  await expect(card(page)).toBeVisible();
  offline = true;
  await page.reload();
  await read();
  // The previous page's dictionary fixture is gone. Keep the cached Reader check offline too.
  await page.evaluate(() => window.LingoFlowDictionaryLookupService.setProviders([{
    name: "offline", lookup: async () => ({ status: "unavailable", reason: "legacy_dictionary_not_ready" })
  }]));
  await roses.last().click();
  await expect(gloss).toContainText("升起");
  await expect(page.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed", "true");
  expect(await favorites()).toEqual(first);
});

test("unavailable general dictionary leaves favorite fields empty, with the source retained", async ({ page }) => {
  const bundle = contentBundle();
  const sentence = bundle.article.content;
  bundle.assets.vocabulary[0].context = { form: "grows", sentence, paragraphIndex: 0, sentenceIndex: 0 };
  await prepare(page, route => route.fulfill({ json: [{ revision: 1, payload: { schemaVersion: 1, articles: [bundle] } }] }));
  await openFeatured(page);
  await card(page).locator('[data-card="read"]').click();
  await page.evaluate(() => window.LingoFlowDictionaryLookupService.setProviders([{
    name: "offline", lookup: async () => ({ status: "unavailable", reason: "legacy_dictionary_not_ready" })
  }]));
  await page.locator("#article .word").filter({ hasText: /^grows$/ }).click();
  await expect(page.locator("#readerGloss")).toContainText("种植");
  await page.locator("#favoriteCurrentButton").click();
  await expect(page.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => window.LingoFlowFavoriteRepository.list())).toMatchObject([
    { meaning: "", partOfSpeech: "", context: sentence, origin: { kind: "article" } }
  ]);
  expect(await page.evaluate(() => getQueryEventRepository().list())).toMatchObject([{ meaning: "种植" }]);
  const historyFavorite = await page.evaluate(async () => {
    window.LingoFlowDictionaryLookupService.setProviders([{
      name: "general", lookup: async () => ({ status: "found", headword: "herbs", translation: "草本植物" })
    }]);
    const learning = startLearningLookup(currentArticleText);
    addToVocab("herbs", { meaning: "文中特定义" }, "article", await learning.metadata);
    return favoriteHistoryWord("herbs");
  });
  expect(historyFavorite).toMatchObject({ meaning: "草本植物", context: sentence, origin: { kind: "query-history" } });
  expect(await page.evaluate(() => getQueryEventRepository().list())).toHaveLength(2);
});
