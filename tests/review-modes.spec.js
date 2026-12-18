const { test, expect } = require("./progress-strict-test");
const practice = (page, key) => page.locator(`[data-practice="${key}"]`);
const memory = (page, key) => page.locator(`[data-memory="${key}"]`);

async function expectHintAbove(page, key, field) {
  const hint = await practice(page, key).boundingBox();
  const answer = await practice(page, field).boundingBox();
  expect(hint).not.toBeNull();
  expect(hint.y + hint.height).toBeLessThan(answer.y);
  expect(hint.y).toBeGreaterThanOrEqual(0);
  expect(hint.y + hint.height).toBeLessThanOrEqual(page.viewportSize().height);
}

async function nav(page, name) {
  if (await page.locator("#learningMenuButton").isVisible()) await page.locator("#learningMenuButton").click();
  await page.getByRole("navigation", { name: "主导航" }).getByRole("button", { name, exact: true }).click();
}

async function boot(page, { publicAssets = false } = {}) {
  await page.addInitScript(() => {
    localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1");
    window.reviewSpeech = [];
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => [], cancel() {}, speak: utterance => window.reviewSpeech.push(utterance.text), paused: false
    } });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  if (!publicAssets) {
    await page.route("**/rest/v1/lingoflow_public_content?**", route => route.abort());
    await page.route("**/data/featured/batch-001/learning-assets.json", route => route.abort());
  }
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
}

async function localRecords(page) {
  await page.evaluate(async () => {
    addToVocab("shops", { baseWord: "shop", meaning: "商店", pos: "n." }, "article", {
      learningOwner: "guest", readerContext: { articleId: "personal", title: "A Saturday walk", sentence: "The little shops open at nine." }
    });
    await LingoFlowFavoriteRepository.create({ type: "phrase", text: "open at nine", meaning: "九点开门",
      context: "The little shops open at nine." });
  });
}

async function select(page, type) {
  await page.locator(`[data-review-mode="${type}"]`).click();
  await practice(page, "start").click();
}

const attempts = page => page.evaluate(async () => (await import("/js/learning-memory.mjs?v=review-v1")).listAttempts("guest"));

test("first and returning homes use personal evidence and keep a single featured reading action", async ({ page }) => {
  await boot(page);
  const home = page.locator("#learningHome");
  await expect(page).toHaveTitle("LingoFlow — 你的个性化英语学习助手");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /按照自己的节奏提升英语/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://readlingoflow.com/');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://readlingoflow.com/');
  await expect(page.locator('#progressTrialSection')).toHaveAttribute('data-nosnippet', '');
  await expect(page.locator('#progressTrialSection')).toBeHidden();
  await expect(page.locator('footer a')).toHaveAttribute('href', 'mailto:timbo219917@gmail.com');
  await expect(home).toHaveAttribute('data-learning-state', 'first');
  await expect(home.getByRole('button', { name: '开始阅读', exact: true })).toHaveCount(1);
  await expect(page.locator('#homeStarterEnglish')).not.toBeEmpty();
  await expect(page.locator('#homeReviewCard')).toBeHidden();
  await expect(page.locator('#homeRecentReading')).toBeHidden();
  await expect(page.locator('#homeRecentFavorites')).toBeHidden();
  expect(await page.evaluate(async () => (await LingoFlowArticleLibrary.listArticles()).length)).toBe(0);
  await localRecords(page);
  await expect(home).toHaveAttribute('data-learning-state', 'returning');
  await home.getByRole('button', { name: '回忆查过的单词' }).click();
  await expect(practice(page, 'setupTitle')).toHaveText('单词主动回忆');
});

test("word recall supports checking and progressive context and letter hints, and persists with backup", async ({ page }) => {
  await boot(page);
  await localRecords(page);
  await nav(page, "学习练习");
  await select(page, "word");
  await expect(practice(page, "prompt")).toHaveText("商店");
  await expect(practice(page, "recallContext")).toBeHidden();
  const answer = practice(page, "shortAnswer");
  await expect(answer).toHaveAttribute("type", "text");
  await expect(practice(page, "answer")).toBeHidden();
  expect((await answer.boundingBox()).height).toBeLessThan(64);
  await answer.fill("store");
  await practice(page, "check").click();
  await expect(practice(page, "feedbackStatus")).toContainText("与目标表达不同");
  await page.evaluate(() => { window.SpeechSynthesisUtterance = undefined; });
  await practice(page, "replayRecall").click();
  await expect(practice(page, "audioNotice")).toContainText("暂时无法播放，可以继续练习");
  await practice(page, "hint").click();
  await expect(practice(page, "hintReadout")).toHaveText("s···");
  await expectHintAbove(page, "hintReadout", "shortAnswer");
  await practice(page, "hint").click();
  await expect(practice(page, "hintReadout")).toHaveText("sh··");
  await practice(page, "contextHint").click();
  await expect(practice(page, "extraContext")).toHaveText("The little ____ open at nine.");
  await expectHintAbove(page, "extraContext", "shortAnswer");
  await expect(answer).toHaveValue("store");
  await expect(answer).toBeFocused();
  await answer.fill("shop");
  await expect(practice(page, "recall")).toBeVisible();
  await answer.press("Enter");
  await expect(practice(page, "reviewEnglish")).toHaveText("shop");
  await practice(page, "next").click();
  expect(await attempts(page)).toMatchObject([{ activity: "word", materialSource: "query", firstCheck: "different", result: "matched", hintCount: 2, usedContext: true, heardOriginal: false }]);
  await nav(page, "我的学习档案");
  await page.reload();
  await expect(memory(page, "practiceCount")).toHaveText("1");
  await memory(page, "history").locator(":scope > summary").click();
  await expect(memory(page, "practice")).toContainText("使用提示后回忆成功");
  expect(await page.evaluate(async () => {
    const { exportAttempts, importAttempts } = await import("/js/learning-memory.mjs?v=review-v1");
    return importAttempts("guest", await exportAttempts("guest"));
  })).toBe(0);
});

