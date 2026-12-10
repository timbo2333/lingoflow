# LingoType 内容接入接口

Content Lab 可以为每篇精选文章交付一组可独立练习的中英原句。中文提示要引导学习者回忆指定英文，英文原句和中文请一起审核。页面选择 3、5 或 10 句，少于所选数量时使用全部可用句子。同一轮按句子 ID 取不同记录。

首批交付将五篇文章的句子汇总为一个 UTF-8 `sentences.json`，与 [精选目录 `catalog.json`](./featured-content-interface.md#content-lab-首批交付) 一起提交。每条提供句子 ID、英文原句、中文提示、文章 ID 和内容版本。每篇至少有一句，题量以实际审核通过的句子为准。

## JSON 格式

新内容用 `schemaVersion: 1` 的对象封装 `sentences` 数组。下例引用精选目录示例的第一段第一句，仅用于说明格式。

```json
{
  "schemaVersion": 1,
  "sentences": [
    {
      "id": "lf-editorial-example-01-s001",
      "english": "The first bus arrived just before sunrise.",
      "chinese": "第一班公交车在日出前不久到了。",
      "chunks": ["just before sunrise"],
      "keywords": ["arrive", "sunrise"],
      "level": "A2",
      "topic": "日常生活",
      "articleId": "lf-editorial-example-01",
      "sourceRef": { "paragraphIndex": 0, "sentenceIndex": 0 },
      "contentVersion": 1
    }
  ]
}
```

| 字段 | 是否必填 | 格式与用途 |
| --- | --- | --- |
| `id` | 必填 | 稳定且在整个题库唯一的字符串。以 ASCII 字母或数字开头，其余可含 `.`、`_`、`:`、`-`，最多 128 字符。 |
| `english` | 必填 | 可核对的完整英文原句，每条一题。去除首尾空白后为 1–480 个字符，按 JavaScript 字符串长度计。 |
| `chinese` | 必填 | 对应的中文提示，去除首尾空白后为 1–480 个字符。 |
| `chunks` | 可选 | 重点表达列表，学习与巩固阶段展示。缺省为空数组。 |
| `keywords` | 可选 | 关键词列表，巩固阶段展示。缺省为空数组。 |
| `level`、`topic` | 可选 | 难度和主题，分别限 24、80 字符。当前仅作内容元数据。 |
| `articleId` | 文章题必填 | 与 `catalog.json` 里对应文章的 `id` 完全一致。独立例句省略此项。 |
| `sourceRef` | 可选 | 有 `articleId` 时可以标注原文位置。必含从零开始的 `paragraphIndex`，可含段内的 `sentenceIndex`，两者均为非负安全整数。以交付的 `content` 为准，标题单独提供，段落按正文中的空行划分。 |
| `contentVersion` | 首批交付必填 | 从 1 开始的正整数。兼容旧题库时，缺省为 1。同一题校订时保留 ID 并提高版本，换成另一道题时分配新 ID。 |

`chunks` 和 `keywords` 各最多 24 项，每项去除首尾空白后为 1–120 个字符。读取时拒绝不支持的格式版本、缺少必填项、重复 ID、无效字段以及只由可忽略标点构成的答案。单批有错误时提示加载失败。题库允许空集合，页面会显示暂无练习句子。建议交付前检查中文是否准确、难度是否合适、原文引用能否复查，以及题目是否重复。

英文原句应能在交付正文逐字找到，中文提示应能对应这句原文。检查句子 ID 在本批及现有题库中均唯一，五篇文章都有配套句子，且文章 ID 无悬空引用。原文位置可以省略；填写时应对应同一版本正文。

## 现有接入方式

- 内置题库位于 `data/lingotype/sentences.json`。读取器兼容原 LingoType V0.1 的无外层对象数组，原有题目 ID 保留，缺省内容版本为 1。
- 本地审核预览在内存中合入送审的 `sentences` 数组。V0.9.1 发布候选的题库包含 18 道内置题和 Batch 001 的 30 道配套题。两个来源可独立选题。
- 页面集成可调用 `await openLingoTypePractice({ kind: "sentences", sentences })` 打开指定题集。这里的 `sentences` 可传数组或上面的版本化 JSON 对象。用户在练习页选择数量，再点击「开始本轮」。
- 按文章调用 `await openLingoTypePractice({ kind: "article", articleId })`。按 ID 精确匹配当前公共内容中的句集。由精选目录进入时沿用目录当前展示版本的句集，文章题与内置例句分开取用。
- `await openLingoTypePractice()` 打开内置例句。指定题集来源仅在当前练习页内存中保留。离页、刷新或账号改变后，重新打开带文章的练习需要由调用方再次指定。
- 内容 ID 由 Content Lab 维护，和 Reader 的文章记录、换行索引及阅读进度没有关联。本轮没有对文章正文做自动抽题，也没有联网查询用户内容。

远程公共文章配套题的发布与版本校验见 [公共内容库 MVP](public-content-mvp.md)。
