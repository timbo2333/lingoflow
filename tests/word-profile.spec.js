const {test,expect} = require("./progress-strict-test");
const modal = p => p.locator("#wordProfile");
const openTab = async (p,tab) => {
  if (!await p.locator("#learningArchive").isVisible()) await p.click(".edDock [data-learning-view=memory]");
  await p.click("button[data-journal="+tab+"]");
};
const records = p => p.evaluate(async () => ({
  events:getQueryEventRepository().list(), favorites:getFavoriteRepository().list(),
  state:getFavoriteLearningRepository().list(), articles:await LingoFlowArticleLibrary.listArticles(),
  practice:await (await import("/js/learning-memory.mjs")).listAttempts("guest",{create:false})
}));

test.beforeEach(async({page:p})=>{
  await p.addInitScript(()=>localStorage.setItem("EnglishReaderDictionaryGuideDeferred","1"));
  await p.route("**/js/supabase-config.js*",r=>r.fulfill({contentType:"application/javascript",
    body:"window.LingoFlowSupabaseConfig={projectUrl:'https://mock.invalid',publishableKey:'sb_publishable_local'};"}));
  await p.route("https://mock.invalid/**",r=>r.fulfill({json:[]}));
  await p.goto("/");
  await expect(p.locator("#learningHome")).toBeVisible();
});

test("real workspace projections, self-rating, current match, deleted sources, history and form boundaries",async({page:p})=>{
  const writes=[];
  p.on("request",r=>{ if (!["GET","HEAD","OPTIONS"].includes(r.method())) writes.push(r.method()); });
  const id = await p.evaluate(async()=>{
    const title="Lunch",sentence="She ordered a salad.";
    const article=await LingoFlowArticleLibrary.createArticle({title,content:sentence});
    const f=getFavoriteRepository().create({type:"word",text:"order",displayText:"ordered",
      note:"<b>not HTML</b>",context:sentence,tags:["餐厅"],origin:{articleId:article.id,articleTitleSnapshot:title}});
    getFavoriteLearningRepository().setMastered(f.id,true);
    addToVocab("order",null,"search",{learningOwner:"guest"});
    addToVocab("ordered",{baseWord:"order"},"article",{learningOwner:"guest",readerContext:{articleId:article.id,title,sentence}});
    addToVocab("hidden",null,"search",{learningOwner:"account:other"});
    addToVocab("secret",null,"search",{learningOwner:"unassigned"});
    return f.id;
  });
  await openTab(p,"favorites");
  await p.fill("#favoriteFilterInput","餐厅");
  await p.click('[data-master-filter=mastered]');
  const link=p.locator("[data-profile-favorite]");
  const before=await records(p);
  await link.click();
  const m=modal(p);
  await expect(m.locator(".wpVerified")).toContainText("当前正文已定位");
  await expect(m).toContainText("自评已掌握");
  await expect(m).toContainText("#餐厅");
  await expect(m).toContainText("<b>not HTML</b>");
  await expect(m.locator("b")).toHaveCount(0);
  await expect(m.locator(".wpSection").first().locator("blockquote")).toHaveCount(1);
  await p.goBack();
  await expect(m).toBeHidden();
  await expect(p.locator("#favoriteFilterInput")).toHaveValue("餐厅");
  await expect(p.locator("#favoriteMasterFilter")).toHaveValue("mastered");
  await expect(link).toBeFocused();
  await p.goForward();
  await expect(m.locator(".wpVerified")).toBeVisible();
  await p.goBack();
  await expect(m).toBeHidden();
  await openTab(p,"vocab");
  await expect(p.locator("#edCollection [data-profile-word]")).toHaveCount(1);
  await p.fill("#vocabFilterInput","ord");
  await p.click("[data-profile-word=order]");
  await m.locator(".wpForms button").getByText("ordered",{exact:true}).click();
  await expect(m.locator(".wpVerified")).toBeVisible();
  await m.locator(".wpForms button").getByText("order",{exact:true}).click();
  await expect(m.locator(".wpTerm")).toHaveText("order");
  await expect(m).not.toContainText("餐厅");
  await m.getByText("查询与收藏明细").click();
  await expect(m).toContainText("相同写法 · 1 次查询");
  await p.keyboard.press("Escape");
  await expect(m).toBeHidden();
  await expect(p.locator("#vocabFilterInput")).toHaveValue("ord");
  expect(await records(p)).toEqual(before);
  expect(writes).toEqual([]);
  await p.evaluate(id=>getFavoriteRepository().softDelete(id),id);
  await p.click("[data-profile-word=order]");
  await m.locator(".wpForms button").getByText("ordered",{exact:true}).click();
  await expect(m.locator(".wpTerm")).toHaveText("ordered");
  await expect(m).not.toContainText("餐厅");
  await expect(m).not.toContainText("已收藏");
});

