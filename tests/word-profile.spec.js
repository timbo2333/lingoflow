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
  const profileUrl = /\/js\/word-profile\.mjs(?:\?v=[\d.]+)?$/;
  await p.route(profileUrl,async r=>{await gate;await r.continue()});
  const request=p.waitForRequest(profileUrl);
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

const target = (p,name) => modal(p).locator('[data-word-action='+name+']').first();
const control = (p,name) => modal(p).locator('[data-practice='+name+']');

test("context visit preserves both checkpoints, then resume normally; reject a stale source", async({page:p})=>{
  const writes=[];
  p.on("request",r=>{if(!["GET","OPTIONS","HEAD"].includes(r.method())) writes.push(r.method())});
  const id=await p.evaluate(async()=>{
    const sentence="We ordered green tea.";
    const content=Array.from({length:65},(_,i)=>i===53?sentence:"We took the train into town on day "+i+". The rain had stopped.").join("\n\n");
    const a=await LingoFlowArticleLibrary.createArticle({title:"Tea",content});
    getFavoriteRepository().create({type:"word",text:"order",displayText:"ordered",context:sentence,origin:{articleId:a.id,articleTitleSnapshot:a.title}});
    return a.id;
  });
  const open=async()=>{
    await p.evaluate(id=>openSavedArticle(id),id);
    await p.waitForFunction(()=>readingProgressSession?.resumeBaseline && !suppressReadingProgressSave && !readingProgressSession.resumeLayoutPending);
  };
  const progress=()=>p.evaluate(async id=>(await LingoFlowArticleLibrary.getArticle(id)).reading,id);
  await open();
  await p.mouse.move(470,400);
  await p.mouse.wheel(0,1850);
  await expect.poll(async()=>(await progress())?.resume?.paragraphIndex||0).toBeGreaterThan(2);
  const down=await progress();
  await p.mouse.wheel(0,-610);
  await expect.poll(async()=>(await progress()).resume.progress).toBeLessThan(down.resume.progress);
  await p.goBack();
  await expect(p.locator("#readerLayout")).toBeHidden();
  const before=await progress();
  await openTab(p,"favorites");
  await p.fill("#favoriteFilterInput","ord");
  await p.click("[data-profile-favorite]");
  await target(p,"read").click();
  await expect(p.locator(".wpAnchor")).toBeInViewport();
  expect(await p.evaluate(()=>readingProgressSession)).toBeNull();
  await p.mouse.wheel(0,-950);
  await p.waitForTimeout(750);
  await p.goBack();
  await expect(target(p,"read")).toBeVisible();
  expect(await progress()).toEqual(before);
  await p.goForward();
  await p.waitForFunction(()=>history.state?.wordSheet && !history.state.wordVisit);
  await expect(modal(p)).toBeVisible();
  await p.click("#wordProfile .iconClose");
  await expect(modal(p)).toBeHidden();
  await expect(p.locator("#favoriteFilterInput")).toHaveValue("ord");
  await open();
  expect(await p.evaluate(()=>calculateArticleReadingSnapshot().paragraphIndex)).toBe(before.resume.paragraphIndex);
  expect(await progress()).toEqual(before);
  await p.goBack();
  await expect(p.locator("#readerLayout")).toBeHidden();
  await openTab(p,"favorites");
  await p.click("[data-profile-favorite]");
  await expect(target(p,"read")).toBeVisible();
  await p.evaluate(id=>LingoFlowArticleLibrary.updateArticle(id,{content:"Completely different text."}),id);
  await target(p,"read").click();
  await expect(modal(p)).toContainText("来源已变化");
  await expect(p.locator("#readerLayout")).toBeHidden();
  expect(writes).toEqual([]);
});

