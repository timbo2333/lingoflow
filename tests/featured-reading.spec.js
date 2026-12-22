const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");
const { catalog, sentences, editorial, readOnly, practiceOnly } = require("./featured-fixture");
const { contentBundle } = require("./public-content-fixture");

const articles = page => page.evaluate(() => window.LingoFlowArticleLibrary.listArticles({ includeDeleted: true }));
const card = (page, title) => page.locator(".featuredArticle").filter({ hasText: title });
const personalId = `article:featured:${editorial.id}`;

async function prepare(page, { fixtures = true } = {}) {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  if (fixtures) {
    await page.route("**/data/featured/catalog.json", route => route.fulfill({ json: catalog }));
    await page.route("**/data/lingotype/sentences.json", route => route.fulfill({ json: sentences }));
  }
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
}

async function openFeatured(page) {
  await page.getByRole("button", { name: "浏览精选" }).click();
  await expect(page.getByRole("heading", { name: "精选阅读", exact: true, level: 2 })).toBeVisible();
}

test("an empty catalog is independent from the personal library", async ({ page }) => {
  await prepare(page, { fixtures: false });
  await page.route("**/data/featured/catalog.json", route => route.fulfill({ json: { schemaVersion: 1, articles: [] } }));
  await openFeatured(page);
  await expect(page.getByText("首批精选文章正在准备中。")).toBeVisible();
  await expect(page.locator(".featuredArticle")).toHaveCount(0);
  expect(await articles(page)).toEqual([]);
});

test("home previews real readable articles and reuses the same Reader copy as the catalog", async ({ page }) => {
  await prepare(page);
  const home = page.locator("#learningHome");
  const list = home.locator("#homeFeaturedList");
  await expect(home.getByRole("button", { name: "开始阅读", exact: true })).toBeVisible();
  await expect(home.getByRole("button", { name: "导入文章" }).first()).toBeVisible();
  await expect(list.locator("button")).toHaveCount(1);
  await expect(list).toContainText(readOnly.titleEn);
  await expect(list).not.toContainText(editorial.titleEn);
  await expect(list).not.toContainText(practiceOnly.titleEn);
  expect(await articles(page)).toEqual([]);
  await expect(home.locator("#homeStarterEnglish")).toHaveText(editorial.titleEn);
  await home.getByRole("button", { name: "开始阅读", exact: true }).click();
  await expect(page.locator("#readerArticleTitle")).toHaveText(editorial.titleEn);
  await expect.poll(() => page.evaluate(() => history.state?.lingoflowNavigation?.view)).toBe("reader");
  await page.goBack();
  await openFeatured(page);
  await card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerArticleTitle")).toHaveText(editorial.titleEn);
  expect((await articles(page)).map(article => article.id)).toEqual([personalId]);
});

test("mobile dock shows only real actions and combines search, topic and level", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await prepare(page);
  await expect(page.locator(".edDock")).toBeVisible();
  await page.getByRole("button", { name: "精选阅读", exact: true }).click();
  await expect(page.locator("body")).toHaveClass(/darkMode/);
  await expect(page.locator(".featuredArticle")).toHaveCount(3);
  await expect(card(page, editorial.titleEn).getByRole("button")).toHaveCount(3);
  await expect(card(page, editorial.titleEn).getByRole("button", { name: /查看详情/ })).toBeVisible();
  await expect(card(page, readOnly.titleEn).getByRole("button", { name: "句子练习" })).toHaveCount(0);
  await expect(card(page, practiceOnly.titleEn).getByRole("button", { name: "开始阅读" })).toHaveCount(0);
  await page.getByLabel("主题", { exact: true }).selectOption("日常生活");
  await page.getByLabel("难度", { exact: true }).selectOption("A2");
  await page.getByRole("searchbox", { name: "标题搜索" }).fill("ＭＡＲＫＥＴ");
  await expect(page.locator(".featuredArticle")).toHaveCount(1);
  await expect(card(page, editorial.titleEn)).toContainText("约 4 分钟");
  await page.getByRole("searchbox", { name: "标题搜索" }).fill("图书馆");
  await expect(page.locator(".featuredArticle")).toHaveCount(1);
  await expect(card(page, practiceOnly.titleEn)).toBeVisible();
  await page.getByLabel("难度", { exact: true }).selectOption("B1");
  await expect(page.getByText("没有符合条件的文章。")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await articles(page)).toEqual([]);
});

