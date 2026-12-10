function contentBundle({ id = "mock-garden", version = 1, english = "She grows herbs near the window." } = {}) {
  return {
    article: {
      id, contentVersion: version, titleEn: "Herbs by the Window", titleZh: "窗边的香草",
      summary: "一篇用于公共内容测试的文章。", level: "A2", topic: "生活", minutes: 2, tags: ["植物"],
      content: english, source: { attribution: "本地模拟内容", rights: "仅用于测试" }
    },
    sentences: [{
      id: `${id}-s1`, articleId: id, english, chinese: "她在窗边种香草。", keywords: ["grow"],
      sourceRef: { paragraphIndex: 0, sentenceIndex: 0 }, contentVersion: version
    }],
    assets: {
      articleId: id, contentVersion: version, genre: "fiction", wordCount: 6,
      paragraphTranslations: [{ paragraphIndex: 0, chinese: "她在窗边种香草。" }],
      vocabulary: [{ term: "grow", partOfSpeech: "v.", meaningZh: "种植" }],
      phrases: [{ expression: "near the window", meaningZh: "窗边" }],
      references: []
    }
  };
}

module.exports = { contentBundle };
