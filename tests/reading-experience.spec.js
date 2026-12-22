const { test, expect } = require("./progress-strict-test");
const { contentBundle } = require("./public-content-fixture");

async function selectView(page, name) {
  const main = page.locator(".edDock").getByRole("button", { name, exact: true });
  if (await main.isVisible()) return main.click();
  await page.locator("#learningMenuButton").click();
  await page.locator("#learningSidebar").getByRole("button", { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
});

test("the starter title, action and geometry are stable while the public catalog loads", async ({ page }) => {
  const remote = contentBundle();
  remote.article.minutes = 1;
  let release;
  let responded;
  const waitForRelease = new Promise(resolve => { release = resolve; });
  const responseArrived = new Promise(resolve => { responded = resolve; });
  await page.route("**/js/supabase-config.js*", route => route.fulfill({ contentType: "application/javascript",
    body: 'window.LingoFlowSupabaseConfig = { projectUrl:location.origin, publishableKey:"sb_publishable_mock", publicContentEnabled:true };' }));
  await page.route("**/rest/v1/lingoflow_public_content?**", async route => {
    await waitForRelease;
    await route.fulfill({ json: [{ revision: 2, payload: { schemaVersion: 1, articles: [remote] } }] });
    responded();
  });
  await page.goto("/");
  const starter = page.locator("#learningStartCard");
  const picks = page.locator("#homeFeaturedList");
  await expect(page.locator(".edLead .edName")).toHaveText("Just Five More Minutes");
  await expect(starter.getByRole("button", { name: "开始阅读" })).toBeVisible();
  await expect(picks.locator("li:visible")).toHaveCount(2);
  await expect(picks).not.toContainText("Just Five More Minutes");
  const picksBefore = { text: await picks.textContent(), bounds: await picks.boundingBox() };
  const before = await starter.boundingBox();
  release();
  await responseArrived;
  await page.evaluate(async () => (await import("/js/public-content-store.mjs?v=public-retry-v1")).loadPublicLearningContent());
  await expect(page.locator(".edLead .edName")).toHaveText("Just Five More Minutes");
  const after = await starter.boundingBox();
  expect(after).toEqual(before);
  expect({ text: await picks.textContent(), bounds: await picks.boundingBox() }).toEqual(picksBefore);
  await page.keyboard.press("Control+k");
  await expect(page.locator("#directSearchInput")).toBeFocused();
  await starter.getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerHeading")).toHaveText("Just Five More Minutes");
});

test("mobile article picks are compact and dictionary actions stay reachable above scrolling definitions", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/");
  const firstTitle = page.locator("#homeLearningIntro");
  await expect(firstTitle).toBeVisible();
  expect(await firstTitle.evaluateAll(lines => lines.every(line => {
    const range = document.createRange();
    range.selectNodeContents(line);
    return range.getClientRects().length === 1;
  }))).toBe(true);
  await expect(page.locator("#homeFeaturedList li:visible")).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveClass(/darkMode/);
  await expect(page.locator(".learningLookupCard")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.evaluate(() => {
    LingoFlowDictionaryLookupService.setProviders([{
      name: "isolated-long-definition",
      lookup: async ({ word }) => ({
        status: "found", headword: word, phonetic: "/te.st/", pos: "n.",
        translation: Array.from({ length: 25 }, (_, index) => `第 ${index + 1} 条示例释义`).join("\n")
      })
    }]);
  });
  await page.locator("#startFromFeatured").click();
  await expect(page.locator("#readerHeading")).toHaveText("Just Five More Minutes");
  await page.locator("#article .word").first().click();
  const panel = page.locator("#wordCard");
  const details = panel.locator(".wordCardDetails");
  const favorite = panel.locator("#favoriteCurrentButton");
  await expect(panel).toHaveAttribute("data-lookup-status", "found");
  await expect(favorite).toBeInViewport({ ratio: 1 });
  await expect(panel.locator("#wordCardPronunciation")).toBeInViewport({ ratio: 1 });
  await expect(panel.locator("#closeCard")).toBeInViewport({ ratio: 1 });
  expect((await panel.boundingBox()).height).toBeLessThanOrEqual(680 * .4 + 1);
  const readingY = await page.evaluate(() => window.scrollY);
  await details.hover();
  await page.mouse.wheel(0, 800);
  await expect.poll(() => details.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(readingY);
  await favorite.click();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
  await page.locator("#article .word").nth(1).click();
  await expect(panel).toHaveAttribute("data-lookup-status", "found");
  expect(await details.evaluate(element => element.scrollTop)).toBe(0);
  await panel.locator("#closeCard").click();
  await expect(panel).toBeHidden();
});

test("featured headings are presentation only, and opening an article records no reading progress", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-13T08:00:00Z"));
  await page.goto("/");
  const home = page.locator("#learningHome");
  await home.getByRole("button", { name: "开始阅读", exact: true }).click();
  await expect(page.locator("#readerSubtitle")).toHaveText("再待五分钟");
  await expect(page.locator("#readerArticleMeta")).toHaveText("A2 · 生活故事 · 约 3 分钟");
  const first = await page.evaluate(async () => {
    const row = (await LingoFlowArticleLibrary.listArticles())[0];
    return { unchanged: document.getElementById("article").textContent === row.content, reading: row.reading };
  });
  expect(first.unchanged).toBe(true);
  expect(first.reading).toEqual({ progress: 0, paragraphIndex: 0, updatedAt: null });
  await expect.poll(() => page.evaluate(() => history.state?.lingoflowNavigation?.view)).toBe("reader");
  await page.goBack();
  await expect(home.locator("#homeRecentList")).toContainText("已打开");
  await expect(home.locator("#homeContinueMeta")).toHaveText("已打开");
  await page.getByRole("button", { name: "私人藏书", exact: true }).click();
  const articles = page.locator("#myArticlesModal");
  await articles.getByRole("button", { name: "已打开", exact: true }).click();
  await expect(articles.locator(".myArticleItem")).toHaveCount(1);
  await expect(articles.locator(".myArticleProgress")).toHaveCount(0);
});

test("empty collections lead to actions and the verified test announcement stays hidden", async ({ page }) => {
  const row = { content: "Public notice", importance: "normal", is_active: true,
    published_at: "2025-01-01T00:00:00Z", expires_at: null };
  await page.route("**/js/supabase-config.js*", route => route.fulfill({ contentType: "application/javascript",
    body: 'window.LingoFlowSupabaseConfig = { projectUrl:location.origin, publishableKey:"sb_publishable_mock" };' }));
  await page.route("**/rest/v1/announcements?**", route => route.fulfill({ json: [
    { ...row, id: "fb7bd1a5-1180-4d75-b74f-3ce49746b9c7", title: "重要公告测试" },
    { ...row, id: "valid", title: "欢迎使用新版 LingoFlow" }
  ] }));
  await page.goto("/");
  await page.locator("#announcementsButton").click();
  await expect(page.locator("#announcementsList")).toContainText("欢迎使用新版 LingoFlow");
  await expect(page.locator("#announcementsList")).not.toContainText("重要公告测试");
  await page.getByRole("button", { name: "关闭公告" }).click();
  await selectView(page, "查询记录");
  await page.getByRole("button", { name: "去查一个词" }).click();
  await expect(page.locator("#directSearchInput")).toBeFocused();
  await selectView(page, "我的收藏");
  await page.getByRole("button", { name: "找一篇文章" }).click();
  await expect(page.locator("#learningFeatured")).toBeVisible();
  await selectView(page, "学习档案");
  await page.getByRole("button", { name: "试一次原句练习" }).click();
  await expect(page.locator("#learningPractice")).toBeVisible();
});
