const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");

const example = {
  id: "test-sentence-01",
  english: "Please leave the door open.",
  chinese: "请让门开着。",
  chunks: ["leave the door open"],
  keywords: ["door"]
};

function practice(page, part) {
  return page.locator(`[data-practice="${part}"]`);
}

async function openProvided(page, sentences = [example]) {
  expect(await page.evaluate(sentences => openLingoTypePractice({ kind: "sentences", sentences }), sentences)).toBe(true);
  await practice(page, "start").click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1");
    window.spoken = [];
    window.speechCancels = 0;
    const voices = [
      { name: "Other English", lang: "en-US", voiceURI: "voice-basic", default: true, localService: true },
      { name: "Practice English", lang: "en-GB", voiceURI: "voice-practice", localService: true }
    ];
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => voices,
      cancel() { window.speechCancels++; },
      speak(utterance) {
        window.spoken.push({ text: utterance.text, rate: utterance.rate, voice: utterance.voice?.voiceURI });
      },
      paused: false
    } });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await page.goto("/");
  await expect(page.locator("#learningHome")).toBeVisible();
});

test("practice reads and hides the original, gives three kinds of feedback, and finishes a round", async ({ page }) => {
  await openProvided(page);
  await expect(practice(page, "progress")).toHaveText("第 1 句 / 共 1 句");
  await expect(practice(page, "studyChunks")).toContainText("leave the door open");
  await practice(page, "beginRecall").click();
  const answer = practice(page, "answer");
  await expect(answer).toBeFocused();
  await expect(practice(page, "studyEnglish")).toBeEmpty();
  await expect(practice(page, "studyChunks")).toBeEmpty();
  await expect(practice(page, "prompt")).toHaveText(example.chinese);

  await answer.pressSequentially("Plase ");
  await expect(practice(page, "feedback").locator('[data-difference="substitution"]')).toHaveText("Plase");
  await answer.fill("Plase leave door open now");
  await practice(page, "check").click();
  const feedback = practice(page, "feedback");
  await expect(feedback.locator('[data-difference="substitution"]')).toHaveText("Plase");
  await expect(feedback.locator('[data-difference="insertion"]')).toHaveText("now");
  await expect(feedback.locator('[data-difference="deletion"]')).toHaveText("…");

  await answer.press("Tab");
  await expect(practice(page, "check")).toBeFocused();
  await practice(page, "hint").click();
  await expect(practice(page, "hintReadout")).toContainText("P");
  await practice(page, "hint").click();
  await expect(practice(page, "hintReadout")).toContainText("Ple");
  await practice(page, "hint").click();
  await expect(answer).toHaveValue("Please leave door open now");
  await answer.fill("PLEASE   leave the door open");
  await expect(practice(page, "reviewEnglish")).toHaveText(example.english);
  await expect(practice(page, "reviewKeywords")).toHaveText("door");
  await expect.poll(() => page.evaluate(() => window.spoken.length)).toBe(1);
  await practice(page, "next").click();
  await expect(practice(page, "completedCount")).toHaveText("1");
  await expect(practice(page, "differenceCount")).toHaveText("3");
  await expect(practice(page, "hintCount")).toHaveText("3");
});

test("home starts the built-in practice and supports each round size", async ({ page }) => {
  await page.locator("#learningHome").getByRole("button", { name: "开始练习" }).click();
  await expect(page.locator("#learningPractice")).toBeVisible();
  for (const size of [3, 5, 10]) {
    await practice(page, "size").selectOption(String(size));
    await practice(page, "start").click();
    await expect(practice(page, "progress")).toHaveText(`第 1 句 / 共 ${size} 句`);
    await practice(page, "skipStudy").click();
    await expect(practice(page, "progress")).toHaveText(`第 2 句 / 共 ${size} 句`);
    await practice(page, "end").click();
    await expect(practice(page, "completedCount")).toHaveText("0");
    await expect(practice(page, "skippedCount")).toHaveText("1");
    await expect(practice(page, "remainingCount")).toHaveText(String(size - 1));
    await expect(practice(page, "again")).toHaveText("返回练习选择");
    await practice(page, "again").click();
  }
  await page.locator('[data-review-mode="word"]').click();
  await expect(page.locator('[data-review-mode="word"]')).toHaveAttribute("aria-pressed", "true");
});

