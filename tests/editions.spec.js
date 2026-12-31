const { test, expect } = require("./progress-strict-test");
const { contentBundle } = require("./public-content-fixture");

const lead = page => page.locator(".edLead .edBook");
const library = page => page.evaluate(() => LingoFlowArticleLibrary.listArticles({ includeDeleted: true }));
const featured = page => page.locator('.edDock [data-learning-view="featured"]').click();
const shellWidth = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.route("**/js/supabase-config.js*", route => route.fulfill({
    contentType:"application/javascript", body:"window.LingoFlowSupabaseConfig = {};"
  }));
});

test("browse, search, switch layout and inspect a book without saving a personal copy", async ({ page }) => {
  const writes = [];
  page.on("request", request => {
    if (!["GET","HEAD","OPTIONS"].includes(request.method())) writes.push(request.method());
  });
  await page.goto("/");
  await expect(lead(page)).toHaveAttribute("data-cover", "lf-b001-five-more-minutes");
  const next = await page.locator(".edRight .edBook").getAttribute("data-cover");
  await page.locator(".edNext").click();
  await expect(lead(page)).toHaveAttribute("data-cover", next);
  await page.keyboard.press("ArrowLeft");
  await expect(lead(page)).toHaveAttribute("data-cover", "lf-b001-five-more-minutes");
  await featured(page);
  const book = page.locator('.edCover [data-cover="lf-b001-ai-boring-work"]');
  const style = await book.getAttribute("style");
  await page.locator("#featuredSearch").fill("boring work");
  await expect(page.locator(".featuredArticle")).toHaveCount(1);
  await page.locator("[data-featured=layout]").click();
  await expect(book).toHaveAttribute("style", style);
  await book.click();
  await expect(page.locator(".edDetail")).toContainText("Boring Work");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(lead(page)).toBeVisible();
  await page.goForward();
  await expect(page.locator("#featuredSearch")).toHaveValue("boring work");
  await expect(book).toHaveAttribute("style", style);
  expect(await library(page)).toEqual([]);
  expect(writes).toEqual([]);
  await book.click();
  await page.locator(".edDetail [data-card=read]").click();
  await expect(page.locator("#readerHeading")).toContainText("Boring Work");
  await page.goBack();
  await page.locator('.edDock [data-learning-view="home"]').click();
  await expect(lead(page)).toHaveAttribute("data-cover", "lf-b001-ai-boring-work");
  await expect(page.locator("#edPlace")).toContainText("已打开");
  await page.locator(".edLead").click();
  await expect(page.locator("#readerHeading")).toContainText("Boring Work");
  expect(await library(page)).toHaveLength(1);
});

test("late catalog arrival cannot retarget a visible neighboring volume", async ({ page }) => {
  const remote = contentBundle({ id:"lf-r2-a1-quiet-morning" });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/js/supabase-config.js*", route => route.fulfill({ contentType:"application/javascript",
    body:'window.LingoFlowSupabaseConfig={projectUrl:location.origin,publishableKey:"sb_publishable_mock",publicContentEnabled:true};' }));
  await page.route("**/rest/v1/lingoflow_public_content?**", async route => {
    await gate;
    return route.fulfill({json:[{revision:1,payload:{schemaVersion:1,articles:[remote]}}]});
  });
  await page.goto("/");
  await expect(lead(page)).toBeVisible();
  await page.locator(".edRight").click();
  const target = await page.locator(".edRight .edBook").getAttribute("data-cover");
  release();
  await page.evaluate(async () => (await import("/js/public-content-store.mjs?v=public-retry-v1")).loadPublicLearningContent());
  await page.locator(".edRight").click();
  await expect(lead(page)).toHaveAttribute("data-cover",target);
  expect(await library(page)).toEqual([]);
  await page.locator(".edLead").click();
  await expect(page.locator("#readerLayout")).toBeVisible();
  expect((await library(page))[0].sourceId).toBe("featured:" + target);
});

test("narrow viewport, failed artwork, reduced motion and appearance preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion:"reduce" });
  await page.setViewportSize({width:320,height:680});
  await page.route("**/assets/editions/sunday.svg", route => route.abort());
  await page.goto("/");
  await expect(lead(page)).toBeVisible();
  await expect(lead(page).locator("img")).toHaveCount(0);
  await expect(lead(page)).toHaveCSS("--cloth", /^#/);
  await expect(lead(page)).toContainText("Just Five More Minutes");
  expect(await shellWidth(page)).toBe(0);
  await expect(page.locator(".edModes svg[viewBox='0 0 24 24']")).toHaveCount(3);
  await page.locator("[data-appearance=dark]").click();
  await page.reload();
  await expect(page.locator("body")).toHaveClass(/darkMode/);
  await page.locator(".edNext").click();
  expect(await page.locator(".edStack").evaluate(node => node.getAnimations({subtree:true}).length)).toBe(0);
  await page.locator("[data-appearance=light]").click();
  await expect(page.locator("body")).not.toHaveClass(/darkMode/);
  await featured(page);
  await expect(page.locator(".featuredArticle").last()).toBeVisible();
  expect(await shellWidth(page)).toBe(0);
  await page.locator("#featuredSearch").focus();
  await expect(page.locator(".edDock")).toBeHidden();
  await page.locator("#featuredSearch").blur();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const last = await page.locator(".featuredArticle").last().boundingBox();
  expect(last.y + last.height).toBeLessThan((await page.locator(".edDock").boundingBox()).y);
});

test("the original personal editor, import, account and settings are reachable on mobile", async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto("/");
  await page.locator("#edCustom").click();
  await expect(page.locator('[data-p="terms"]')).toBeVisible();
  await page.goBack();
  for (const [button, target] of [["accountButton","authModal"],["homeSettingsButton","settingsModal"],["learningImportNav","learningImport"]]) {
    await page.locator("#learningMenuButton").click();
    const control = page.locator("#" + button);
    expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await control.click();
    await expect(page.locator("#" + target)).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.locator("#inputText").fill("Keep this article draft.");
  await page.locator("#inputText").blur();
  await featured(page);
  await page.goBack();
  await expect(page.locator("#inputText")).toHaveValue("Keep this article draft.");
});