test("article-linked practice selects exactly its own sentences without importing anything", async ({ page }) => {
  await prepare(page);
  await openFeatured(page);
  await card(page, editorial.titleEn).getByRole("button", { name: "句子练习" }).click();
  await expect(page.locator('[data-practice="source"]')).toHaveText("文章配套练习");
  await expect(page.locator('[data-practice="articleTitle"]')).toHaveText(`文章来源 · ${editorial.titleZh}`);
  await page.getByLabel("每轮句数").selectOption("10");
  await page.getByRole("button", { name: "开始本轮" }).click();
  await expect(page.locator('[data-practice="progress"]')).toHaveText("第 1 句 / 共 1 句");
  await expect(page.getByRole("progressbar", { name: "本轮已处理句数" })).toHaveJSProperty("value", 0);
  await expect(page.locator('[data-practice="studyEnglish"]')).toHaveText(sentences[0].english);
  await page.getByRole("button", { name: "开始默写" }).click();
  await page.getByLabel("英文原句", { exact: true }).fill(sentences[0].english);
  await expect(page.locator('[data-practice="reviewEnglish"]')).toHaveText(sentences[0].english);
  await expect(page.getByRole("progressbar", { name: "本轮已处理句数" })).toHaveJSProperty("value", 1);
  await page.goBack();
  await expect(card(page, editorial.titleEn)).toBeVisible();
  expect(await articles(page)).toEqual([]);
});

test("Reader opens the saved copy repeatedly and retains reading progress after a catalog update", async ({ page }) => {
  await prepare(page);
  await openFeatured(page);
  const read = () => card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click();
  await read();
  await expect(page.locator("#readerArticleTitle")).toHaveText(editorial.titleEn);
  await expect.poll(() => page.evaluate(() => suppressReadingProgressSave)).toBe(false);
  await page.mouse.move(570, 430);
  await page.mouse.wheel(0, 1400);
  await expect.poll(() => page.evaluate(() => calculateArticleReadingSnapshot()?.progress || 0)).toBeGreaterThan(0.1);

  await page.route("**/data/featured/catalog.json", route => route.fulfill({ json: {
    schemaVersion: 1, articles: [{ ...editorial, contentVersion: 2, content: "A newer editorial copy." }]
  } }));
  await page.goBack();
  await expect(card(page, editorial.titleEn)).toBeVisible();
  await expect(page.locator("#readingProgress")).toHaveCSS("width", "0px");
  const before = await articles(page);
  expect(before).toHaveLength(1);
  expect(before[0].id).toBe(personalId);
  expect(before[0].sourceId).toBe(`featured:${editorial.id}`);
  expect(before[0].reading.resume.progress).toBeGreaterThan(0.1);

  await read();
  await expect(page.locator("#readerArticleTitle")).toHaveText(editorial.titleEn);
  await expect.poll(() => page.evaluate(() => calculateArticleReadingSnapshot()?.progress || 0)).toBeGreaterThan(0.1);
  await page.goBack();
  const after = await articles(page);
  expect(after).toHaveLength(1);
  expect(after[0].content).toBe(editorial.content);
  expect(after[0].reading).toEqual(before[0].reading);
});

test("recently deleted copies keep their identity and a declined draft is left in place", async ({ page }) => {
  await prepare(page);
  await openArticleImport(page);
  await page.locator("#inputText").fill("Please keep this unsaved draft.");
  await page.getByRole("button", { name: "精选阅读", exact: true }).click();
  page.once("dialog", dialog => dialog.dismiss());
  await card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click();
  expect(await articles(page)).toEqual([]);
  await page.goBack();
  await expect(page.locator("#inputText")).toHaveValue("Please keep this unsaved draft.");
  await page.locator("#inputText").fill("");
  await page.getByRole("button", { name: "精选阅读", exact: true }).click();
  await page.evaluate(async ({ editorial, personalId }) => {
    const library = window.LingoFlowArticleLibrary;
    await library.createArticle({ title: editorial.titleEn, content: editorial.content,
      sourceType: "library", sourceId: `featured:${editorial.id}` });
    await library.updateArticle(personalId, { deletedAt: "2026-12-01T12:00:00Z" });
  }, { editorial, personalId });
  await card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator('[data-featured="actionStatus"]')).toContainText("最近删除");
  expect((await articles(page)).map(({ id, deletedAt }) => ({ id, deletedAt })))
    .toEqual([{ id: personalId, deletedAt: "2026-12-01T12:00:00Z" }]);
});

