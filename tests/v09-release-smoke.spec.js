const { readFile } = require("node:fs/promises");
const { test, expect } = require("@playwright/test");
const { openArticleImport } = require("./learning-space-support");

const title = "An Afternoon of Reading";
const article = [
  title,
  "The unhurried afternoon left us time to read.",
  ...Array.from({ length: 32 }, (_, index) =>
    `Page ${index + 1} gave us another reason to slow down. We read together, stopped to compare ideas, and made a note of the words we wanted to remember.`)
].join("\n\n");

async function openHomeEntry(page, locator) {
  const entry = page.locator(locator);
  if (!await entry.isVisible()) await page.locator("#learningMenuButton").click();
  await entry.click();
}

async function moveReader(page, mobile) {
  if (!mobile) {
    const delta = await page.evaluate(() => getArticleReadingMetrics().scrollRange * 0.46);
    await page.mouse.move(690, 560);
    await page.mouse.wheel(0, delta);
    return;
  }

  const input = await page.context().newCDPSession(page);
  try {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [{ x: 190, y: 660 }]
    });
    for (const y of [590, 520, 450, 380, 310, 240, 170]) {
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove", touchPoints: [{ x: 190, y }]
      });
    }
    await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await input.detach();
  }
}

for (const [profile, mobile] of [["desktop", false], ["mobile", true]]) {
  test.describe(profile, () => {
    test.use({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      colorScheme: "light"
    });

    test("V0.9 first visit → import → lookup → resume → manage → settings", async ({ page, baseURL }) => {
      const origin = new URL(baseURL).origin;
      const errors = [];
      const loaded = new Map();
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        const url = new URL(response.url());
        if (url.origin === origin) loaded.set(url.pathname, response.status());
      });
      await page.route("**/*", route => (
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
      ));

      await page.goto("/");
      await expect(page.locator("#learningStartCard")).toBeVisible();
      await expect(page.locator("#homeContinueReading")).toBeHidden();
      await expect(page.locator("#dictionaryGuideModal")).not.toHaveClass(/show/);
      await expect(page.locator(".versionBadge")).toContainText("V0.9");
      for (const asset of [
        "/css/style.css",
        "/css/learning-space.css",
        "/css/learning-collections.css",
        "/css/learning-reader-settings.css",
        "/js/main.js"
      ]) expect(loaded.get(asset), asset).toBe(200);

      await openArticleImport(page);
      if (mobile) {
        await page.locator("#fileInput").setInputFiles({
          name: title + ".txt", mimeType: "text/plain", buffer: Buffer.from(article)
        });
        await expect(page.locator(".dropZoneTitle")).toContainText(title + ".txt");
      } else {
        await page.locator("#inputText").fill(article);
      }

      await page.locator("#startReadingButton").click();
      await expect(page.locator("#readerArticleTitle")).toHaveText(title);
      await expect.poll(() => page.evaluate(() => getAppNavigationState()?.view)).toBe("reader");
      const id = await page.evaluate(() => getAppNavigationState().articleId);
      await page.evaluate(() => {
        window.LingoFlowDictionaryLookupService.setProviders([{
          name: "release_smoke_dictionary",
          async lookup({ word }) {
            return { status: "found", query: word, headword: word, phonetic: "/ʌnˈhʌr.id/",
              translation: "从容的；不紧不慢的", pos: "adj.", source: "release_smoke_dictionary" };
          }
        }]);
      });
      await page.locator("#article .word").getByText("unhurried", { exact: true }).click();
      await expect(page.locator("#meaning")).toHaveText("从容的；不紧不慢的");
      const speechBefore = await page.evaluate(() => speechRequestId);
      await page.locator("#wordCardPronunciation").click();
      await expect.poll(() => page.evaluate(() => speechRequestId)).toBeGreaterThan(speechBefore);
      await page.locator("#favoriteCurrentButton").click();
      await expect(page.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed", "true");
      await page.locator("#closeCard").click();

      await moveReader(page, mobile);
      const getSavedResume = () => page.evaluate(async articleId => (
        (await window.LingoFlowArticleLibrary.getArticle(articleId)).reading.resume
      ), id);
      await expect.poll(async () => (await getSavedResume())?.progress ?? 0).toBeGreaterThan(0.025);
      const resume = await getSavedResume();

      await page.goBack();
      await expect(page.locator("#learningImport")).toBeVisible();
      await openHomeEntry(page, ".learningNav [data-learning-view=home]");
      await expect(page.locator("#homeContinueButton")).toHaveAttribute("data-article-id", id);
      await page.reload();
      await page.locator("#homeContinueButton").click();
      await expect.poll(() => page.evaluate(() => getAppNavigationState()?.articleId)).toBe(id);
      await expect.poll(() => page.evaluate(() => calculateArticleReadingSnapshot()?.progress ?? 0))
        .toBeGreaterThan(resume.progress - 0.03);
      expect(await getSavedResume()).toEqual(resume);

      await page.goBack();
      await expect(page.locator("#learningHome")).toBeVisible();
      await openHomeEntry(page, "#myArticlesInputButton");
      await page.locator("#myArticlesSearchInput").fill("Afternoon");
      await expect(page.locator("#myArticlesList .myArticleTitle")).toHaveText([title]);
      await expect(page.locator("#myArticlesList .myArticleProgress")).toHaveAttribute("value", /[1-9]/);
      await page.getByRole("button", { name: "关闭我的文章" }).click();

      await openHomeEntry(page, ".learningNav button[onclick='openFavorites()']");
      await page.locator("#favoriteFilterInput").fill("unhurried");
      await expect(page.locator("#favoritesList .favoriteWord")).toHaveText(["unhurried"]);
      await page.getByRole("button", { name: "关闭我的收藏" }).click();
      await openHomeEntry(page, ".learningNav button[onclick='openVocabBook()']");
      await page.locator('[data-history-view="high"]').click();
      await expect(page.locator("#vocabList .vocabWord")).toHaveText(["unhurried"]);
      await expect(page.locator(".historyFavoriteButton")).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "关闭查询记录" }).click();

      await page.locator("#accountButton").click();
      await expect(page.getByRole("tab", { name: "登录", exact: true })).toBeVisible();
      await expect(page.getByRole("tab", { name: "注册", exact: true })).toBeVisible();
      await expect(page.locator("#authForgotPasswordButton")).toBeVisible();
      await page.locator("#authModalClose").click();

      await page.locator("#homeSettingsButton").click();
      await expect(page.locator("#settingsArticleSyncStatus")).toHaveText("登录后同步");
      await expect(page.locator("#progressSyncEnabled")).not.toBeChecked();
      await expect(page.locator("#progressSyncEnabled")).toBeDisabled();
      await page.selectOption("#appearanceMode", "dark");
      await expect(page.locator("body")).toHaveClass(/darkMode/);
      await page.selectOption("#appearanceMode", "light");
      await expect(page.locator("body")).not.toHaveClass(/darkMode/);
      await page.locator("#settingsAdvancedDisclosure > summary").click();
      await expect(page.locator("#dictionaryPrepareButton")).toBeVisible();
      await expect(page.locator("#currentBackupImportButton")).toBeVisible();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#currentBackupExportButton").click()
      ]);
      const backup = JSON.parse(await readFile(await download.path(), "utf8"));
      expect(backup.format).toMatchObject({ name: "LingoFlow Backup", version: 2 });
      expect(JSON.stringify(backup.data)).toContain(title);
      expect(JSON.stringify(backup.data)).toContain("unhurried");
      expect(errors).toEqual([]);
    });
  });
}
