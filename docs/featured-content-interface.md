# LingoFlow 精选阅读内容接口

正式目录由 `data/featured/catalog.json` 提供。它是随网站部署的只读资源，与个人文章库分开。正式目录只接入经过项目负责人审核的内容。

## Content Lab 首批交付

一起交付两份 UTF-8 JSON，文件与本说明中的示例使用相同结构。

| 文件 | 交付内容 |
| --- | --- |
| `catalog.json` | 一个含 `schemaVersion: 1` 和 `articles` 的对象。数组包含五篇原创文章，每篇提供完整英文正文、双语标题、简介、主题、难度、预计阅读时间、署名及版权说明。 |
| `sentences.json` | 一个含 `schemaVersion: 1` 和 `sentences` 的对象。数组汇总五篇文章各自的配套句子，字段见 [LingoType 内容接口](./lingotype-content-interface.md)。 |

每篇文章都要有正文及至少一句已审核的配套内容。用同一编辑稿核对英文原句、中文提示、出处和许可。直接交付 JSON 文件即可，简介、署名和版权说明一并写入字段。

内容获准纳入发布范围后，将审核过的 `catalog.json` 纳入 `data/featured/catalog.json`，并将交付句集的 `sentences` 数组合并至 `data/lingotype/sentences.json`，保留现有内置例句。Batch 001 已纳入 V0.9.1 发布候选。完整学习资产与来源记录分别归档于 `data/featured/batch-001/` 和 `docs/content-lab/batch-001/`。目录示例与本地演示素材仅供说明。

## 候选内容本地审核

在 LingoFlow 项目目录运行下面的命令。末尾加 `--check` 可只校验目录、句集及它们与学习资产的对应关系。

```sh
node scripts/preview-content-batch.cjs ../LingoType/ContentLab/Batch001
```

审核服务仅监听 `127.0.0.1:4182`，读取 Content Lab 的原始文件，将配套句集与内置例句在内存中合并。访客可浏览、阅读和练习，个人副本、查词记录及收藏保存在此预览地址对应的本地存储。审核预览关闭云服务配置。可从设置安装现有离线词典进行查词。

完整学习资产、来源版权和质量审核记录仍在交付目录。本地审核服务还可通过 `/__content-review/learning-assets.json`、`/__content-review/sources-and-rights.txt` 和 `/__content-review/quality-review.txt` 读取原文件。预览时，同一文章用送审句集替换正式题库中的对应句集。

## 文章 JSON

下例中的文章 ID 和首句与配套接口里的句子示例对应。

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
      "content": "The first bus arrived just before sunrise. A vendor opened the market gate.\n\nBy seven, the square was busy.",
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
| `contentVersion` | 从 1 开始的正整数。文章内容校订时递增，文章 ID 保持稳定。 |
| `titleEn`、`titleZh` | 英文标题与中文标题，去除首尾空白后各 1–160 字符。 |
| `summary`、`topic` | 简介 1–400 字符，主题 1–60 字符。相同主题请使用统一名称。 |
| `level`、`minutes` | 难度为 `A1` 至 `C2` 之一，阅读时间为 1–120 的整数分钟。 |
| `content` | 首批文章必填，运行时也支持只有练习的条目。传 1–200,000 字符的纯文本，用 `\n\n` 分段，保持段落顺序。 |
| `source.attribution`、`source.rights` | 必填的署名与版权或许可说明，各 1–240 字符。 |
| `source.note` | 可选的来源说明，1–500 字符。如文章使用虚构场景或转述研究，可在此注明。 |
| `source.references` | 可选的公开参考来源。最多 12 条，每条含 `title`（1–180 字符）与 `url`（不含账号信息的 HTTPS 地址，最多 512 字符）。 |

以上字符限制按 JavaScript 字符串长度计。无效记录、重复 ID 或未知格式版本会使本次目录校验失败，页面提供重试。标题搜索支持中英文，可与主题和难度同时使用。

## 配套句集

每句的 `articleId` 必须与精选目录中对应文章的 `id` 精确一致。句子 ID 与文章 ID 独立维护。交付前检查文章 ID 不重复、句子 ID 不重复，每句都能找到所属文章，五篇文章均有对应句集。正文改版时重新核对英文原句、中文提示和原文引用。

读到有效正文才显示「开始阅读」，找到有效句集才显示「句子练习」。只有句集的条目也可直接练习。当前两种内容都不可用的条目不出现在列表。练习数量按实际可用句数处理。

## 个人副本与阅读进度

- 浏览、搜索、筛选和进入句子练习只读取公共内容。
- 首次选择「开始阅读」时，在当前工作区按现有 Article 写入流程保存一份可在「我的文章」中管理的副本。目录 ID `X` 对应 `sourceType: "library"`、`sourceId: "featured:X"` 和个人文章 ID `article:featured:X`。现有云端身份仍包含账号归属。
- 同一来源再次打开时优先复用个人副本。文章已同步到当前设备时也复用该副本。同步尚未到达时，两台设备仍使用同一稳定 ID，版本竞争交由现有冲突保护处理。
- 目录内容更新不会覆盖读者的副本或阅读位置。副本在「最近删除」时，从该处恢复原记录以继续阅读。
- 阅读进度、查询和收藏沿用现有 Reader 行为。是否上传个人副本或同步进度由原有账号、工作区和同步设置决定。

远程公共内容快照、批量校验及发布方式见 [公共内容库 MVP](public-content-mvp.md)。