test("simultaneous first opens from two tabs produce a single personal copy", async ({ page, context }) => {
  const second = await context.newPage();
  try {
    await Promise.all([prepare(page), prepare(second)]);
    await Promise.all([openFeatured(page), openFeatured(second)]);
    await Promise.all([page, second].map(tab =>
      card(tab, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click()));
    for (const tab of [page, second]) await expect(tab.locator("#readerArticleTitle")).toHaveText(editorial.titleEn);
    expect((await articles(page)).map(item => item.id)).toEqual([personalId]);
  } finally {
    await second.close();
  }
});

test("practice catalog failure leaves reading available and retry restores real practice links", async ({ page }) => {
  await prepare(page);
  const path = "**/data/lingotype/sentences.json";
  const bad = route => route.fulfill({ status: 503 });
  await page.route(path, bad);
  await openFeatured(page);
  await expect(page.getByText("句子练习暂时无法加载。")).toBeVisible();
  await expect(card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" })).toBeVisible();
  await expect(card(page, editorial.titleEn).getByRole("button", { name: "句子练习" })).toHaveCount(0);
  await page.unroute(path, bad);
  await page.getByRole("button", { name: "重新加载精选" }).click();
  await expect(card(page, editorial.titleEn).getByRole("button", { name: "句子练习" })).toBeVisible();
});

test("a cold public directory keeps bundled articles visible until a manual retry loads the complete list", async ({ page }) => {
  let requests = 0;
  let recover;
  const recovered = new Promise(resolve => { recover = resolve; });
  await page.route("**/js/supabase-config.js*", route => route.fulfill({
    contentType: "application/javascript",
    body: 'window.LingoFlowSupabaseConfig = {projectUrl: location.origin, publishableKey: "sb_publishable_fixture", publicContentEnabled: true};'
  }));
  const release = [{ revision: 1, payload: { schemaVersion: 1, articles: [contentBundle()] } }];
  await page.route("**/rest/v1/lingoflow_public_content?*", async route => {
    if (++requests === 1) return route.abort("internetdisconnected");
    await recovered;
    return route.fulfill({ json: release });
  });
  await prepare(page);
  await openFeatured(page);
  await expect(page.getByText(/正在显示内置的精选文章/)).toBeVisible();
  await expect(page.locator(".featuredArticle")).toHaveCount(3);
  expect(requests).toBe(1);
  const search = page.getByRole("searchbox", { name: "标题搜索" });
  await search.fill("Market");
  const retry = page.getByRole("button", { name: "重新加载精选" });
  await retry.click();
  await expect.poll(() => requests).toBe(2);
  await expect(retry).toBeDisabled();
  await expect(card(page, editorial.titleEn)).toBeVisible();
  recover();
  await expect(retry).toBeHidden();
  await expect(page.getByText("精选目录已重新加载。")).toBeVisible();
  await expect(search).toHaveValue("Market");
  await search.clear();
  await expect(page.locator(".featuredArticle")).toHaveCount(4);
  await expect(card(page, "Herbs by the Window")).toBeVisible();
  expect(await articles(page)).toEqual([]);
});

test("an identity change before lookup completes discards the old open action", async ({ page }) => {
  await prepare(page);
  await openFeatured(page);
  await page.evaluate(() => {
    window.featuredLookupPending = false;
    const library = window.LingoFlowArticleLibrary;
    window.LingoFlowArticleLibrary = {
      ...library,
      async findArticleBySource(...args) {
        window.featuredLookupPending = true;
        await new Promise(resolve => { window.resumeFeaturedLookup = resolve; });
        return library.findArticleBySource(...args);
      }
    };
  });
  await card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" }).click();
  await expect.poll(() => page.evaluate(() => window.featuredLookupPending)).toBe(true);
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("lingoflow:auth-state", {
      detail: { status: "authenticated", user: { id: "fixture-account-b" } }
    }));
    window.resumeFeaturedLookup();
  });
  await expect(card(page, editorial.titleEn).getByRole("button", { name: "开始阅读" })).toBeEnabled();
  await expect(page.locator("#readerLayout")).toBeHidden();
  expect(await articles(page)).toEqual([]);
});

test("sync creation refuses an existing stable identity and a remote-known identity", async ({ page }) => {
  await prepare(page);
  const result = await page.evaluate(async ({ editorial, personalId }) => {
    const local = window.LingoFlowArticleLibrary;
    const input = { content: "Editorial replacement", title: "Replacement", sourceType: "library",
      sourceId: `featured:${editorial.id}` };
    const owner = { ownerId: "owner-a", bindingId: "binding-a" };
    const state = {
      getWorkspaceBinding: async () => ({ status: "ready", binding: owner }),
      getArticleSidecar: async () => ({ status: "ready", sidecar: { knownRevision: "revision:1" } }),
      prepareArticleMutation: async () => { throw new Error("Create must not prepare an update"); }
    };
    const engine = window.LingoFlowArticleSyncLocalEngine.create({
      state, repository: { getProjection: id => local.getArticle(id) }
    });
    const remoteKnown = await engine.createDesiredArticle(input, owner);
    await local.createArticle({ ...input, title: "Already saved", content: editorial.content });
    const existing = await engine.createDesiredArticle(input, owner);
    return { remoteKnown, existing, article: await local.getArticle(personalId) };
  }, { editorial, personalId });
  expect(result.remoteKnown.status).toBe("already-exists");
  expect(result.existing.status).toBe("already-exists");
  expect(result.article.content).toBe(editorial.content);
});
