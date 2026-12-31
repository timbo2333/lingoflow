const { test, expect } = require("./progress-strict-test");
const { contentBundle } = require("./public-content-fixture");

const panel = page => page.getByRole("region", { name: "为你推荐" });
const cards = page => panel(page).locator(".featuredRecommendation");

async function launch(page) {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
  await page.evaluate(() => {
    LingoFlowDictionaryLookupService.setProviders([{
      name: "isolated dictionary",
      lookup: async ({ word }) => ({ status: "found", headword: word, translation: "测试释义", pos: "n." })
    }]);
  });
}

async function nav(page, name) {
  await page.getByRole("navigation", { name: "主导航" }).getByRole("button", { name, exact: true }).click();
  if (name === "精选阅读") {
    const toggle = page.locator('[data-featured="suggest"]');
    if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
  }
}

async function lookup(page, word) {
  await page.locator("#directSearchInput").fill(word);
  await page.locator(".directSearchButton").click();
  await expect.poll(() => page.evaluate(async () => (await LingoFlowQueryEventBackupExport.exportQueryEvents())
    .payload?.queryEvents.at(-1)?.displayWord)).toBe(word);
}

async function authenticate(page, id) {
  await page.evaluate(id => {
    const state = id ? { status: "authenticated", user: { id } } : { status: "signed-out" };
    window.LingoFlowSupabaseAuth = {
      ...window.LingoFlowSupabaseAuth, getState: () => state, initialize: async () => state,
      getSessionContext: async () => ({ status: "unavailable", reason: "isolated-test" })
    };
    window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: state }));
  }, id);
}

test("visitor recommendations use actual lookup, assisted recall and a saved phrase without writing on browse", async ({ page }) => {
  await launch(page);
  await nav(page, "精选阅读");
  await expect(panel(page)).toContainText("查词、收藏表达或设置学习偏好后");
  await expect(cards(page)).toHaveCount(0);
  expect(await page.evaluate(async () => ({
    articles: await LingoFlowArticleLibrary.listArticles(),
    prefs: Object.keys(localStorage).filter(key => key.startsWith("LingoFlowReadingPreferences")),
    archive: (await indexedDB.databases()).some(database => database.name === "LingoFlowLearningMemory")
  }))).toEqual({ articles: [], prefs: [], archive: false });
  await nav(page, "首页");
  await lookup(page, "shop");
  await page.evaluate(() => LingoFlowFavoriteRepository.create({ type: "phrase", text: "five more minutes", meaning: "再给五分钟" }));
  await nav(page, "练习");
  const practice = name => page.locator(`[data-practice="${name}"]`);
  await page.locator('[data-review-mode="word"]').click();
  await practice("start").click();
  await practice("hint").click();
  await practice("shortAnswer").fill("shop");
  await practice("check").click();
  await expect(practice("reviewEnglish")).toHaveText("shop");
  await practice("next").click();
  await nav(page, "精选阅读");
  const related = cards(page).filter({ hasText: "Just Five More Minutes" });
  await expect(related).toContainText(/近期查过的词或词形 “shop”/i);
  await expect(related).toContainText(/收藏表达或其词形 “five more minutes”/i);
  await expect(related).toContainText(/用过提示或未能独立回忆的表达 “shop”/i);
  expect(await page.evaluate(() => LingoFlowArticleLibrary.listArticles())).toEqual([]);
  await related.getByRole("button", { name: "开始阅读", exact: true }).click();
  await expect(page.locator("#readerArticleTitle")).toHaveText("Just Five More Minutes");
  await expect.poll(() => page.evaluate(() => history.state?.lingoflowNavigation?.view)).toBe("reader");
  await page.goBack();
  await expect(related).toBeVisible();
});

