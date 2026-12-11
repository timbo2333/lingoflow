const { test, expect } = require("./progress-strict-test");

const part = (page, name) => page.locator(`[data-practice="${name}"]`);
const section = (page, name) => page.locator(`[data-memory="${name}"]`);
const attempts = (page, owner = "guest") => page.evaluate(async owner =>
  (await import("/js/learning-memory.mjs")).listAttempts(owner), owner);

async function launch(page) {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
  await page.evaluate(() => {
    LingoFlowDictionaryLookupService.setProviders([{name: "isolated dictionary", lookup: async ({ word }) =>
      ["shop", "shops"].includes(word.toLowerCase()) ? {
        status: "found", headword: "shop", translation: "商店", pos: "n."
      } : { status: "not_found" }
    }]);
  });
}

async function nav(page, name) {
  if (await page.locator("#learningMenuButton").isVisible()) await page.locator("#learningMenuButton").click();
  await page.getByRole("navigation", { name: "主导航" }).getByRole("button", { name, exact: true }).click();
}

async function startSample(page) {
  expect(await page.evaluate(() => openLingoTypePractice({ kind: "sentences", sentences: [{
    id: "memory-sample", english: "The sky is blue.", chinese: "天空是蓝色的。"
  }] }))).toBe(true);
  await part(page, "start").click();
  await expect(part(page, "studyEnglish")).toHaveText("The sky is blue.");
}

test("visitor reading to lookup to recommended practice to relearning survives reload and manual backup", async ({ page }) => {
  await launch(page);
  await nav(page, "我的学习档案");
  await expect(section(page, "recent")).toContainText("查过的单词会出现在这里");
  await nav(page, "精选阅读");
  await page.locator(".featuredArticle").filter({ hasText: "Five More Minutes" })
    .getByRole("button", { name: "开始阅读" }).click();
  await expect(page.locator("#readerLayout")).toBeVisible();

  const token = page.locator("#article .word").filter({ hasText: /^shop$/i }).first();
  await token.click();
  await expect(page.locator("#wordCard")).toHaveAttribute("data-lookup-status", "found");
  await page.locator("#favoriteCurrentButton").click();
  await page.locator("#closeCard").click();
  await token.click();
  await expect(page.locator("#wordCard")).toHaveAttribute("data-lookup-status", "found");
  const exported = await page.evaluate(() => LingoFlowQueryEventBackupExport.exportQueryEvents());
  expect(exported.payload.queryEvents).toHaveLength(2);
  expect(exported.payload.queryEvents[0]).toMatchObject({
    word: "shop", displayWord: "shop", learningOwner: "guest",
    readerContext: { title: "Just Five More Minutes" }
  });
  await page.locator("#closeCard").click();
  await page.goBack();
  await nav(page, "我的学习档案");
  await expect(section(page, "recent")).toContainText("查询 2 次");
  await section(page, "recent").getByText("shop", { exact: true }).click();
  await expect(section(page, "recent")).toContainText(/出自.*Five More Minutes/);
  await expect(section(page, "favorites")).toContainText("shop");

  await nav(page, "学习练习");
  await part(page, "lookupRecommendations").click();
  await expect(part(page, "recommendationReason")).toContainText("shop");
  await part(page, "start").click();
  await expect(part(page, "studyEnglish")).toHaveText("There was nobody else in the shop.");
  await part(page, "beginRecall").click();
  await part(page, "answer").fill("Nobody was in the shop.");
  await part(page, "check").click();
  await part(page, "check").click();
  await part(page, "hint").click();
  await part(page, "answer").fill("There was nobody else in the shop.");
  await expect(part(page, "reviewEnglish")).toHaveText("There was nobody else in the shop.");
  await part(page, "next").click();

  await nav(page, "我的学习档案");
  await expect(section(page, "retry")).toContainText("There was nobody else in the shop.");
  await page.reload();
  await expect(section(page, "recent")).toContainText("查询 2 次");
  await expect(section(page, "practice")).toContainText("最终与原句一致");
  const records = await attempts(page);
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ sentenceId: "lf-b001-five-more-minutes-s004", contentVersion: 2,
    firstCheck: "different", result: "matched", source: "lookup", hintCount: 1 });
  expect(records[0].differences.length).toBeGreaterThan(0);
  await expect(section(page, "retry").getByRole("button", { name: "再练这句" })).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await section(page, "export").click();
  const file = await downloaded;
  await expect(section(page, "notice")).toContainText("已导出");
  const picker = page.waitForEvent("filechooser");
  await section(page, "import").click();
  await (await picker).setFiles(await file.path());
  await expect(section(page, "notice")).toContainText("没有需要新增");
  await section(page, "retry").getByRole("button", { name: "再练这句" }).click();
  await expect(part(page, "source")).toHaveText("困难句再练");
  await part(page, "start").click();
  await expect(part(page, "studyEnglish")).toHaveText(records[0].english);
});

