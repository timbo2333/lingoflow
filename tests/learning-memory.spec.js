const { test, expect } = require("./progress-strict-test");

const part = (page, name) => page.locator(`[data-practice="${name}"]`);
const section = (page, name) => page.locator(`[data-memory="${name}"]`);
const attempts = (page, owner = "guest") => page.evaluate(async owner =>
  (await import("/js/learning-memory.mjs")).listAttempts(owner), owner);
const definition = "n. 商店\\nv. 购物";

async function launch(page) {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
  await page.evaluate(definition => {
    LingoFlowDictionaryLookupService.setProviders([{name: "isolated dictionary", lookup: async ({ word }) =>
      ["shop", "shops"].includes(word.toLowerCase()) ? {
        status: "found", headword: "shop", translation: definition, pos: "n."
      } : { status: "not_found" }
    }]);
  }, definition);
}

async function nav(page, name) {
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
  // This fixture asserts the single bundled shop sentence, independent of remote additions.
  await page.route("**/rest/v1/lingoflow_public_content**", route => route.abort());
  await launch(page);
  await nav(page, "学习档案");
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
    readerContext: { title: "Just Five More Minutes" }, meaning: definition
  });
  await page.locator("#closeCard").click();
  await page.goBack();
  await nav(page, "学习档案");
  await expect(section(page, "recent")).toContainText("查询 2 次");
  await section(page, "recent").getByText("shop", { exact: true }).click();
  await expect(section(page, "recent")).toContainText(/出自.*Five More Minutes/);
  await expect(section(page, "recent").locator("details p")).toHaveText([
    "n. 商店", "v. 购物", "出自《Just Five More Minutes》", /shop/i
  ]);
  await section(page, "favorites").getByText("shop", { exact: true }).click();
  await expect(section(page, "favorites").getByText("v. 购物", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => LingoFlowFavoriteRepository.list()[0].meaning)).toBe(definition);
  await expect(section(page, "queryCount")).toHaveText("2");
  await expect(section(page, "favoriteCount")).toHaveText("1");
  await expect(section(page, "practiceCount")).toHaveText("0");

  await section(page, "frequent").getByRole("button", { name: "练习 shop 的相关原句" }).click();
  await expect(part(page, "recommendationReason")).toHaveText("匹配近期查过的 shop · 可用 1 句");
  await expect(part(page, "lookupRecommendations")).toHaveAttribute("aria-pressed", "true");
  await expect(part(page, "defaultPractice")).toBeVisible();
  await part(page, "start").click();
  await expect(part(page, "progress")).toHaveText("第 1 句 / 共 1 句");
  await expect(part(page, "studyEnglish")).toHaveText("There was nobody else in the shop.");
  await part(page, "beginRecall").click();
  await part(page, "answer").fill("Nobody was in the shop.");
  await part(page, "check").click();
  await part(page, "check").click();
  await part(page, "hint").click();
  await part(page, "answer").fill("There was nobody else in the shop.");
  await expect(part(page, "reviewEnglish")).toHaveText("There was nobody else in the shop.");
  await part(page, "next").click();

  await nav(page, "学习档案");
  await expect(section(page, "retry")).toContainText("There was nobody else in the shop.");
  await expect(section(page, "retry")).toContainText("首次作答与原句有差异、用过字母提示");
  await page.reload();
  await expect(section(page, "recent")).toContainText("查询 2 次");
  await expect(section(page, "practiceCount")).toHaveText("1");
  await expect(section(page, "practice")).toBeHidden();
  await section(page, "history").locator(":scope > summary").click();
  await expect(section(page, "practice").getByText(/使用提示后回忆成功/)).toBeVisible();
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
  await expect(part(page, "source")).toHaveText("温习困难句子");
  await expect(part(page, "recommendationReason")).toContainText("可用 1 句");
  await part(page, "start").click();
  await expect(part(page, "studyEnglish")).toHaveText(records[0].english);
});

