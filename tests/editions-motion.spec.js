const { test, expect } = require("./progress-strict-test");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await expect(page.locator(".edLead .edBook")).toBeVisible();
});

test("reversing a turn reuses the actual jacket and leaves the active slot clickable", async ({ page }) => {
  const state = await page.evaluate(() => {
    const lead = () => document.querySelector(".edLead .edBook");
    const right = document.querySelector(".edRight .edBook");
    for (const step of ["Next", "Prev", "Next", "Next", "Prev"]) {
      document.querySelector(".ed" + step).click();
    }
    const button = document.querySelector(".edLead");
    const {x,y,width,height} = button.getBoundingClientRect();
    const hit = document.elementFromPoint(x+width/2, y+height/2);
    const result = {
      reused: lead() === right,
      active: hit.closest("button") === button,
      jackets: document.querySelectorAll(".edVolume .edBook").length,
      flights: [...document.querySelectorAll(".edVolume .edBook")].map(node => node.getAnimations().length),
      title: button.dataset.title
    };
    hit.click();
    return result;
  });
  expect(state.reused).toBe(true);
  expect(state.active).toBe(true);
  expect(state.jackets).toBe(3);
  expect(state.flights.every(count => count <= 1)).toBe(true);
  await expect(page.locator("#readerHeading")).toContainText(state.title);
  await expect(page.locator(".edTurning")).toHaveCount(0);
  await expect(page.locator("#article")).toHaveCSS("transform", "none");
});

test("changing excerpts keep the arrows and CTA steady above the dock even on short screens", async ({ page }) => {
  for (const [width, height] of [[1280,720],[390,844],[320,568]]) {
    await page.setViewportSize({width,height});
    const positions = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const measure = () => [rect(".edNext").top, rect(".edActions").bottom, rect(".edDock").top];
      const first = measure();
      document.querySelector(".edNext").click();
      const second = measure();
      document.querySelector(".edPrev").click();
      return {first, second};
    });
    expect(positions.second).toEqual(positions.first);
    expect(positions.first[1]).toBeLessThan(positions.first[2]);
  }
});

test("rapid navigation, filters, modal replacement and immediate typing keep the last target", async ({ page }) => {
  for (const target of ["featured", "practice", "memory", "featured"]) {
    await page.locator('.edDock [data-learning-view=' + target + ']').click();
  }
  await expect(page.locator(".learningMain > section:visible")).toHaveCount(1);
  await expect(page.locator(".edDock [aria-current]")).toHaveAttribute("data-learning-view", "featured");
  const search = page.locator("#featuredSearch");
  await search.fill("boring work");
  await expect(page.locator(".featuredArticle")).toHaveCount(1);
  await expect(search).toBeFocused();
  await page.evaluate(() => {
    document.querySelector("#accountButton").click();
    document.querySelector("#authModalClose").click();
    document.querySelector("#homeSettingsButton").click();
  });
  await expect(page.locator("#readerFontSize")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".modalOverlay.show")).toHaveCount(0);
  await search.fill("work");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("work");
  await page.goBack();
  await expect(page.locator("#learningArchive")).toBeVisible();
  await page.goForward();
  await expect(search).toHaveValue("work");
});

test.describe("narrow touch screen", () => {
  test.use({viewport:{width:320,height:720},isMobile:true,hasTouch:true});

  test("three rapid lookups keep one surface, no passive position, open-close-open is interruptible", async ({page}) => {
    await page.locator(".edLead").tap();
    await page.waitForFunction(() => readingProgressSession?.resumeBaseline && !suppressReadingProgressSave);
    const card = page.locator("#wordCard");
    const before = await page.locator("#article").boundingBox();
    const last = await page.evaluate(async () => {
      const card = document.querySelector("#wordCard");
      window.panelEntries = 0;
      card.addEventListener("animationstart", e => {
        if (e.target === card && e.animationName === "edDefinitionIn") window.panelEntries++;
      });
      card.addEventListener("transitionrun", e => {
        if (e.target === card && e.propertyName === "opacity") window.panelEntries++;
      });
      const words = [...document.querySelectorAll("#article .word")].slice(0,3);
      for (const word of words) {
        word.click();
        await new Promise(requestAnimationFrame);
      }
      return words[2].textContent.toLowerCase();
    });
    await expect(card).toHaveAttribute("aria-busy","false");
    await expect(card).toHaveClass(/show/);
    await expect(page.locator("#currentWord")).toHaveText(last, {ignoreCase:true});
    expect(await page.locator("#article").boundingBox()).toEqual(before);
    expect(await page.evaluate(() => window.panelEntries)).toBeLessThanOrEqual(1);
    await page.evaluate(() => {
      document.querySelector("#closeCard").click();
      document.querySelector("#article .word").click();
    });
    await expect(card).toHaveClass(/show/);
    await page.locator("#closeCard").tap();
    await expect(card).toBeHidden();
    expect(await page.evaluate(async () =>
      !!(await LingoFlowArticleLibrary.getArticle(activeArticleId)).reading?.resume)).toBe(false);
  });

  test("reduced motion, theme, drawer focus and keyboard-sized viewport preserve input", async ({page}) => {
    await page.emulateMedia({reducedMotion:"reduce"});
    const cover = await page.locator(".edLead .edBook").elementHandle();
    await page.locator("[data-appearance=dark]").tap();
    await expect(page.locator("body")).toHaveCSS("background-color","rgb(13, 28, 39)");
    expect(await cover.evaluate(el => el === document.querySelector(".edLead .edBook"))).toBe(true);
    await page.locator("#learningMenuButton").tap();
    await expect(page.locator(".learningDrawerClose")).toBeFocused();
    expect(await page.locator("#learningSidebar").evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(page.locator("#learningMenuButton")).toBeFocused();
    await page.locator("#edCustom").tap();
    const terms = page.locator("[data-p=terms]");
    await terms.fill("quiet, coffee");
    await page.setViewportSize({width:320,height:380});
    await expect(terms).toBeFocused();
    await expect(page.locator(".edDock")).toBeHidden();
    await page.locator("[data-p=generate]").tap();
    await expect(page.locator("[data-p=prompt]")).toBeVisible();
    await page.setViewportSize({width:320,height:720});
    await expect(terms).toHaveValue("quiet, coffee");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.locator(".edDock [data-learning-view=home]").tap();
    await page.locator(".edLead").tap();
    await expect(page.locator("#readerHeading")).toBeVisible();
    await expect(page.locator(".edTurning")).toHaveCount(0);
  });
});
