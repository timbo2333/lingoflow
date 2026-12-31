const { test, expect } = require("./progress-strict-test");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.route("**/js/supabase-config.js*", route => route.fulfill({
    contentType:"application/javascript", body:"window.LingoFlowSupabaseConfig = {};"
  }));
  await page.goto("/");
  await expect(page.locator(".edLead")).toBeVisible();
});

test("repair only the known exact core translation, including a warm cache, without merging word forms", async ({ page }) => {
  const bad = "n. 民众意见箱；员工意见箱";
  const rows = await page.evaluate(translation => {
    const convert = (query, source, text = translation) =>
      toLegacyLookupResult({query, headword:query.toLowerCase(), source, translation:text});
    return [
      convert("Suggestions","supabase_core"), convert("suggestions","dictionary_cache"),
      convert("suggestions","legacy_ecdict"), convert("suggestions","supabase_core","n. 新建议"),
      ...["suggestion","ordered","order","glasses","glass","customs","custom","goods","good","arms","arm"]
        .map(word => convert(word,"supabase_core",word))
    ];
  }, bad);
  for (const result of rows.slice(0,2)) {
    expect(result.baseWord).toBe("suggestions");
    expect(result.meaning).toContain("建议");
    expect(result.phonetic).toBe("/səˈdʒestʃənz/");
  }
  expect(rows[2].meaning).toBe(bad);
  expect(rows[3].meaning).toBe("n. 新建议");
  for (const result of rows.slice(4)) expect(result.meaning).toBe(result.baseWord);
});

test("a context gloss stays separate from the corrected general favorite and the raw cache", async ({ page }) => {
  await page.evaluate(async () => {
    const provider = LingoFlowCachedCloudDictionaryProvider.create({cloudProvider:{
      name:"supabase_core", lookup:async ({word}) => ({
        query:word, status:"found", source:"supabase_core", headword:word, translation:"n. 民众意见箱；员工意见箱"
      })
    }});
    LingoFlowDictionaryLookupService.setProviders([provider]);
    await showWordCard("suggestions","Any suggestions?","article",{
      partOfSpeech:"n.", meaningZh:"这里指提议", sentence:"Any suggestions?", source:"测试"
    });
  });
  await expect(page.locator("#readerGloss")).toContainText("这里指提议");
  await expect(page.locator("#meaning")).toContainText("建议");
  await page.locator("#favoriteCurrentButton").evaluate(el => el.click());
  await expect.poll(() => page.evaluate(() => getFavoriteRepository().list())).toMatchObject([
    {text:"suggestions",meaning:"建议；suggestion 的复数",context:"Any suggestions?"}
  ]);
  expect(await page.evaluate(() => getQueryEventRepository().list())).toMatchObject([
    {word:"suggestions",meaning:"这里指提议"}
  ]);
  await page.reload();
  await expect(page.locator(".edLead")).toBeVisible();
  await page.evaluate(() => directSearch("suggestions"));
  await expect(page.locator("#directSearchResult")).toContainText("建议");
  expect(await page.evaluate(async () => {
    const result = await LingoFlowDictionaryLookupService.lookup({word:"suggestions"});
    return [result.source,result.translation,getQueryEventRepository().list().length];
  })).toEqual(["dictionary_cache","n. 民众意见箱；员工意见箱",2]);
});

test("legacy line breaks and pronunciations in collections, profile and editor do not change stored definitions", async ({page}) => {
  const meaning = "a. 紧张的\\n[医] 神经的\\r\\n<b>示例</b>";
  await page.evaluate(meaning => {
    const phonetic = "'nә:vәs";
    getFavoriteRepository().create({type:"word",text:"nervous",meaning,phonetic});
    addToVocab("nervous",{meaning,phonetic},"search",{learningOwner:"guest"});
  },meaning);
  await page.click(".edDock [data-learning-view=memory]");
  await page.click("button[data-journal=favorites]");
  const list = page.locator("#edCollection");
  await expect(list.locator(".favoritePhonetic")).toHaveText("/ˈnɜːvəs/");
  await expect(list.locator(".favoriteMeaning br")).toHaveCount(2);
  await expect(list.locator(".favoriteMeaning b")).toHaveCount(0);
  await list.locator("[data-profile-favorite]").click();
  await expect(page.locator("#wordProfile .wpHead")).toContainText("/ˈnɜːvəs/");
  await expect(page.locator("#wordProfile")).not.toContainText("\\n");
  await page.goBack();
  await list.locator(".favoriteMore summary").click();
  await list.locator(".editFavoriteButton").click();
  await expect(list.locator(".meaningEditor")).toHaveValue("a. 紧张的\n[医] 神经的\n<b>示例</b>");
  await list.locator(".noteEditor").fill("note");
  await list.locator(".favoriteEditPanel").getByText("保存修改",{exact:true}).click();
  await expect.poll(() => page.evaluate(() => getFavoriteRepository().list()[0])).toMatchObject({
    note:"note",meaning,phonetic:"'nә:vәs"
  });
  await page.click("button[data-journal=vocab]");
  await expect(list.locator(".historyPhonetic")).toHaveText("/ˈnɜːvəs/");
  await expect(list.locator(".historyMeaning .dictionaryDefinitionLine")).toHaveCount(3);
  expect(await page.evaluate(() => [displayPhonetic("evidence","'evidәns"), displayPhonetic("nervous","个人注音")]))
    .toEqual(["'evidәns","个人注音"]);
});