test("one question uses the same attempt across edits, hints, double clicks, return and refresh",async({page:p})=>{
  await p.setViewportSize({width:320,height:655});
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.evaluate(()=>{
    getFavoriteRepository().create({type:"phrase",text:"keep track of",meaning:"跟踪；记录"});
    getFavoriteRepository().create({type:"word",text:"track",meaning:"轨道"});
    syncQuickReadingSetting("appearance","dark");
  });
  await openTab(p,"favorites");
  await p.fill("#favoriteFilterInput","keep");
  await p.click("[data-profile-favorite]");
  const u=k=>control(p,k);
  const double=loc=>loc.evaluate(b=>{ b.click(); b.click(); });
  const start=async()=>{
    await double(target(p,"phrase"));
    await expect(u("answer")).toBeVisible();
    await expect(modal(p)).not.toContainText(/keep track of/i);
    expect(await modal(p).locator(".modalBody").evaluate(x=>x.scrollWidth<=x.clientWidth)).toBe(true);
  };
  const check=async value=>{await u("answer").fill(value);await double(u("check"))};
  const profileBody=await modal(p).locator(".modalBody").elementHandle();
  const modes=["independent","self","hint","reveal","skip","end","back"];
  for (const mode of modes) {
    await start();
    if (mode==="hint") {
      // Shrink the viewport as for a mobile keyboard, then return without a pause.
      await p.setViewportSize({width:320,height:360});
      await u("answer").fill("keep");
      expect(await profileBody.evaluate(el=>el.isConnected)).toBe(false);
    }
    if (mode==="self"||mode==="back") await check("remember");
    if (mode==="skip"||mode==="hint") await u("hint").click();
    if(mode==="skip") await double(u("skipRecall"));
    else if(mode==="end") await double(u("end"));
    else if(mode==="back") await p.goBack();
    else {
      if(mode==="reveal") await double(u("reveal"));
      else await check("keep track of");
      if (mode==="hint") await p.setViewportSize({width:320,height:655});
      await double(u("next"));
    }
    await expect(target(p,"phrase")).toBeVisible();
    expect(await profileBody.evaluate(el=>el.isConnected)).toBe(true);
    if (mode==="hint") {
      const heading=modal(p).locator(".wpSection h3").last();
      await expect(heading).toBeInViewport({ratio:0.98});
    }
    expect((await records(p)).practice.length).toBe(modes.indexOf(mode)+1);
  }
  const results=(await records(p)).practice;
  expect(results.map(x=>x.result)).toEqual(["interrupted","ended","skipped","revealed","matched","matched","matched"]);
  expect(results[2].hintCount).toBe(1);
  expect(results[4].hintCount).toBe(1);
  expect(results[5].firstCheck).toBe("different");
  expect(results[6].firstCheck).toBe("matched");
  await p.goBack();
  await expect(modal(p)).toBeHidden();
  await expect(p.locator("#favoriteFilterInput")).toHaveValue("keep");
  await p.fill("#favoriteFilterInput","track");
  await p.click('[data-profile-favorite][aria-label*="track"]:not([aria-label*="keep"])');
  await expect(target(p,"word")).toBeVisible();
  await expect(modal(p).locator(".wpRecord")).toHaveCount(0);
  await target(p,"word").click();
  await u("shortAnswer").fill("track");
  await double(u("check"));
  await expect(u("next")).toBeVisible();
  await p.reload();
  await expect.poll(async()=>(await records(p)).practice.length).toBe(8);
});

test("changing account discards the active question and its controls",async({page:p})=>{
  await p.evaluate(()=>{getFavoriteRepository().create({type:"word",text:"zebra",meaning:"斑马"})});
  await openTab(p,"favorites");
  await p.click("[data-profile-favorite]");
  await target(p,"word").click();
  await control(p,"shortAnswer").fill("zebra");
  await p.evaluate(()=>{
    const state={status:"authenticated",user:{id:"other"}};
    window.LingoFlowSupabaseAuth={...LingoFlowSupabaseAuth,getState:()=>state,
      initialize:async()=>state,getSessionContext:async()=>({status:"unavailable"})};
    dispatchEvent(new CustomEvent("lingoflow:auth-state",{detail:state}));
  });
  await expect(modal(p)).toBeHidden();
  await expect(p.locator("#wordProfile .modalBody")).toBeEmpty();
  expect(await p.evaluate(async()=>{
    const {listAttempts}=await import("/js/learning-memory.mjs");
    return Promise.all(["guest","account:other"].map(owner=>listAttempts(owner,{create:false})));
  })).toEqual([[],[]]);
});

test("failed attempt storage is visible on return; the original scrolled list remains in place",async({page:p})=>{
  await p.setViewportSize({width:390,height:700});
  await p.evaluate(()=>{
    for(const text of "zebra horse cow sheep tiger penguin leopard panda kangaroo eagle raven bear wolf moose otter dog cat lion monkey dolphin".split(" ")){
      getFavoriteRepository().create({type:"word",text,meaning:"动物",tags:["动物"]});
    }
  });
  await openTab(p,"favorites");
  await p.fill("#favoriteFilterInput","动物");
  const link=p.locator("[data-profile-favorite]").nth(13);
  await link.evaluate(b=>b.scrollIntoView({block:"center"}));
  const y=await p.evaluate(()=>scrollY);
  expect(y).toBeGreaterThan(0);
  await link.click();
  await target(p,"word").click();
  await p.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args){
      if(this.name==="attempts") throw new DOMException("full","QuotaExceededError");
      return put.apply(this,args);
    };
  });
  await control(p,"skipRecall").click();
  await expect(modal(p).locator('[role=alert]')).toContainText("未完整保存");
  await expect(modal(p).locator(".wpRecord")).toHaveCount(0);
  await p.goBack();
  await expect(modal(p)).toBeHidden();
  await expect(p.locator("#favoriteFilterInput")).toHaveValue("动物");
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBe(y);
});
