import test from "node:test";
import assert from "node:assert/strict";
import { wordEvidence, ranges, practiceResult, practiceEvidence, publicEvidence, locateContext } from "../js/word-evidence.mjs";

const scope = {owner:"guest", includeWorkspace:true};
const input = { favorites:[], baselines:[], queryEvents:[] };
const profile = {key:"reason", type:"word", contexts:[]};

test("one headword, two observed forms, no attribution of unknown events or aggregates", () => {
  const q = { word:"order", timestamp:"2025-01-01" };
  const data = {
    project:(_,baselines)=>baselines[0].records,
    queryEvents:[q,{...q,displayWord:"ORDERED"},{...q,displayWord:"order"},
      {...q,displayWord:"ordered",learningOwner:"unassigned"},{...q,displayWord:"orders",learningOwner:"account:x"}],
    baselines:[{records:{lemma:{word:"order",count:12,displayWord:"ordered"}}}],
    favorites:[{id:"f",type:"word",text:"order",displayText:"ordered"}]
  };
  const trigger = {word:"order"};
  const form = wordEvidence(data,scope,trigger,"ordered");
  assert.equal(form.variants.size,2);
  assert.equal(form.queries.length,1);
  assert.equal(form.matches.length,1);
  assert.deepEqual(form.unknown,[q]);
  assert.equal(form.summaries[0].count,12);
  assert.equal(wordEvidence(data,scope,trigger,"order").matches.length,0);
  assert.equal(wordEvidence(data,{owner:"guest",includeWorkspace:false},trigger),null);
  assert.equal(wordEvidence({...data,favorites:[]},scope,{favoriteId:"f"}),null);
});

test("keep track of and track have independent evidence, boundaries respect punctuation",()=>{
  const saved = {id:"f",type:"phrase",text:"keep track of",context:"Keep track of the time."};
  const entry = wordEvidence({...input,favorites:[saved],queryEvents:[{word:"track",displayWord:"track"}]},scope,{favoriteId:"f"});
  assert.equal(entry.queries.length,0);
  assert.equal(entry.contexts.length,1);
  assert.equal(ranges("Keep track of it. Keep track, of it. Keep track off.",entry.key).length,1);
  assert.equal(ranges("track them, tracking backtrack and track-list","track").length,1);
  const records = [{activity:"phrase",english:"Keep track of"},{activity:"word",english:"track"},{activity:"cloze",english:"track"}];
  assert.deepEqual(practiceEvidence(records,entry).direct,[records[0]]);
  assert.deepEqual(practiceEvidence(records,{key:"track",type:"word"}).direct,records.slice(1));
});

test("same spelling is not a sense, public sentences are not user evidence",()=>{
  const lines = ["I have a reason.","I can reason."];
  const book = {id:"one",content:lines.join(" "),source:{},contentVersion:2};
  const assets = {articleId:"one",contentVersion:2,occurrences:lines.map((sentence,i)=>({
    kind:"word",partOfSpeech:i?"v.":"n.",meaningZh:i?"推理":"理由",context:{paragraphIndex:0,sentenceIndex:i,sentence,form:"reason"}
  }))};
  const catalog = {articles:[book,{...book,id:"two",content:"Reason unknown."},{...book,id:"three",content:"Reasonable."}],learningAssets:[assets]};
  const key = {id:"local",sentence:lines[1]};
  const p = {...profile,contexts:[key]};
  const hit = publicEvidence(catalog,p,new Map([["local",{publicId:"one",content:book.content}]]));
  assert.equal(hit.verified.get(key).gloss.partOfSpeech,"v.");
  assert.deepEqual(hit.examples.map(x=>x.gloss.meaningZh),["理由"]);
  assert.deepEqual(hit.mentions.map(a=>a.id),["two"]);
  const changed = publicEvidence(catalog,p,new Map([["local",{publicId:"one",content:book.content+" Edited."}]]));
  assert.equal(changed.verified.get(key).gloss,undefined);
  assert.equal(changed.examples.length,2);
  assert.equal(publicEvidence(catalog,p,new Map()).verified.size,0);
});

test("missing, repeated or partial original cannot prove an occurrence",()=>{
  for (const [sentence,content] of [["reason","treason"],["I reason.","I reason. I reason."],["reason or reason","reason or reason"],["reason","gone"]]) {
    assert.equal(locateContext({sentence},"reason",{content}),null);
  }
});

test("practice categories are mutually exclusive and sentence recall stays separate",()=>{
  const matched = {result:"matched",firstCheck:"matched",hintCount:0,usedContext:false,heardOriginal:false};
  for (const [input,label] of [[matched,"首次检查匹配，未用提示"],[{...matched,firstCheck:null},"完成匹配，首检未知"],
    [{...matched,firstCheck:"different"},"自行改对"],[{...matched,heardOriginal:true},"借助提示完成"],
    [{...matched,usedContext:true},"借助提示完成"],[{result:"skipped",hintCount:2},"已跳过"],
    [{result:"revealed"},"查看答案"],[{result:"ended"},"主动结束"],[{result:"in-progress"},"尚未完成"],[{result:"interrupted"},"中途离开"]]) {
    assert.equal(practiceResult(input).label,label);
  }
  const sentence = {...matched,english:"I have a reason."};
  assert.deepEqual(practiceEvidence([sentence],profile),{direct:[],related:[sentence]});
});
