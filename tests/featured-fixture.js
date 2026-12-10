const source = { attribution: "本地验收样本", rights: "仅供功能测试" };
const editorial = {
  id: "demo-market",
  contentVersion: 1,
  titleEn: "A Morning at the Market",
  titleZh: "清晨的市集",
  summary: "跟着一位早起的顾客走进街区市集，在摊位之间读懂买卖和问候中的日常英语。",
  level: "A2",
  topic: "日常生活",
  minutes: 4,
  source,
  content: Array.from({ length: 44 }, (_, i) => (
    `At stall ${i + 1}, the fruit seller waved to a familiar customer. ` +
    "Someone set a basket beside the door, and the morning market came slowly to life."
  )).join("\n\n")
};
const readOnly = {
  id: "demo-tide",
  contentVersion: 1,
  titleEn: "What the Tide Leaves Behind",
  titleZh: "退潮之后",
  summary: "沿着退潮后的海岸观察岩石水洼，认识会随着潮汐改变栖息地的生物。",
  level: "B1",
  topic: "自然与环境",
  minutes: 5,
  source,
  content: "The tide went out before noon. Pools of seawater remained between the rocks."
};
const practiceOnly = {
  id: "demo-library",
  contentVersion: 1,
  titleEn: "The Library After Dark",
  titleZh: "天黑后的图书馆",
  summary: "用一句简短的英文练习描述图书馆熄灯前的场景。",
  level: "A2",
  topic: "日常生活",
  minutes: 2,
  source
};
const catalog = { schemaVersion: 1, articles: [editorial, readOnly, practiceOnly] };
const sentences = [{
  id: "demo-market-s001", articleId: editorial.id, english: "Someone set a basket beside the door.",
  chinese: "有人把一个篮子放在门旁。", chunks: ["beside the door"], contentVersion: 1
}, {
  id: "demo-library-s001", articleId: practiceOnly.id, english: "The librarian turned off the lights.",
  chinese: "图书管理员关了灯。", contentVersion: 1
}];

module.exports = { catalog, sentences, editorial, readOnly, practiceOnly };
