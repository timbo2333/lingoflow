const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1");
    window.audio = [];
    window.available = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, "speechSynthesis", {value: {
      getVoices: () => available,
      cancel: () => audio.push("cancel"),
      speak: u => audio.push([u.text, u.voice?.name, u.lang, u.rate])
    }});
    window.supply = names => {
      window.available = names.map(name => ({ name, lang: "en-US", voiceURI: name, localService: true }));
      speechSynthesis.onvoiceschanged();
    };
  });
  await page.goto("/");
  await expect(page.locator(".edLead")).toBeVisible();
});

async function read(page) {
  await openArticleImport(page);
  await page.fill("#inputText","A visit\n\nGreen leaves.\n\nA quiet path.\n\n" + "We watched the river in the afternoon.\n\n".repeat(34));
  await page.click("#startReadingButton");
  await page.waitForFunction(() => readingProgressSession?.resumeBaseline && !suppressReadingProgressSave);
  await page.evaluate(() => {
    supply(["Zarvox", "Daniel"]);
    window.LingoFlowDictionaryLookupService.setProviders([{
      name: "isolated",
      async lookup({ word }) {
        if (word === "quiet") await new Promise(resolve=>window.finishLookup=resolve);
        return {status:"found", query:word, headword:word, translation:"测试释义", source:"isolated"};
      }
    }]);
  });
}

for (const mobile of [false,true]) test.describe(mobile ? "touch" : "desktop", () => {
  test.use({viewport: mobile ? {width:320,height:760} : {width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?"reduce":"no-preference"});
  test("blank tap, direct switching, controls, stale responses and reading state",async({page:p})=>{
    await read(p);
    const card=p.locator("#wordCard");
    const word=text=>p.locator("#article").getByText(text,{exact:true});
    const tap=async l=>mobile?l.tap():l.click();
    const at=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
    const side=()=>at(6,200);
    const evidence=()=>p.evaluate(async()=>[scrollY,getQueryEventRepository().list().length,
      (await LingoFlowArticleLibrary.getArticle(activeArticleId)).reading]);
    const before=await evidence();
    await tap(word("Green"));
    await expect(card).toHaveAttribute("data-lookup-status","found");
    await tap(p.locator("#favoriteCurrentButton"));
    await expect(p.locator("#favoriteCurrentButton")).toHaveAttribute("aria-pressed","true");
    await tap(p.locator("#wordCardPronunciation"));
    await expect(card).toHaveClass(/show/);
    const id=await p.evaluate(()=>wordCardLookupRequestId);
    await tap(word("leaves"));
    await expect(p.locator("#currentWord")).toHaveText("leaves");
    await expect(card).toHaveAttribute("data-lookup-status","found");
    expect(await p.evaluate(()=>wordCardLookupRequestId)).toBe(id+1);
    const r1=await word("Green").boundingBox(),r2=await word("quiet").boundingBox();
    await at(r1.x+4,(r1.y+r1.height+r2.y)/2);
    await expect(card).not.toHaveClass(/show/);
    await expect(p.locator("#article .word.active")).toHaveCount(0);
    expect(await evidence()).toEqual([before[0],2,before[2]]);
    await tap(word("quiet"));
    await p.waitForFunction(()=>!!window.finishLookup);
    await side();
    await expect(card).not.toHaveClass(/show/);
    await p.evaluate(()=>window.finishLookup());
    await p.waitForTimeout(230);
    await expect(card).not.toHaveClass(/show/);
    expect(await evidence()).toEqual([before[0],2,before[2]]);
    await tap(word("Green"));
    await p.keyboard.press("Escape");
    await expect(card).not.toHaveClass(/show/);
    await tap(word("Green"));
    await tap(p.locator("#closeCard"));
    await expect(card).not.toHaveClass(/show/);
  });
});

test("drag, hold and phrase selection stay separate from dismissal",async({page:p})=>{
  await read(p);
  const card=p.locator("#wordCard");
  await p.locator("#article .word").first().click();
  await p.mouse.move(6,200); await p.mouse.down(); await p.mouse.move(6,290); await p.mouse.up();
  await expect(card).toHaveClass(/show/);
  await p.mouse.click(6,220,{delay:570});
  await expect(card).toHaveClass(/show/);
  const [a,b]=await p.locator("#article .word").evaluateAll(els=>els.filter(e=>["Green","leaves"].includes(e.textContent)).map(e=>e.getBoundingClientRect()));
  await p.mouse.move(a.left+1,a.top+5);await p.mouse.down();
  await p.mouse.move(b.right-1,b.top+5,{steps:8});await p.mouse.up();
  await expect(p.locator("#phraseSelectionToolbar")).toHaveClass(/show/);
  await p.click("#phraseSpeakButton");
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(["Green leaves","Daniel","en-US",1]);
});

test("mobile swipe and close at end do not move the reading surface", async({page:p,browserName})=>{
  test.skip(browserName!=="chromium","Uses Chromium touch dispatch");
  await p.setViewportSize({width:390,height:740});
  await read(p);
  await p.locator("#article .word").first().click();
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:6,y}]:[]});
  await touch("touchStart",210);
  await p.waitForTimeout(630);
  await touch("touchEnd");
  await expect(p.locator("#wordCard")).toHaveClass(/show/);
  await touch("touchStart",390);
  for(let y=370;y>=110;y-=20) await touch("touchMove",y);
  await touch("touchEnd");
  await expect.poll(()=>p.evaluate(()=>scrollY)).toBeGreaterThan(0);
  await expect(p.locator("#wordCard")).toHaveClass(/show/);
  await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await p.waitForTimeout(380);
  const top=()=>p.locator("#article").evaluate(el=>el.getBoundingClientRect().top);
  const before=await top();
  await p.mouse.click(6,170);
  await expect(p.locator("#wordCard")).not.toHaveClass(/show/);
  await p.waitForTimeout(250);
  expect(await top()).toBe(before);
});

