const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");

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

test("dock retargets a single moving highlight without moving or duplicating buttons", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  const dock = page.locator(".edDock");
  const ink = dock.locator(".edDockInk");
  await expect(ink).toBeVisible();
  const bounds = () => dock.locator("button").evaluateAll(nodes =>
    nodes.map(node => [node.offsetLeft, node.offsetWidth]));
  const initial = await bounds();
  // Pause mid-flight so this also exercises a real interruption on fast machines.
  const halfway = await dock.evaluate(async nav => {
    const layer = nav.querySelector(".edDockInk");
    const start = getComputedStyle(layer).clipPath;
    nav.querySelector('[data-learning-view=memory]').click();
    await new Promise(requestAnimationFrame);
    const glide = layer.getAnimations().find(a => a.transitionProperty === "clip-path");
    glide.pause();
    glide.currentTime = glide.effect.getTiming().duration / 2;
    return getComputedStyle(layer).clipPath !== start;
  });
  expect(halfway).toBe(true);
  await dock.locator('[data-learning-view=featured]').click();
  await expect(page.locator("#learningFeatured")).toBeVisible();
  await expect.poll(() => ink.evaluate(el => el.getAnimations().length)).toBe(0);
  await expect(dock.getByRole("button")).toHaveCount(5);
  expect(await bounds()).toEqual(initial);
  await expect(dock.locator("[aria-current]")).toHaveAttribute("data-learning-view","featured");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(ink).toBeHidden();
  await page.goBack();
  await expect(dock.locator("[aria-current]")).toHaveAttribute("data-learning-view","memory");
  await expect(dock.locator("[aria-current]")).toHaveCSS("background-color","rgb(44, 98, 75)");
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

test("the bottom edge of a featured book stays clickable as its jacket rises", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.click(".edDock [data-learning-view=featured]");
  const cover = page.locator(".edCover").first();
  await cover.scrollIntoViewIfNeeded();
  const box = await cover.boundingBox();
  const jacket = cover.locator(".edBook");
  const resting = await jacket.boundingBox();
  const x = resting.x + resting.width * .8, y = resting.y + resting.height - 1.5;
  await page.mouse.move(x,y);
  await expect.poll(async () => (await jacket.boundingBox()).y).toBeLessThan(resting.y - 1);
  await cover.evaluate(el => Promise.all(el.getAnimations({subtree:true}).map(a => a.finished)));
  expect(await cover.boundingBox()).toEqual(box);
  expect(await cover.evaluate((el, r) => document.elementFromPoint(
    r.x + r.width - 1, r.y + r.height / 2
  )?.closest("button") === el, resting)).toBe(true);
  await page.mouse.click(x + 1,y);
  await expect(page.locator(".edDetail")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cover).toBeFocused();
});

test("a dismissing word profile never paints an empty title frame", async ({page}) => {
  await page.evaluate(() => getFavoriteRepository().create({ type:"word", text:"order", context:"I placed an order." }));
  await page.click(".edDock [data-learning-view=memory]");
  await page.click("button[data-journal=favorites]");
  const link = page.locator("[data-profile-favorite]").first();
  await link.click();
  await expect(page.locator("#wordProfile .wpHead")).toBeVisible();
  const visibleAfterClose = await page.locator("#wordProfile").evaluate(modal => {
    const paper = modal.querySelector(".modalCard");
    modal.querySelector(".iconClose").click();
    return {
      empty: !modal.querySelector(".modalBody").hasChildNodes(),
      painted: paper.getClientRects().length > 0 && getComputedStyle(paper).visibility === "visible"
    };
  });
  expect(visibleAfterClose).toEqual({empty:true,painted:false});
  await expect(link).toBeFocused();
  await link.click();
  await expect(page.locator("#wordProfile .wpHead")).toContainText("order");
});

test.describe("narrow touch screen", () => {
  test.use({viewport:{width:320,height:720},isMobile:true,hasTouch:true});

  test("keep touch actions anchored during a second lookup, then release space on reopen", async ({page}) => {
    await openArticleImport(page);
    await page.fill("#inputText", "At the store\n\nWe order goods.\n\n" + "The shop is open. ".repeat(90));
    await page.click("#startReadingButton");
    await page.waitForFunction(() => readingProgressSession?.resumeBaseline && !suppressReadingProgressSave);
    await page.evaluate(() => LingoFlowDictionaryLookupService.setProviders([{
      name:"isolated",
      async lookup({word}) {
        if (word === "goods" && !window.finishGoods) await new Promise(resolve => window.finishGoods = resolve);
        return {status:"found",query:word,headword:word,source:"isolated",
          translation:word === "order" ? "n. 次序\n".repeat(16) : "n. 货物"};
      }
    }]));
    const tap = word => page.locator("#article").getByText(word,{exact:true}).tap();
    const tops = () => page.evaluate(() => ["favoriteCurrentButton","wordCardPronunciation","closeCard"]
      .map(id => Math.round(document.getElementById(id).getBoundingClientRect().top)));
    const card = page.locator("#wordCard");
    await tap("order");
    await expect(card).toHaveAttribute("data-lookup-status","found");
    await card.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    const first = await tops();
    expect(await card.locator(".wordCardDetails").evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await tap("goods");
    await page.waitForFunction(() => !!window.finishGoods);
    await expect(card).not.toContainText("次序");
    expect(await tops()).toEqual(first);
    await page.evaluate(() => window.finishGoods());
    await expect(card).toContainText("货物");
    expect(await tops()).toEqual(first);
    await page.setViewportSize({width:720,height:320});
    expect((await card.boundingBox()).height).toBeLessThanOrEqual(320 * .6);
    await page.setViewportSize({width:320,height:720});
    await page.locator("#closeCard").tap();
    await expect(card).toBeHidden();
    await tap("goods");
    await expect(card).toContainText("货物");
    await card.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    expect((await tops())[0]).toBeGreaterThan(first[0]);
  });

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
