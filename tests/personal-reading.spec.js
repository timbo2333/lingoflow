const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const ui=(p,k)=>p.locator('[data-p="'+k+'"]');
const part=(p,k)=>p.locator('[data-practice="'+k+'"]');
function fixture(){
  const sentence="We pack light.";
  return {schemaVersion:"lingoflow.personalized-article.v1",articleId:"travel-light",contentVersion:"1.0.0",
    title:{en:"The Night Train",zh:"夜车"},summary:{en:"A trip by train.",zh:"我们坐夜车出门。"},
    suggestedLevel:"A1",levelRationale:"简单的旅行情景和常用词汇。",genre:"story",topic:"旅行",
    paragraphs:[sentence,...Array.from({length:16},(_,i)=>"We stop at station "+(i+1)+". We see the mountains from the window.")],
    paragraphTranslations:["我们轻装出发。",...Array.from({length:16},(_,i)=>"我们停在第"+(i+1)+"站。我们从车窗望见了山。")],
    targetVocabulary:{requested:["pack"],used:[{target:"pack",formsUsed:["pack"]}],unused:[]},
    contextGlossary:[{id:"g1",target:"pack",isTarget:true,kind:"word",lemma:"pack",surface:"pack",partOfSpeech:"v.",paragraphIndex:0,sourceSentence:sentence,meaningZh:"收拾行李"}],
    exercises:[{id:"e1",paragraphIndex:0,sourceSentence:sentence,promptZh:"我们轻装出发。",chunks:["We pack","light."]}],
    aiDisclosure:{generatedByAi:true,statementZh:"AI 生成内容，等级未经官方认证。",statementEn:"AI generated, not CEFR certified.",notCertifiedCefr:true}};
}
async function archive(p){
  await p.evaluate(()=>openLearningView("memory"));
  await ui(p,"editor").locator('summary').first().click();
}
async function load(p,x){
  await ui(p,"raw").fill("```json\n"+JSON.stringify(x)+"\n```");
  await ui(p,"validate").click();
  await expect(ui(p,"save")).toBeEnabled();
  await ui(p,"save").click();
}
test.beforeEach(async({page})=>{
  await page.route('**/*',r=>r.request().url().startsWith("http://127.0.0.1:4173/")?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem("EnglishReaderDictionaryGuideDeferred","1"));
  await page.goto("/");
  await page.evaluate(()=>LingoFlowDictionaryLookupService.setProviders([{name:"mock",lookup:async({word})=>({status:"found",headword:word,translation:"包裹",pos:"n."})}]));
  await archive(page);
});
test("stale validation, bad references, collisions and owner isolation",async({page:p})=>{
  const a=fixture();
  await load(p,a);
  await expect(ui(p,"status")).toContainText("已保存");
  await load(p,{...a,articleId:"different"});
  await expect(ui(p,"status")).toContainText("相同正文");
  const b=fixture();b.paragraphs[1]+=" It rains.";
  await load(p,b);
  await expect(ui(p,"status")).toContainText("编号");
  await load(p,{...b,articleId:"same-title"});
  await expect(ui(p,"library").locator("article")).toHaveCount(2);
  for (const bad of ["{",JSON.stringify({...a,paragraphs:[null]}),JSON.stringify({...a,targetVocabulary:{requested:[],used:[],unused:[]}}),
    JSON.stringify(a).replace('"formsUsed":["pack"]','"formsUsed":["fake"]'),JSON.stringify(a).replace("We pack light.","We sing."),JSON.stringify(a).replace("夜车","<img onerror=alert(1)>")]){
    await ui(p,"raw").fill(JSON.stringify(a)); await ui(p,"validate").click();
    await expect(ui(p,"save")).toBeEnabled();
    await ui(p,"raw").fill(bad); await expect(ui(p,"save")).toBeHidden();
    await ui(p,"validate").click(); await expect(ui(p,"save")).toBeHidden();
    await expect(ui(p,"status")).toContainText("未能导入");
  }
  expect(await p.evaluate(async()=>{
    const db=await import("/js/personal-store.mjs");
    const rows=await db.listPrivate("guest");
    return [await db.getPrivate("account:test",rows[0].id),(await db.listPrivate("account:test")).length];
  })).toEqual([undefined,0]);
  p.once("dialog",d=>d.accept());
  await ui(p,"library").getByText("删除").first().click();
  await expect(ui(p,"library").locator("article")).toHaveCount(1);
});
test("reader, lookup, favorite, resume, prompts and local practice",async({page:p})=>{
  const mutations=[];
  p.on("request",r=>{if(!["GET","HEAD","OPTIONS"].includes(r.method())) mutations.push(new URL(r.url()).pathname)});
  await p.evaluate(()=>{
    window.outboxCalls=[];
    for(const [obj,methods] of [[LingoFlowArticleSyncWriteService,["createArticle","updateArticle"]],[LingoFlowProgressLocalDesired,["writeRealMovement"]]]){
      const copy=Object.create(obj);
      for(const k of methods) Object.defineProperty(copy,k,{value:()=>window.outboxCalls.push(k)});
      window[obj===LingoFlowArticleSyncWriteService?"LingoFlowArticleSyncWriteService":"LingoFlowProgressLocalDesired"]=copy;
    }
  });
  await load(p,fixture());
  const card=ui(p,"library").locator("article").first();
  await card.getByText("阅读").click();
  await p.locator("#article .word").filter({hasText:/^pack$/}).click();
  await expect(p.locator("#readerGloss")).toContainText("收拾行李");
  await expect(p.locator("#meaning")).toContainText("包裹");
  await p.locator("#favoriteCurrentButton").click();
  await expect(p.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed","true");
  expect(await p.evaluate(()=>{
    const item=LingoFlowFavoriteRepository.list()[0];
    return [item.context,privateExcerpt(item.id),item.origin.articleId];
  })).toEqual(["","We pack light.",undefined]);
  await p.locator("#closeCard").click();
  await p.mouse.move(480,420);await p.mouse.wheel(0,630);
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBeGreaterThan(100);
  await p.goBack();
  await expect(card.getByText("继续阅读")).toBeVisible();
  expect(await p.evaluate(()=>[window.outboxCalls,LingoFlowFavoriteRepository.list()[0].meaning])).toEqual([[],"包裹"]);
  expect(await p.evaluate(async()=> (await LingoFlowArticleLibrary.listArticles()).length)).toBe(0);
  await p.reload();await archive(p);
  await p.click("button[data-journal=favorites]");
  await p.click("[data-profile-favorite]");
  await expect(p.locator("#wordProfile .wpVerified")).toContainText("收拾行李");
  await expect(p.locator("#wordProfile .wpHead")).toContainText("包裹");
  await p.click("#wordProfile .iconClose");
  await p.click("button[data-journal=review]");
  await expect(ui(p,"choices")).toContainText("查过");
  await expect(ui(p,"choices")).toContainText("收藏");
  await ui(p,"generate").click();
  expect(await ui(p,"prompt").inputValue()).not.toContain("The Night Train");
  await card.getByText("继续阅读").click();
  await expect(p.locator("#readerLayout")).toBeVisible();
  await p.waitForFunction(()=>!suppressReadingProgressSave);
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBeGreaterThan(100);
  await p.goBack();
  await card.getByText("练习",{exact:true}).click();
  await part(p,"start").click();await part(p,"beginRecall").click();await part(p,"hint").click();
  await part(p,"answer").fill("We pack light.");
  await expect(part(p,"reviewEnglish")).toHaveText("We pack light.");
  await part(p,"next").click();
  await archive(p);
  await expect(p.locator('[data-memory="practice"]')).toContainText("We pack light.");
  await p.locator('button[data-journal=practice]').click();
  await p.locator('[data-memory="retry"]').getByText("再练这句").click();
  await part(p,"start").click();
  await expect(part(p,"studyEnglish")).toHaveText("We pack light.");
  await archive(p);
  await card.locator("select").selectOption("cloze"); await card.getByText("练习",{exact:true}).click();
  await part(p,"start").click();await expect(part(p,"recallContext")).toContainText("We ____ light.");
  await part(p,"shortAnswer").fill("pack");
  await part(p,"check").click();
  await expect(part(p,"reviewEnglish")).toHaveText("pack");
  await archive(p);
  await card.locator("select").selectOption("word");
  await card.getByText("练习",{exact:true}).click();
  await part(p,"start").click();
  await expect(part(p,"prompt")).toHaveText("收拾行李");
  await part(p,"hint").click();
  await part(p,"shortAnswer").fill("pack");
  await part(p,"check").click();
  await expect(part(p,"reviewEnglish")).toHaveText("pack");
  const records=await p.evaluate(async()=> (await import("/js/learning-memory.mjs?v=recommendations-v1")).listAttempts("guest"));
  expect(records).toEqual(expect.arrayContaining([
    expect.objectContaining({materialSource:"personal",activity:"word",hintCount:1,result:"matched"}),
    expect.objectContaining({materialSource:"personal",activity:"cloze",result:"matched"})
  ]));
  await p.reload();
  await p.evaluate(()=>openLearningView("memory"));
  await p.click("button[data-journal=vocab]");
  await p.click("[data-profile-word=pack]");
  await expect(p.locator("#wordProfile .wpRecord")).toHaveCount(2);
  await expect(p.locator("#wordProfile")).toContainText("借助提示完成");
  await expect(p.locator("#wordProfile")).toContainText("语境填空");
  await expect(p.locator("#wordProfile")).toContainText("相关整句练习");
  await expect(p.locator("#wordProfile .wpVerified")).toContainText("收拾行李");
  const privateBook=()=>p.evaluate(async()=>(await (await import("/js/personal-store.mjs")).listPrivate("guest"))[0]);
  const before=await privateBook();
  await p.locator("#wordProfile [data-word-action=read]").first().click();
  await expect(p.locator(".wpAnchor")).toHaveText("pack");
  await p.mouse.wheel(0,350);
  await p.click(".readerBackButton");
  await p.locator("#wordProfile [data-word-action=cloze]").first().click();
  await expect(part(p,"recallContext")).toHaveText("We ____ light.");
  await part(p,"shortAnswer").fill("pack");
  await part(p,"check").click();
  await part(p,"next").click();
  await expect(p.locator("#wordProfile .wpRecord")).toHaveCount(3);
  expect(await privateBook()).toEqual(before);
  expect(await p.evaluate(()=>LingoFlowArticleLibrary.listArticles())).toEqual([]);
  expect(mutations).toEqual([]);
});
if(process.env.PERSONAL_SAMPLES) for (const width of [1440,390]) test("Phase 1 files "+width,async({page:p},testInfo)=>{
  await p.setViewportSize({width,height:900});
  const folder=process.env.PERSONAL_SAMPLES;
  const files=fs.readdirSync(folder).filter(f=>f.startsWith("sample-0"));
  expect(files).toHaveLength(3);
  for(const [i,file] of files.entries()){
    await ui(p,"file").setInputFiles(path.join(folder,file));await ui(p,"save").click();
    await expect(ui(p,"library").locator("article")).toHaveCount(i+1);
  }
  const card=ui(p,"library").locator("article").last();
  await card.getByText("阅读").click();
  await p.locator("#article .word").filter({hasText:/^pour$/}).first().click();
  await expect(p.locator("#readerGloss")).toContainText("倾盆");
  await p.locator("#favoriteCurrentButton").click();
  await expect(p.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed","true");
  await p.locator("#closeCard").click();
  await p.goBack();
  await ui(p,"library").locator("article").nth(1).getByText("阅读").click();
  await p.locator("#article .word").filter({hasText:/^trade-off$/}).first().click();
  await expect(p.locator("#readerGloss")).toBeVisible();
  await p.locator("#closeCard").click();
  await p.goBack();
  await ui(p,"editor").locator("summary").first().click();
  if(width===390) await p.evaluate(()=>document.body.classList.add("darkMode"));
  await ui(p,"terms").fill("pour, borrow, dry off, trade-off, grab a seat");
  await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
  await p.waitForTimeout(360);
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await p.screenshot({path:testInfo.outputPath("editor-"+width+".png")});
  await ui(p,"editor").locator("summary").first().click();
  await p.screenshot({path:testInfo.outputPath("library-"+width+".png")});
  await card.locator("select").selectOption("phrase"); await card.getByText("练习",{exact:true}).click();
  await part(p,"start").click(); await expect(part(p,"prompt")).toBeVisible();
  await p.screenshot({path:testInfo.outputPath("practice-"+width+".png")});
  await part(p,"hint").click();
  await part(p,"reveal").click();
  await expect(part(p,"reviewEnglish")).toBeVisible();
});
test("saved files round-trip, identity changes clear unsaved input and open private reader",async({page:p})=>{
  const auth=async id=>p.evaluate(id=>{
    const state=id?{status:"authenticated",user:{id}}:{status:"signed-out"};
    window.LingoFlowSupabaseAuth={...LingoFlowSupabaseAuth,getState:()=>state,initialize:async()=>state,
      getSessionContext:async()=>({status:"unavailable",reason:"mock"})};
    dispatchEvent(new CustomEvent("lingoflow:auth-state",{detail:state}));
  },id);
  await load(p,fixture());
  const dl=p.waitForEvent("download");
  await ui(p,"library").getByText("导出").click();
  expect(JSON.parse(fs.readFileSync(await (await dl).path(),"utf8"))).toEqual(fixture());
  await ui(p,"terms").fill("secret");
  await auth("first");
  await ui(p,"editor").locator("summary").first().click();
  await expect(ui(p,"terms")).toHaveValue("");
  await expect(ui(p,"library")).not.toContainText("Night Train");
  await load(p,fixture());
  await ui(p,"library").getByText("阅读").click();
  await expect(p.locator("#article")).toContainText("We pack");
  await auth("second");
  await expect(p.locator("#readerLayout")).toBeHidden();
  await archive(p);
  await expect(ui(p,"library")).not.toContainText("Night Train");
  await auth(null);
  await expect(ui(p,"library")).toContainText("Night Train");
});
test("storage failure keeps input and never reports success",async({page:p})=>{
  await p.evaluate(()=>{
    const open=indexedDB.open.bind(indexedDB);
    indexedDB.open=(name,...rest)=>{
      if(name==="LingoFlowPersonalReading") throw new DOMException("Denied","SecurityError");
      return open(name,...rest);
    };
  });
  await load(p,fixture());
  await expect(ui(p,"status")).toContainText("保存失败");
  expect(await ui(p,"raw").inputValue()).toContain("Night Train");
  await expect(ui(p,"library")).not.toContainText("Night Train");
});

test("copy guidance rejects corrupted JSON without changing valid article text", async ({page}) => {
  const raw = JSON.stringify(fixture());
  for (const input of [raw, "```json\r\n" + raw + "\r\n```"]) {
    await ui(page, "raw").fill(input);
    await ui(page, "validate").click();
    await expect(ui(page, "save")).toBeEnabled();
    await expect(ui(page, "preview")).toContainText("We pack light.");
  }
  for (const input of ["{&#x20;\n" + raw.slice(1), "{\\" + "\n" + raw.slice(1), "{"]) {
    await ui(page, "raw").fill(input);
    await expect(ui(page, "save")).toBeHidden();
    await ui(page, "validate").click();
    await expect(ui(page, "save")).toBeHidden();
    await expect(ui(page, "preview")).toBeEmpty();
    await expect(ui(page, "status")).toContainText("代码块右上角的复制按钮");
    await expect(ui(page, "status")).toContainText(input === "{" ? "无法读取文章" : "可能混入了格式字符");
  }
  await ui(page, "terms").fill("pack");
  await ui(page, "generate").click();
  await expect(ui(page, "prompt")).toHaveValue(/只返回一个完整的 Markdown JSON 代码块/);
});

test("Editions shelf separates actions even when titles match", async({page:p})=>{
  await load(p,fixture());
  await expect(ui(p,"status")).toContainText("已保存");
  await p.evaluate(async()=> {
    await LingoFlowArticleLibrary.createArticle({title:"The Night Train",content:"Another train.",sourceType:"txt",sourceTitle:"train.txt"});
  });
  await p.locator("#myArticlesInputButton").click();
  const books=p.locator("#myArticlesList .edBook");
  await expect(books).toHaveCount(2);
  await p.locator("#edSource").selectOption("personal");
  await expect(books).toHaveCount(1);
  await expect(books).toHaveAttribute("data-cover",/^personal:/);
  await expect(p.locator("#myArticlesList .myArticleDeleteButton")).toHaveCount(0);
  await p.locator("#edShelfMode").click();
  await books.click();
  await expect(p.locator("#article")).toContainText("We pack light.");
  await p.goBack();
  const personal=p.locator("#myArticlesList .edPrivateItem");
  await expect(p.locator("#edSource")).toHaveValue("personal");
  await personal.locator("summary").click();
  p.once("dialog",d=>d.accept());
  await personal.getByText("删除").click();
  await expect(books).toHaveCount(0);
  await p.locator("#edSource").selectOption("");
  await expect(books).toHaveCount(1);
  await expect(books).toHaveAttribute("data-cover",/^article:/);
  await p.locator("#myArticlesViewButton").click();
  await expect(p.locator("#myArticlesList")).toContainText("没有文章");
  expect(await p.evaluate(async()=> (await LingoFlowArticleLibrary.listArticles()).map(a=>a.content))).toEqual(["Another train."]);
});

test("Editions local import, export and reopen offline without a library copy",async({page:p})=>{
  await p.setViewportSize({width:390,height:844});
  await p.locator("#myArticlesInputButton").click();
  await p.locator("#edShelfCustom").click();
  await expect(ui(p,"raw")).toBeVisible();
  await ui(p,"terms").fill("pack, train");
  await ui(p,"level").selectOption("A2");
  await ui(p,"topic").fill("旅行");
  await ui(p,"editor").locator("details summary").click();
  await ui(p,"genre").selectOption("dialogue");
  await ui(p,"generate").click();
  await expect(ui(p,"prompt")).toHaveValue(/"level":"A2".*"genre":"dialogue"/);
  const doc=fixture();
  await ui(p,"file").setInputFiles({name:"story.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(doc))});
  await expect(ui(p,"preview")).toContainText(doc.title.en);
  await p.context().setOffline(true);
  await ui(p,"save").click();
  await expect(ui(p,"status")).toHaveText("已保存到本机。");
  const downloaded=p.waitForEvent("download");
  await ui(p,"library").getByText("导出").click();
  expect(JSON.parse(fs.readFileSync(await (await downloaded).path(),"utf8"))).toEqual(doc);
  await p.locator("#myArticlesInputButton").click();
  await p.locator(".edPrivateItem .edShelfCover").click();
  await expect(p.locator("#article")).toContainText("We pack light.");
  expect(await p.evaluate(async()=> (await LingoFlowArticleLibrary.listArticles()).length)).toBe(0);
  await p.context().setOffline(false);
  await p.reload();
  await expect(p.locator("#article")).toContainText("We pack light.");
  await p.goBack();
  await expect(p.locator(".edPrivateItem")).toHaveCount(1);
});

test("shelf invalidates actions on account switch and refreshes journal after removal",async({page:p})=>{
  await load(p,fixture());
  await expect(ui(p,"status")).toHaveText("已保存到本机。");
  await ui(p,"library").getByText("阅读",{exact:true}).click();
  await expect(p.locator("#readerLayout")).toBeVisible();
  await p.waitForFunction(()=>!suppressReadingProgressSave);
  await p.mouse.move(480,420);
  await p.mouse.wheel(0,680);
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBeGreaterThan(100);
  await p.goBack();
  const recent=p.locator("[data-memory=books]");
  await expect(recent).toContainText("The Night Train");
  await p.locator("#myArticlesInputButton").click();
  const book=p.locator(".edPrivateItem");
  await book.locator("summary").click();
  const oldDelete=await book.getByText("删除").elementHandle();
  const switchTo=id=>p.evaluate(id=>{
    const state=id?{status:"authenticated",user:{id}}:{status:"signed-out"};
    window.LingoFlowSupabaseAuth={...LingoFlowSupabaseAuth,getState:()=>state,initialize:async()=>state,
      getSessionContext:async()=>({status:"unavailable",reason:"isolated"})};
    dispatchEvent(new CustomEvent("lingoflow:auth-state",{detail:state}));
  },id);
  await switchTo("other");
  await expect(book).toHaveCount(0);
  await oldDelete.evaluate(button=>button.click());
  await switchTo(null);
  await expect(book).toHaveCount(1);
  await book.locator("summary").click();
  p.once("dialog",d=>d.accept());
  await book.getByText("删除").click();
  await expect(p.locator("#myArticlesList")).toHaveAttribute("data-state","empty");
  await p.goBack();
  await expect(recent).toContainText("打开一本精选读物");
  await expect(ui(p,"library")).not.toContainText("The Night Train");
});
