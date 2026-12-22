const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");
const { articles } = require("../data/featured/catalog.json");
const path = require("node:path");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await expect(page.locator(".edLead .edBook")).toBeVisible();
});

async function ready(page) {
  await page.waitForFunction(() => document.body.classList.contains("readerActive") &&
    readingProgressSession?.resumeBaseline && !suppressReadingProgressSave && !readingProgressSession.resumeLayoutPending);
}

async function reading(page, id) {
  return page.evaluate(async id => {
    const row = id.startsWith("personal:")
      ? await (await import("/js/personal-store.mjs")).getPrivate("guest", id)
      : await LingoFlowArticleLibrary.getArticle(id);
    return row.reading ?? null;
  }, id);
}

async function openBook(page, source) {
  if (source === "featured") {
    await page.locator(".edDock [data-learning-view=featured]").click();
    await page.locator('.edCover [data-cover="lf-b001-ai-boring-work"]').click();
    await page.locator(".edDetail [data-card=read]").click();
  } else if (source === "paste") {
    await openArticleImport(page);
    await page.locator("#inputText").fill(articles[1].titleEn + "\n\n" + articles[1].content);
    await page.locator("#startReadingButton").click();
  } else {
    await page.evaluate(() => openLearningView("memory"));
    await page.locator("[data-p=editor] summary").first().click();
    await page.locator("[data-p=file]").setInputFiles(path.join(process.env.PERSONAL_SAMPLES,
      "sample-03-b2c1-friction-by-design.json"));
    await page.locator("[data-p=save]").click();
    await page.locator("[data-p=library] article").getByText("阅读", {exact:true}).click();
  }
  await ready(page);
  await page.waitForFunction(() => history.state?.lingoflowNavigation?.view === "reader");
  return page.evaluate(() => activeArticleId);
}

for (const width of [1440, 390]) {
  test.describe("Editions " + width, () => {
    test.use({ viewport:{width, height:width === 390 ? 844 : 800}, isMobile:width === 390, hasTouch:width === 390 });

    for (const source of ["featured","paste",...(process.env.PERSONAL_SAMPLES ? ["personal"] : [])]) {
      test(source + " · passive overlays, reread, resize and restore", async ({ page }) => {
        const requests = [];
        page.on("request", r => { if (!["GET","HEAD","OPTIONS"].includes(r.method())) requests.push(r.method()); });
        const id = await openBook(page, source);
        const initial = await reading(page,id);
        expect(initial?.resume).toBeFalsy();
        expect(initial?.progress || 0).toBe(0);
        const geometry = () => page.locator("#article").evaluate(el => {
          const { x,y,width,height } = el.getBoundingClientRect();
          return { x,y,width,height,scrollY };
        });
        const original = await geometry();
        expect(await page.locator("#article").evaluate(el => getComputedStyle(el).transform)).toBe("none");
        await page.locator("#article .word").first().click();
        await expect(page.locator("#wordCard")).toBeVisible();
        expect(await geometry()).toEqual(original);
        await page.locator("#closeCard").click();
        await page.locator(".readerPrimaryActions > button").click();
        await page.locator("#readerFontSizeQuick").selectOption("23");
        await page.locator("#readerLineHeightQuick").selectOption("2");
        await page.locator("#appearanceModeQuick").selectOption("dark");
        await expect(page.locator("body")).toHaveClass(/darkMode/);
        await page.locator("#appearanceModeQuick").selectOption("light");
        await page.keyboard.press("Escape");
        await page.locator("#readerMoreMenu summary").click();
        await page.locator("#readerMoreMenu").getByRole("button",{name:"设置",exact:true}).click();
        await expect(page.locator("#settingsModal")).toBeVisible();
        await page.keyboard.press("Escape");
        await page.setViewportSize({ width:width === 390 ? 360 : 1024, height:720 });
        await ready(page);
        await page.waitForTimeout(850);
        expect(await reading(page,id)).toEqual(initial);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.mouse.move(width === 390 ? 170 : 510,440);
        const distance = await page.evaluate(() => {
          const words = document.querySelectorAll("#article .word");
          return words[Math.floor(words.length * .6)].getBoundingClientRect().top - getReadingAnchorOffset();
        });
        await page.mouse.wheel(0, distance);
        await expect.poll(async () => (await reading(page,id))?.resume?.progress || 0).toBeGreaterThan(0);
        const down = await reading(page,id);
        await page.mouse.wheel(0,-Math.round(distance * .27));
        await expect.poll(async () => (await reading(page,id)).resume.progress).toBeLessThan(down.resume.progress);
        const back = await reading(page,id);
        expect(back.progress).toEqual(down.progress);
        expect(back.resume.paragraphIndex).toBeGreaterThan(0);
        await page.goBack();
        await expect(page.locator("#readerLayout")).toBeHidden();
        await page.goForward();
        await ready(page);
        const restored = await page.evaluate(() => calculateArticleReadingSnapshot());
        expect(restored.paragraphIndex).toBe(back.resume.paragraphIndex);
        expect(await reading(page,id)).toEqual(back);
        if (source === "personal") expect(await page.evaluate(() => LingoFlowArticleLibrary.listArticles())).toEqual([]);
        expect(requests).toEqual([]);
      });
    }
  });
}