test("articles select only their own immutable content and report missing sets", async ({ page }) => {
  const catalog = {
    schemaVersion: 1,
    sentences: [
      { ...example, id: "article-sample-1", articleId: "editorial-A" },
      { ...example, id: "article-sample-2", articleId: "editorial-A2", english: "Another sentence." }
    ]
  };
  await page.route("**/data/lingotype/sentences.json", route => route.fulfill({ json: catalog }));
  expect(await page.evaluate(() => openLingoTypePractice({ kind: "article", articleId: "editorial-A" }))).toBe(true);
  await practice(page, "size").selectOption("10");
  await practice(page, "start").click();
  await expect(practice(page, "progress")).toHaveText("第 1 句 / 共 1 句");
  await expect(practice(page, "studyEnglish")).toHaveText(example.english);
  await page.evaluate(() => openLingoTypePractice({ kind: "article", articleId: "editorial-absent" }));
  await practice(page, "start").click();
  await expect(practice(page, "notice")).toHaveText("这组内容暂无可用的练习句子。");
});

test("mobile dock, touch controls and composing Enter work in a dark viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveClass(/darkMode/);
  await page.locator(".edDock").getByRole("button", { name: "练习", exact: true }).click();
  await expect(page.locator("#learningSidebar")).not.toHaveClass(/show/);
  await openProvided(page);
  await practice(page, "beginRecall").click();
  const answer = practice(page, "answer");
  await answer.fill("Please leave");
  await answer.dispatchEvent("compositionstart");
  await answer.evaluate(node => {
    const event = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true });
    if (!node.dispatchEvent(event)) throw new Error("IME Enter was intercepted");
  });
  await expect(practice(page, "feedbackStatus")).toBeEmpty();
  await answer.dispatchEvent("compositionend");
  await answer.press("Enter");
  await expect(practice(page, "feedbackStatus")).toContainText("对照标记");
  await expect(answer).toHaveValue("Please leave");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("leaving via history cancels pending speech and Forward starts a fresh session", async ({ page }) => {
  await openProvided(page);
  await page.evaluate(() => {
    document.querySelector('[data-practice="replayStudy"]').click();
    history.back();
  });
  await expect(page.locator("#learningHome")).toBeVisible();
  expect(await page.evaluate(() => window.spoken)).toEqual([]);
  await page.goForward();
  await expect(practice(page, "setup")).toBeVisible();
  await expect(practice(page, "source")).toHaveText("随心练习 · 内置例句");
  await expect(practice(page, "studyEnglish")).toBeEmpty();
});

test("uses shared speech preferences and cancels active playback when accounts change", async ({ page }) => {
  await page.evaluate(() => {
    handleSpeechVoiceChange(getVoiceStableId(voices.find(voice => voice.voiceURI === "voice-practice")));
    handleSpeechRateChange("0.85");
    window.dispatchEvent(new CustomEvent("lingoflow:auth-state", { detail: { status: "authenticated", user: { id: "test-a" } } }));
  });
  await openProvided(page);
  await practice(page, "beginRecall").click();
  await practice(page, "answer").fill("Please");
  await practice(page, "replayRecall").click();
  await expect(practice(page, "answer")).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.spoken)).toEqual([
    { text: example.english, rate: 0.85, voice: "voice-practice" }
  ]);
  const previousCancels = await page.evaluate(() => window.speechCancels);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("lingoflow:auth-state", {
    detail: { status: "authenticated", user: { id: "test-b" } }
  })));
  await expect(practice(page, "notice")).toContainText("账号已变更");
  await expect(practice(page, "answer")).toHaveValue("");
  expect(await page.evaluate(() => window.speechCancels)).toBeGreaterThan(previousCancels);
});