test("mobile shows legacy history with unknown context, and no word-substring suggestions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await launch(page);
  await page.evaluate(() => addToVocab("hop", null, "search"));
  await nav(page, "我的学习档案");
  await expect(section(page, "recent")).toContainText("查询 1 次");
  await section(page, "recent").getByText("hop", { exact: true }).click();
  await expect(section(page, "recent")).toContainText("原文出处未知");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await nav(page, "学习练习");
  await part(page, "lookupRecommendations").click();
  await expect(part(page, "notice")).toContainText("没有与近期查词匹配");
  await expect(part(page, "source")).toHaveText("内置例句");
});

test("revealed, skipped, and ended without an answer are distinct local records", async ({ page }) => {
  await launch(page);
  await startSample(page);
  await part(page, "skipStudy").click();
  await part(page, "again").click();
  await part(page, "start").click();
  await part(page, "beginRecall").click();
  await part(page, "reveal").click();
  await part(page, "next").click();
  await expect(part(page, "revealedCount")).toHaveText("1");
  await part(page, "again").click();
  await part(page, "start").click();
  await part(page, "beginRecall").click();
  await part(page, "end").click();
  expect((await attempts(page)).map(row => [row.result, row.answered, row.firstCheck]))
    .toEqual([["ended", false, null], ["revealed", false, null], ["skipped", false, null]]);
});

test("authenticated account namespaces stay separate and stale practice backups cannot cross accounts", async ({ page }) => {
  await launch(page);
  async function authenticate(id) {
    await page.evaluate(id => {
      const real = window.LingoFlowSupabaseAuth;
      const state = id ? { status: "authenticated", user: { id } } : { status: "signed-out" };
      window.LingoFlowSupabaseAuth = {
        ...real, getState: () => state, initialize: async () => state,
        getSessionContext: async () => ({ status: "unavailable", reason: "isolated-test" })
      };
      window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: state }));
    }, id);
  }
  await startSample(page);
  await part(page, "skipStudy").click();
  await authenticate("first-learner");
  await startSample(page);
  await part(page, "beginRecall").click();
  await part(page, "answer").fill("The sky is blue.");
  await part(page, "next").click();
  expect(await attempts(page, "account:first-learner")).toHaveLength(1);
  await authenticate("second-learner");
  await nav(page, "我的学习档案");
  await expect(section(page, "practice")).toContainText("开始一次原句练习后");
  await expect(section(page, "practice")).not.toContainText("The sky is blue.");
  expect(await page.evaluate(async () => {
    const { exportAttempts, importAttempts } = await import("/js/learning-memory.mjs");
    const backup = await exportAttempts("account:first-learner");
    try { await importAttempts("account:second-learner", backup); return false; } catch { return true; }
  })).toBe(true);
  expect(await attempts(page, "account:second-learner")).toHaveLength(0);
  expect(await attempts(page, "guest")).toHaveLength(1);
});