test("mobile shows legacy history with unknown context, and no word-substring suggestions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await launch(page);
  await page.evaluate(() => addToVocab("hop", null, "search"));
  await nav(page, "学习档案");
  await expect(section(page, "recent")).toContainText("查询 1 次");
  await section(page, "recent").getByText("hop", { exact: true }).click();
  await expect(section(page, "recent")).toContainText("原文出处未知");
  const titles = page.locator("#learningArchive .memoryGrid h3");
  await expect(titles).toHaveText(["建议再练", "近期高频查询", "最近查询", "收藏表达", "练习历史", "本机练习备份"]);
  await section(page, "frequent").getByRole("button", { name: "练习 hop 的相关原句" }).click();
  await expect(section(page, "frequent").getByRole("status")).toHaveText("当前题库没有与 hop 匹配的原句（0 句）。");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await nav(page, "练习");
  await part(page, "lookupRecommendations").click();
  await expect(part(page, "notice")).toContainText("没有与近期查词匹配");
  await expect(part(page, "source")).toHaveText("随心练习 · 内置例句");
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
  await nav(page, "学习档案");
  await section(page, "history").locator(":scope > summary").click();
  for (const label of ["主动结束", "查看了原句", "已跳过"]) {
    await expect(section(page, "practice").getByText(new RegExp(`${label} ·`))).toBeVisible();
  }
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
  await nav(page, "学习档案");
  await section(page, "history").locator(":scope > summary").click();
  await expect(section(page, "practice").getByText(/独立回忆成功/)).toBeVisible();
  await authenticate("second-learner");
  await nav(page, "学习档案");
  await expect(section(page, "practice")).toContainText("完成一次练习后");
  await expect(section(page, "practice")).not.toContainText("The sky is blue.");
  expect(await page.evaluate(async () => {
    const { exportAttempts, importAttempts } = await import("/js/learning-memory.mjs");
    const backup = await exportAttempts("account:first-learner");
    try { await importAttempts("account:second-learner", backup); return false; } catch { return true; }
  })).toBe(true);
  expect(await attempts(page, "account:second-learner")).toHaveLength(0);
  expect(await attempts(page, "guest")).toHaveLength(1);
});

test("journal tabs reuse collection controls, preserve notes, export CSV and release on Back",async({page})=>{
  await launch(page);
  await page.evaluate(()=>{
    LingoFlowFavoriteRepository.create({type:"word",text:"harbor",meaning:"港口",note:"test",tags:["sea"],context:"A safe harbor."});
    addToVocab("harbor",null,"search");
  });
  await nav(page,"学习档案");
  const tab = key => page.locator("button[data-journal="+key+"]").click();
  await tab("favorites");
  const host=page.locator("#edCollection");
  await expect(host).toContainText("A safe harbor.");
  await expect(host).toContainText("#sea");
  await host.locator(".favoriteMore summary").click();
  await host.locator(".editFavoriteButton").click();
  await host.locator(".noteEditor").fill("a note");
  await host.locator(".favoriteEditPanel").getByText("保存修改",{exact:true}).first().click();
  await expect.poll(()=>page.evaluate(()=>LingoFlowFavoriteRepository.list()[0].note)).toBe("a note");
  await page.setViewportSize({width:390,height:844});
  await tab("vocab");
  await host.locator("[data-history-view=high]").click();
  await expect(host).toContainText("harbor");
  await host.locator(".collectionManage summary").click();
  const file=page.waitForEvent("download");
  await host.getByText("导出 CSV").click();
  expect((await file).suggestedFilename()).toMatch(/\.csv$/);
  await tab("practice");
  await expect(section(page,"practice")).toBeVisible();
  await tab("favorites");
  await expect(host).toContainText("a note");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goBack();
  await expect(page.locator("#favoritesModal #favoritesList")).toHaveCount(1);
  await page.evaluate(()=>openFavorites());
  await expect(page.locator("#favoritesModal")).toContainText("a note");
  await expect(page.locator("#favoritesList")).toHaveCount(1);
});