test("discarded content cannot start a round after navigation", async ({ page }) => {
  let markStarted;
  let release;
  const requestStarted = new Promise(resolve => { markStarted = resolve; });
  const responseAllowed = new Promise(resolve => { release = resolve; });
  await page.route("**/data/lingotype/sentences.json", async route => {
    markStarted();
    await responseAllowed;
    await route.fulfill({ json: [example] }).catch(() => {});
  });
  await page.locator('.learningNav [data-learning-view="practice"]').click();
  await practice(page, "start").click();
  await requestStarted;
  await page.locator('.learningNav [data-learning-view="home"]').click();
  release();
  await expect(page.locator("#learningHome")).toBeVisible();
  await page.locator('.learningNav [data-learning-view="practice"]').click();
  await expect(practice(page, "setup")).toBeVisible();
  await expect(practice(page, "studyEnglish")).toBeEmpty();
});

test("an account change during module loading discards a request to open a selected collection", async ({ page }) => {
  let markStarted;
  let release;
  const requestStarted = new Promise(resolve => { markStarted = resolve; });
  const responseAllowed = new Promise(resolve => { release = resolve; });
  await page.route("**/js/lingotype-page.mjs*", async route => {
    markStarted();
    await responseAllowed;
    await route.continue();
  });
  const result = page.evaluate(sentences => openLingoTypePractice({ kind: "sentences", sentences }), [example]);
  await requestStarted;
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("lingoflow:auth-state", {
    detail: { status: "authenticated", user: { id: "test-b" } }
  })));
  release();
  expect(await result).toBe(false);
  await expect(page.locator("#learningHome")).toBeVisible();
});

test("practice preserves local articles, reading data, favorites and an unsaved import draft", async ({ page }) => {
  const baseline = await page.evaluate(async () => {
    const library = window.LingoFlowArticleLibrary;
    const article = await library.createArticle({ title: "Fixture", content: "Fixture\n\nThis is a local fixture.", sourceType: "paste" });
    await library.updateArticleReading(article.id, { progress: 0.33, paragraphIndex: 1, resume: {
      progress: 0.25, paragraphIndex: 1, updatedAt: "2026-12-01T12:00:00Z"
    } });
    await window.LingoFlowFavoriteRepository.create({ type: "word", text: "fixture", meaning: "测试" });
    return { article: await library.getArticle(article.id), favorites: window.LingoFlowFavoriteRepository.list() };
  });
  await openArticleImport(page);
  await page.locator("#inputText").fill("A draft\n\nKeep this text while I practice.");
  await openProvided(page);
  await practice(page, "skipStudy").click();
  await expect(practice(page, "skippedCount")).toHaveText("1");
  await page.goBack();
  await expect(page.locator("#inputText")).toHaveValue("A draft\n\nKeep this text while I practice.");
  const after = await page.evaluate(async id => ({
    article: await window.LingoFlowArticleLibrary.getArticle(id),
    favorites: window.LingoFlowFavoriteRepository.list()
  }), baseline.article.id);
  expect(after).toEqual(baseline);
});

test("Editions exercise index and journal link work on a narrow screen", async({page})=>{
  await page.setViewportSize({width:320,height:680});
  await page.locator(".edDock [data-learning-view=practice]").click();
  for (const name of ["word","phrase","cloze","sentence"]) {
    const button=page.locator('[data-review-mode="'+name+'"]');
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed","true");
    await expect(practice(page,"start")).toBeEnabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.locator("[data-open-history]").click();
  await expect(page.locator("button[data-journal=practice]")).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("[data-memory=practice]")).toBeVisible();
  await page.goBack();
  await expect(practice(page,"setup")).toBeVisible();
});