test("touch cloze preserves the original inflection and audio only follows a deliberate request", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await boot(page);
  await page.evaluate(() => addToVocab("shops", { baseWord: "shop", meaning: "商店" }, "article", {
    learningOwner: "guest", readerContext: { articleId: "private", title: "A Saturday walk", sentence: "The little shops open at nine." }
  }));
  await nav(page, "学习练习");
  await select(page, "cloze");
  await expect(practice(page, "recallContext")).toHaveText("The little ____ open at nine.");
  await expect(practice(page, "recallSource")).toContainText("A Saturday walk");
  expect(await page.evaluate(() => window.reviewSpeech)).toEqual([]);
  const answer = practice(page, "shortAnswer");
  await answer.fill("shop");
  await practice(page, "check").click();
  await expect(practice(page, "feedbackStatus")).toContainText("不同");
  await practice(page, "hint").click();
  await expectHintAbove(page, "hintReadout", "shortAnswer");
  await expect(answer).toHaveValue("shop");
  await practice(page, "replayRecall").click();
  await expect.poll(() => page.evaluate(() => window.reviewSpeech)).toEqual(["shops"]);
  await answer.fill("shops");
  await practice(page, "check").click();
  await expect(practice(page, "reviewEnglish")).toHaveText("shops");
  expect(await attempts(page)).toMatchObject([{ activity: "cloze", heardOriginal: true, usedContext: false, result: "matched" }]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("phrase review works with both an explicit favorite and approved public assets", async ({ page }) => {
  // Isolate both stages from independently published additions to the public catalog.
  await page.route("**/rest/v1/lingoflow_public_content?**", route => route.abort());
  await boot(page);
  await localRecords(page);
  await nav(page, "学习练习");
  await select(page, "phrase");
  await expect(practice(page, "prompt")).toHaveText("九点开门");
  await practice(page, "hint").click();
  await expect(practice(page, "hintReadout").locator("span")).toHaveText(["o···", "a·", "n···"]);
  await expect(practice(page, "answer")).toHaveAttribute("rows", "2");
  await practice(page, "reveal").click();
  await expect(practice(page, "reviewEnglish")).toHaveText("open at nine");
  await practice(page, "next").click();
  expect(await attempts(page)).toMatchObject([{ activity: "phrase", materialSource: "favorite", result: "revealed" }]);
  await nav(page, "首页");
  await page.unroute("**/data/featured/batch-001/learning-assets.json");
  await nav(page, "学习练习");
  await select(page, "phrase");
  await expect(practice(page, "progress")).toHaveText("第 1 题 / 共 5 题");
  await practice(page, "skipRecall").click();
  await practice(page, "end").click();
  const outcomes = (await attempts(page)).map(row => row.result);
  expect(outcomes).toEqual(expect.arrayContaining(["skipped", "ended", "revealed"]));
});

test("mobile phrase cloze keeps a compact textarea and only checks Enter after IME composition", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await boot(page);
  await page.evaluate(() => LingoFlowFavoriteRepository.create({ type: "phrase", text: "open at nine", meaning: "九点开门",
    context: "The little shops open at nine every day." }));
  await nav(page, "学习练习");
  await select(page, "cloze");
  await expect(practice(page, "recallContext")).toHaveText("The little shops ____ every day.");
  const answer = practice(page, "answer");
  await expect(answer).toHaveAttribute("rows", "2");
  expect((await answer.boundingBox()).height).toBeLessThan(100);
  await answer.fill("open at nine");
  await answer.dispatchEvent("compositionstart");
  await answer.press("Enter");
  await expect(practice(page, "review")).toBeHidden();
  await answer.dispatchEvent("compositionend");
  await answer.press("Enter");
  await expect(practice(page, "reviewEnglish")).toHaveText("open at nine");
  expect(await attempts(page)).toMatchObject([{ activity: "cloze", hintCount: 0, heardOriginal: false,
    usedContext: false, firstCheck: "matched", result: "matched" }]);
});

test("empty personal word practice gives a useful fallback", async ({ page }) => {
  await boot(page, { publicAssets: true });
  await nav(page, "学习练习");
  await select(page, "word");
  await expect(practice(page, "notice")).toContainText("没有适合这项练习的材料");
  await expect(practice(page, "recall")).toBeHidden();
  await select(page, "sentence");
  await expect(practice(page, "studyEnglish")).toBeVisible();
});