test("a legacy summary without displayWord remains a headword total, not individual visits",async({page:p})=>{
  await p.evaluate(()=>{
    getHistoryBaselineRepository().restoreBackupRecords([{id:"baseline:old",deviceId:"device:old",
      createdAt:"2025-02-02T00:00:00.000Z", records:{lemma:{word:"order",count:7,articleCount:4,
        firstSeen:"2020-01-01T00:00:00.000Z",lastSeen:"2020-01-02T00:00:00.000Z"}}}]);
  });
  await openTab(p,"vocab");
  await p.click("[data-profile-word=order]",{timeout:3500});
  await modal(p).getByText("查询与收藏明细").click();
  await expect(modal(p)).toContainText("历史汇总 7 次");
  await expect(modal(p)).toContainText("没有保留该写法的逐次查询");
  await expect(modal(p)).toContainText("暂时没有留存原句");
});

test("auth switches discard delayed module, bound workspace stays private",async({page:p})=>{
  async function login(id) {
    await p.evaluate(id=>{
      const state=id?{status:"authenticated",user:{id}}:{status:"signed-out"};
      window.LingoFlowSupabaseAuth={...LingoFlowSupabaseAuth,getState:()=>state,
        initialize:async()=>state,getSessionContext:async()=>({status:"unavailable"})};
      dispatchEvent(new CustomEvent("lingoflow:auth-state",{detail:state}));
    },id);
  }
  await p.evaluate(()=>{
    addToVocab("guest",null,"search",{learningOwner:"guest"});
    addToVocab("alpha",null,"search",{learningOwner:"account:a"});
    addToVocab("beta",null,"search",{learningOwner:"account:b"});
  });
  await openTab(p,"vocab");
  let resume;
  const gate=new Promise(resolve=>{resume=resolve});
  await p.route("**/js/word-profile.mjs",async r=>{await gate;await r.continue()});
  const request=p.waitForRequest("**/js/word-profile.mjs");
  await p.click("[data-profile-word=guest]");
  await request;
  await login("a");
  resume();
  await expect(modal(p)).toBeHidden();
  await openTab(p,"vocab");
  await expect(p.locator("#edCollection")).toContainText("关联");
  await p.evaluate(()=>LingoFlowSyncStateRepository.bindWorkspace({ownerId:"a",bindingId:"test"}));
  await openTab(p,"review");
  await openTab(p,"vocab");
  await expect(p.locator("#edCollection [data-profile-word]")).toHaveCount(1);
  await p.click("[data-profile-word=alpha]");
  await expect(modal(p).locator(".wpTerm")).toHaveText("alpha");
  for (const owner of ["b",null]) {
    await login(owner);
    await openTab(p,"vocab");
    await expect(p.locator("#edCollection")).toContainText("关联");
    await expect(modal(p).locator(".modalBody")).toBeEmpty();
  }
});

test("narrow dark journal, long records, reduced motion, return scroll and offline use",async({page:p})=>{
  await p.setViewportSize({width:320,height:610});
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.evaluate(()=>{
    syncQuickReadingSetting("appearance","dark");
    for(let i=0;i<18;i++)getFavoriteRepository().create({type:"phrase",text:"keep track of "+i,
      meaning:"释义".repeat(180),context:"We keep track of "+i+".",tags:["reading"]});
  });
  await openTab(p,"favorites");
  const target=p.locator("[data-profile-favorite]").nth(12);
  await target.evaluate(el=>el.scrollIntoView({block:"center"}));
  const y=await p.evaluate(()=>scrollY);
  expect(y).toBeGreaterThan(0);
  await target.click();
  const m=modal(p);
  await expect(m).toContainText("当前可用目录");
  await m.getByText("收藏释义").click();
  await expect(m).toContainText("释义".repeat(180));
  expect(await m.locator(".modalBody").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await m.locator(".iconClose").click();
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBe(y);
  await p.context().setOffline(true);
  await target.click();
  await expect(m).toContainText("We keep track of");
  await expect(m).toContainText("还没有以这个表达");
  await expect(p.locator("body")).toHaveClass(/darkMode/);
});

test("a change in another local tab invalidates the open sheet and stale list",async({page:p})=>{
  await p.evaluate(()=>addToVocab("reason",null,"search",{learningOwner:"guest"}));
  await openTab(p,"vocab");
  await p.click("[data-profile-word=reason]");
  await expect(modal(p).locator(".wpTerm")).toHaveText("reason");
  const other=await p.context().newPage();
  await other.goto("/css/word-profile.css");
  await other.evaluate(()=>localStorage.removeItem("EnglishReaderV052QueryEvents"));
  await expect(modal(p)).toBeHidden();
  await expect(p.locator("#edCollection")).toContainText("从一次查询开始");
  await expect(modal(p).locator(".modalBody")).toBeEmpty();
});