test("mobile preferences affect recommendations independently of directory filters and persist only for the owner", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await launch(page);
  await lookup(page, "shop");
  await nav(page, "精选阅读");
  const section = panel(page);
  await expect(cards(page).filter({ hasText: "Just Five More Minutes" })).toBeVisible();
  await section.getByText("学习偏好", { exact: true }).click();
  await expect(section.getByLabel("偏好难度")).toHaveValue("");
  const candidate = section.getByRole("checkbox").first();
  const selectedTopic = await candidate.inputValue();
  await candidate.check();
  await section.getByLabel("偏好难度").selectOption("B1");
  await section.getByRole("button", { name: "保存偏好" }).click();
  await expect(section).toContainText("学习偏好已保存");
  await expect(section).toContainText("符合感兴趣的主题");
  await expect(page.locator(".featuredArticle")).toHaveCount(5);
  await page.getByRole("searchbox", { name: "标题搜索" }).fill("no matching title");
  await expect(page.locator(".featuredArticle")).toHaveCount(0);
  await expect(cards(page).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.reload();
  await page.locator('[data-featured="suggest"]').click();
  await expect(cards(page).first()).toBeVisible();
  await section.getByText("学习偏好", { exact: true }).click();
  await expect(section.getByLabel("偏好难度")).toHaveValue("B1");
  await expect(section.getByRole("checkbox", { name: selectedTopic, exact: true })).toBeChecked();
  await authenticate(page, "another-reader");
  await expect(section).toContainText("查词、收藏表达或设置学习偏好后");
  await expect(cards(page)).toHaveCount(0);
  await section.getByText("学习偏好", { exact: true }).click();
  await expect(section.getByLabel("偏好难度")).toHaveValue("");
  await section.getByLabel("偏好难度").selectOption("A2");
  await section.getByRole("button", { name: "保存偏好" }).click();
  await expect(section).toContainText("符合偏好难度");
  await authenticate(page, null);
  await expect(cards(page).first()).toBeVisible();
  await section.getByText("学习偏好", { exact: true }).click();
  await expect(section.getByLabel("偏好难度")).toHaveValue("B1");
  await expect(section.getByRole("checkbox", { name: selectedTopic, exact: true })).toBeChecked();
});

test("retry recalculates from the accepted catalog and keeps the active directory filter", async ({ page }) => {
  let remoteAvailable = false;
  const remote = contentBundle({ english: "Cilantro grows beside the window." });
  await page.route("**/js/supabase-config.js*", route => route.fulfill({
    contentType: "application/javascript",
    body: 'window.LingoFlowSupabaseConfig = { projectUrl: location.origin, publishableKey: "sb_publishable_mock", publicContentEnabled: true };'
  }));
  await page.route("**/rest/v1/lingoflow_public_content?**", route => {
    expect(route.request().method()).toBe("GET");
    return remoteAvailable
      ? route.fulfill({ json: [{ revision: 1, payload: { schemaVersion: 1, articles: [remote] } }] })
      : route.fulfill({ status: 503 });
  });
  await launch(page);
  await lookup(page, "cilantro");
  await nav(page, "精选阅读");
  await expect(panel(page)).toContainText("当前目录还没有匹配");
  await expect(page.locator(".featuredArticle")).toHaveCount(5);
  await page.getByRole("searchbox", { name: "标题搜索" }).fill("窗边");
  remoteAvailable = true;
  await page.getByRole("button", { name: "重新加载精选" }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText("“Cilantro”");
  await expect(page.getByRole("searchbox", { name: "标题搜索" })).toHaveValue("窗边");
  await expect(page.locator(".featuredArticle")).toHaveCount(1);
  await expect(page.locator(".featuredArticle")).toContainText("窗边的香草");
  expect(await page.evaluate(() => LingoFlowArticleLibrary.listArticles())).toEqual([]);
});

test("同一正文表达既查过又收藏时仅展示一次，保留其他命中", async ({ page }) => {
  await launch(page);
  await lookup(page, "shop");
  await page.evaluate(() => {
    LingoFlowFavoriteRepository.create({ type: "word", text: "shop", meaning: "商店" });
    LingoFlowFavoriteRepository.create({ type: "phrase", text: "five more minutes", meaning: "再给五分钟" });
  });
  await nav(page, "精选阅读");
  const reasons = cards(page).filter({ hasText: "Just Five More Minutes" })
    .locator('[data-recommendation-card="reasons"]');
  await expect(reasons).toContainText(/近期查过并收藏.*“shop”/i);
  await expect(reasons).toContainText(/收藏表达或其词形 “five more minutes”/i);
  expect((await reasons.textContent()).match(/“shop”/gi)).toHaveLength(1);
});
