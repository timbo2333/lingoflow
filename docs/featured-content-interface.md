# LingoFlow 精选阅读内容接口

正式目录由 `data/featured/catalog.json` 提供。它是随网站部署的只读资源，与个人文章库分开。正式目录只接入经过项目负责人审核的内容。

## 文章 JSON

```json
{
  "schemaVersion": 1,
  "articles": [
    {
      "id": "lf-editorial-example-01",
      "contentVersion": 1,
      "titleEn": "Example Article",
      "titleZh": "示范文章",
      "summary": "供列表展示的中文简介。",
      "topic": "日常生活",
      "level": "A2",
      "minutes": 4,
      "content": "The first English paragraph.\n\nThe next English paragraph.",
      "source": {
        "attribution": "作者或机构名称 · 来源名称",
        "rights": "版权归属或适用许可"
      }
    }
  ]
}
```

| 字段 | 要求 |
| --- | --- |
| `schemaVersion`、`articles` | 版本固定为数字 `1`，目录为数组，允许为空。 |
| `id` | 稳定且在目录内唯一，1–96 字符。以 ASCII 字母或数字开头，其余可使用字母、数字、点、下划线或连字符。修改标题、主题或正文时保留 ID。 |
| `contentVersion` | 正整数。正文或配套材料核对后更新时递增。 |
| `titleEn`、`titleZh` | 英文标题与中文标题，去除首尾空白后各 1–160 字符。 |
| `summary`、`topic` | 简介 1–400 字符，主题 1–60 字符。相同主题请使用统一名称。 |
| `level`、`minutes` | 难度为 `A1` 至 `C2` 之一，阅读时间为 1–120 的整数分钟。 |
| `content` | 可选的纯文本正文，1–200,000 字符。使用换行分段，保持原文的换行顺序。 |
| `source.attribution`、`source.rights` | 必填的署名与版权或许可说明，各 1–240 字符。 |

以上字符限制按 JavaScript 字符串长度计。无效记录、重复 ID 或未知格式版本会使本次目录校验失败，页面提供重试。标题搜索支持中英文，可与主题和难度同时使用。

## 配套句集

按照 [LingoType 内容接口](./lingotype-content-interface.md)，将句子接入 `data/lingotype/sentences.json`，每句的 `articleId` 必须与精选目录的 `id` 精确一致。句子 ID 与文章 ID 独立维护。文章及配套句集应随同一次发布交付，正文改版时重新校对中文提示和原文引用。

读到有效正文才显示「开始阅读」，找到有效句集才显示「句子练习」。只有句集的条目也可直接练习。当前两种内容都不可用的条目不出现在列表。练习数量按实际可用句数处理。

## 个人副本与阅读进度

- 浏览、搜索、筛选和进入句子练习只读取公共内容。
- 首次选择「开始阅读」时，在当前工作区按现有 Article 写入流程保存一份可在「我的文章」中管理的副本。目录 ID `X` 对应 `sourceType: "library"`、`sourceId: "featured:X"` 和个人文章 ID `article:featured:X`。现有云端身份仍包含账号归属。
- 同一来源再次打开时优先复用个人副本。文章已同步到当前设备时也复用该副本。同步尚未到达时，两台设备仍使用同一稳定 ID，版本竞争交由现有冲突保护处理。
- 目录内容更新不会覆盖读者的副本或阅读位置。副本在「最近删除」时，从该处恢复原记录以继续阅读。
- 阅读进度、查询和收藏沿用现有 Reader 行为。是否上传个人副本或同步进度由原有账号、工作区和同步设置决定。