test("an empty review is one invitation; books alone count, and failed reads are not empty",async ({page}) => {
  await page.click(".edDock [data-learning-view=memory]");
  await expect(page.locator(".memoryWelcome")).toBeVisible();
  await expect(page.locator(".memoryOverview")).toBeHidden();
  await expect(page.locator(".memoryEmpty:visible")).toHaveCount(0);
  await expect(page.locator("[data-memory=import]")).toBeEnabled();
  await page.click(".memoryWelcome [data-learning-view=featured]");
  await page.locator(".featuredArticle [data-card=read]").first().click();
  await expect(page.locator("#article .word").first()).toBeVisible();
  await page.goBack();
  await page.click(".edDock [data-learning-view=memory]");
  await expect(page.locator("[data-memory=books] button")).toHaveCount(1);
  await expect(page.locator(".memoryWelcome")).toBeHidden();
  await expect(page.locator("[data-memory=recent] .memoryEmpty")).toBeVisible();
  await page.evaluate(() => {
    window.LingoFlowArticleLibrary = {...LingoFlowArticleLibrary, listArticles: async () => {throw Error("offline")}};
    return learningArchivePage.refresh();
  });
  await expect(page.locator("[data-memory=books]")).toHaveText("暂时无法读取藏书。");
  await expect(page.locator(".memoryWelcome")).toBeHidden();
});

test("the footer clears the real dock even with larger controls on a narrow night screen", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.click("[data-appearance=dark]");
  await page.click(".edDock [data-learning-view=memory]");
  await expect(page.locator(".memoryWelcome")).toBeVisible();
  for (const width of [1280,390,320]) {
    await page.setViewportSize({width,height:690});
    await page.locator(".edDock").evaluate(el => el.style.minHeight="116px");
    await expect.poll(() => page.evaluate(() => {
      scrollTo({top:document.scrollingElement.scrollHeight,behavior:"instant"});
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      return Math.round(rect(".edDock").top - rect(".footerSub").bottom);
    })).toBe(20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("settings and detail sheets release focus immediately, including with reduced motion",async ({page}) => {
  for (const mode of ["no-preference","reduce"]) {
    await page.emulateMedia({reducedMotion:mode});
    await page.click("#homeSettingsButton");
    await expect(page.locator("#readerFontSize")).toBeFocused();
    const card = page.locator("#settingsModal .modalCard");
    if (mode === "reduce") expect(await card.evaluate(el => el.getAnimations().length)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(page.locator("#homeSettingsButton")).toBeFocused();
    await page.click(".edDock [data-learning-view=featured]");
    const cover = page.locator(".edCover").first();
    await cover.click();
    const detail = page.locator(".edDetail");
    await expect(detail).toHaveAttribute("open","");
    if (mode === "reduce") expect(await detail.evaluate(el => el.getAnimations().length)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(cover).toBeFocused();
    await page.fill("#featuredSearch","minutes");
    await expect(page.locator("#featuredSearch")).toBeFocused();
    await page.click(".edDock [data-learning-view=home]");
  }
});

test("设置初次读取创建空库后仍为未安装，中断导入不被当作空库", async ({ page }) => {
  await page.evaluate(() => openSettings("offline"));
  await page.reload();
  await expect(page.locator("#dictImportStatus")).toContainText("未安装");
  await expect(page.locator("#lemmaImportStatus")).toContainText("未安装");
  await page.evaluate(async () => {
    await setECDICTMetaValues({ ready: false, count: 0 });
    renderDictionaryIntegrity(await inspectDictionaryIntegrity());
  });
  await expect(page.locator("#dictImportStatus")).toContainText("需要恢复");
  await expect(page.locator("#lemmaImportStatus")).toContainText("未安装");
});