test("delayed voices, explicit selection, preview cancellation and preference recovery", async({page:p})=>{
  await p.evaluate(()=>{speakWord("Green");setTimeout(()=>supply(["Bad News","Boing","Samantha"]),100)});
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(["Green","Samantha","en-US",1]);
  await p.evaluate(()=>openSettings());
  const select=p.locator("#settingsVoiceSelect");
  await expect(select.locator("option:checked")).toContainText("Samantha");
  await expect(select.locator("option")).toHaveCount(2);
  await p.click("#settingsVoiceSelectMore");
  await select.selectOption({label:"Boing (en-US)"});
  await p.selectOption("#settingsSpeechRate","0.85");
  const preview=p.locator(".settingsPreviewItem button");
  const sample=["Every word is a new beginning.","Boing","en-US",0.85];
  await preview.click();
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(sample);
  await preview.click();
  await expect.poll(()=>p.evaluate(()=>audio.slice(-3))).toEqual([sample,"cancel",sample]);
  await p.evaluate(()=>repeatCurrentWord());
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(["Green","Boing","en-US",0.85]);
  await p.reload();
  await expect(p.locator(".edLead")).toBeVisible();
  await p.evaluate(()=>{supply(["Bad News","Local English"]);speakWord("again")});
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(["again","Local English","en-US",0.85]);
  expect(await p.evaluate(()=>getSavedSpeechVoice().name)).toBe("Boing");
  await p.evaluate(()=>supply(["Boing","Samantha"]));
  await expect(select.locator("option:checked")).toContainText("Boing");
  await expect(p.locator("#voiceSelect")).toHaveValue(await select.inputValue());
});

test("rank natural speech, exclude effects, allow normal system fallback",async({page:p})=>{
  const results=await p.evaluate(()=>{
    supply(["Albert","Bad News","Bahh","Bells","Boing","Bubbles","Cellos","Good News","Whisper","Zarvox"]);
    const effects=buildUtterance("test");
    supply(["Local English","Microsoft Aria Online (Natural)"]);
    const best=buildUtterance("test").voice.name;
    supply([]);
    return [effects,best,buildUtterance("test").lang];
  });
  expect(results).toEqual([null,"Microsoft Aria Online (Natural)","en-US"]);
});

test("targeted recall uses the same voice and rate on a narrow night screen",async({page:p})=>{
  await p.setViewportSize({width:320,height:680});
  await p.evaluate(()=>{
    supply(["Albert","Daniel","Samantha"]);
    handleSpeechVoiceChange(getVoiceStableId(voices[1]));
    handleSpeechRateChange("0.85");
    syncQuickReadingSetting("appearance","dark");
    getFavoriteRepository().create({type:"phrase",text:"keep track of",meaning:"记录；跟踪"});
  });
  await p.click(".edDock [data-learning-view=memory]");
  await p.click("button[data-journal=favorites]");
  await p.click("[data-profile-favorite]");
  await p.click('#wordProfile [data-word-action="phrase"]');
  await p.click('#wordProfile [data-practice="replayRecall"]');
  await expect.poll(()=>p.evaluate(()=>audio.at(-1))).toEqual(["keep track of","Daniel","en-US",0.85]);
  expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
