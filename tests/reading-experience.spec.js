const { test, expect } = require("./progress-strict-test");
const { contentBundle } = require("./public-content-fixture");

const selectView = (page, name) => page.getByRole("navigation", { name: "主导航" })
  .getByRole("button", { name, exact: true }).click();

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
  await expect(starter.locator("h3")).toHaveText("Just Five More Minutes");
  await expect(starter.getByRole("button", { name: "开始阅读" })).toBeVisible();
  const before = await starter.boundingBox();
  release();
  await responseArrived;
  await expect.poll(() => page.locator("#homeFeaturedList li").count()).toBeGreaterThan(0);
  await expect(starter.locator("h3")).toHaveText("Just Five More Minutes");
  const after = await starter.boundingBox();
  expect(after).toEqual(before);
  await starter.getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerHeading")).toHaveText("Just Five More Minutes");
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
  await page.getByRole("button", { name: "我的文章", exact: true }).click();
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
  await selectView(page, "我的学习档案");
  await page.getByRole("button", { name: "试一次原句练习" }).click();
  await expect(page.locator("#learningPractice")).toBeVisible();
});