test("filtered shelf restores after Reader back and browser forward, without motion", async ({page}) => {
  await page.setViewportSize({width:390,height:640});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator(".edDock [data-learning-view=featured]").click();
  await page.locator("#featuredLevel").selectOption("B1");
  await page.locator("#featuredSearch").fill("e");
  const books = page.locator(".featuredArticle");
  await expect(books).toHaveCount(3);
  await books.last().locator(".edBook").scrollIntoViewIfNeeded();
  await books.last().locator(".edBook").click();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await page.locator(".edDetail [data-card=read]").click();
  await ready(page);
  await expect(page.locator("#article")).toHaveCSS("animation-name","none");
  await expect(page.locator(".edTurning")).toHaveCount(0);
  for(const first of [true,false]){
    if(first) await page.locator(".readerBackButton").click();
    else { await page.goForward(); await ready(page); await page.goBack(); }
    await expect(books).toHaveCount(3);
    await expect(page.locator("#featuredLevel")).toHaveValue("B1");
    await expect(page.locator("#featuredSearch")).toHaveValue("e");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  }
});

test("private shelf keeps its search, source, filter and own scroll position", async ({page}) => {
  await page.setViewportSize({width:390,height:690});
  await page.evaluate(async () => {
    for (let i=0; i<9; i++) await LingoFlowArticleLibrary.createArticle({
      title:"River "+i,content:"At the river "+i+".",sourceType:"paste"
    });
  });
  await page.evaluate(() => openMyArticles());
  await page.locator("#edSource").selectOption("import");
  await page.locator("#myArticlesSearchInput").fill("River");
  await page.locator('button[data-filter="not-started"]').click();
  const last = page.locator("#myArticlesList .edBook").nth(4);
  await last.scrollIntoViewIfNeeded();
  const top = () => page.locator(".myArticlesModalCard").evaluate(e=>e.scrollTop);
  const before = await top();
  expect(before).toBeGreaterThan(0);
  await last.click();
  await ready(page);
  await page.locator(".readerBackButton").click();
  await expect(page.locator("#myArticlesList .edBook")).toHaveCount(8);
  await expect(page.locator("#edSource")).toHaveValue("import");
  await expect(page.locator("#myArticlesSearchInput")).toHaveValue("River");
  await expect(page.locator('button[data-filter="not-started"]')).toHaveAttribute("aria-pressed","true");
  await expect.poll(top).toBe(before);
});

test("cover and reading surface only fade, with no waits for animation completion", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.evaluate(() => {
    // Hold the visual transition open to catch any accidental dependency on its end.
    document.addEventListener("animationstart", e => {
      if (["edPaperIn","edInkIn"].includes(e.animationName)) e.target.getAnimations()[0]?.pause();
    });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      const animation = animate.call(this,frames,options);
      if (this.matches(".edTurning")) animation.pause();
      return animation;
    };
  });
  await page.locator(".edLead").click();
  await ready(page);
  await expect(page.locator(".edTurning")).toHaveCount(1);
  const frames = await page.evaluate(() => {
    const result = [];
    for (const selector of [".edTurning","#readerLayout",".readerIntroduction","#article"]) {
      const node = document.querySelector(selector);
      const animation = node.getAnimations()[0];
      const keys = animation?.effect.getKeyframes() ?? [];
      result.push(keys.map(frame => Object.keys(frame).filter(k =>
        !["offset","computedOffset","easing","composite"].includes(k))));
    }
    return result;
  });
  expect(frames).toEqual(Array(4).fill([["opacity"],["opacity"]]));
});
