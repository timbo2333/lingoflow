# V0.9.2 公共内容库 MVP

## 选型与边界

V0.9.1 从两个随站发布的 JSON 分别读取精选目录和题库。Reader 打开时沿用 `featured:<ID>` 查找已保存副本。本轮保留这两份静态资源与 Reader 路径，新增一条只读的公共内容分发链路。

| 方案 | 取舍 |
| --- | --- |
| 公共对象存储中的 JSON | 结构简单，仍需另外约定并发发布、版本检查和权限边界。 |
| 逐篇建表并拆分句子、译文和词汇 | 适合高频单篇查询。首轮需要更多接口，还要保证跨表读取处于同一版本。 |
| **单行版本化 JSON 快照** | 选用。一次读取取得文章、配套句集和学习资产。更新通过一个带版本条件的请求生效，适合当前小规模目录。 |

公共内容适用统一公开版权说明。草稿、审稿记录和版权审核原件由 Content Lab 保管。发布快照不含用户、工作区和学习记录。

## 数据与接口

匿名用公开密钥读取项目 Data API 的 `GET /rest/v1/lingoflow_public_content?id=eq.1&select=revision,payload`。响应形状为 `[{ "revision": 1, "payload": { "schemaVersion": 1, "articles": [] } }]`。空数组表示尚无远程版本。每个 `articles` 元素为 `{ article, sentences, assets }`。

| 数据 | 字段和校验 |
| --- | --- |
| `article` | 沿用 [精选目录](featured-content-interface.md) 的字段。正文、署名、版权、主题、难度、时间均需有效。可增加 `tags`，最多 24 个。 |
| `sentences` | 沿用 [练习接口](lingotype-content-interface.md)。每篇 1–100 条，句子 ID 全库唯一，`articleId` 和本组文章 ID 一致。逐句核对正文中的完整原句和所填段、句索引。 |
| `assets` | `articleId`、`contentVersion`、`genre`、`wordCount`、`paragraphTranslations[{paragraphIndex,chinese}]`、`vocabulary[{term,partOfSpeech,meaningZh}]`、`phrases[{expression,meaningZh}]`、`sourceNote`、`references[{title,url,paragraphIndex}]`。可选 `summaryEn` 和词汇、短语的 `context {form,sentence,paragraphIndex,sentenceIndex}` 保留已审校的英文简介及原文语境。译文按正文空行分段顺序一一对应。引用使用 HTTPS，索引从零开始。 |
| 全库版本 | `revision` 随每次成功发布递增。单篇更新时保留 ID，同步递增该篇 `article`、全部 `sentences` 和 `assets` 的 `contentVersion`。相同版本的文章包内容必须一致。 |

工具保留未出现在新批次里的远程内容和原有练习 ID。首次发布可在同一个获批内容包中明确纳入现有内置文章，与新增内容一起写入。如果编辑需要撤下文章、删除题目或更换题目标识，需另行审核，当前发布入口会阻止该操作。远程快照最多 250 篇，工具将发布载荷限定在 2 MiB，客户端将响应限定在 3 MiB。体积接近上限时可再评估目录索引与逐篇载荷。

词汇匹配使用 `vocabulary.term` 和 `sentences[].keywords`。原型函数 `matchPublicVocabulary` 接受原查询词及现有词典返回的词头，例如 `grows` 和 `grow`，返回匹配的文章和句子 ID。本轮只验证这个数据入口。

## 加载、缓存和个人副本

- 页面加载后按需检查发布快照，同一页面合并并发读取。成功后五分钟内复用，失败后等待三十秒再由之后的页面操作触发检查。单次远程读取最多等两秒。
- 完整通过校验且版本可用的快照才进入独立的 `LingoFlowPublicContentCache`。缓存按项目端点分开，保留最近一个有效版本。降级顺序为可用远程版本、最近有效缓存、内置五篇文章及配套题。首次离线打开整个站点仍取决于浏览器中是否已有网页资源。
- 远程新篇与内置目录合并。同 ID 的更高版本作为公共展示版本。进入配套练习时传入目录当前展示版本的句集，浏览期间若服务器更新也不会将新题配给旧正文。内置 18 题仍独立加载。
- 查看、筛选、查阅来源与开始练习走公共读取路径。选择开始阅读仍由现有 Reader 流程按需创建或复用个人副本。公共改版只更新公共展示和配套练习，已有个人正文和阅读位置仍由原有流程管理。

## 本地使用

从项目根目录运行。默认 dry-run 只读磁盘，与当前内置版本比较，结果按 ID 显示 `add`、`update`、`unchanged` 或 `blocked`。

```sh
node scripts/publish-public-content.mjs --bundled --dry-run
node scripts/publish-public-content.mjs ../LingoType/ContentLab/Batch001 --dry-run
node scripts/preview-content-batch.cjs ../LingoType/ContentLab/Batch001 --public-content 4184
```

第一条会验证正式 Batch 001 的五篇文章和 30 道题均无变化。第二条的老送审件可以通过结构校验，但正式 V2 已存在，五篇 V1 均会报告版本倒退并退出。预览模式在 [本机 4184 端口](http://127.0.0.1:4184/) 模拟远程发布读取，并保留正式内置目录。可换用新的本地内容包观察新增条目。模拟服务器只在回环地址提供读取。

发布工具读取 `catalog.json`、`sentences.json`、`learning-assets.json`、`sources-and-rights.txt` 和 `quality-review.txt`。旧格式的目录缺少来源说明或引用时，工具从同版学习资产补齐。审核原件留在本地。学习资产的 `status` 必须由审核人确认后标为 `approved`，脚本才允许执行发布。

## 候选迁移与真实接入

候选迁移新增 `public.lingoflow_public_content`，只允许 ID 为 1 的发布记录。打开 RLS 并显式撤销默认授权，匿名与登录用户只可读取，发布角色可插入和更新。发布密钥为受保护的服务器侧密钥，有项目级权限，应只在发布环境中使用。[Supabase API 密钥说明](https://supabase.com/docs/guides/getting-started/api-keys)

批准后按此顺序接入：

1. 在隔离 Supabase 应用候选迁移，核验实际 Data API、匿名与登录角色权限、密钥、CORS 和并发发布行为。
2. 用隔离环境演练只读计划、发布和访客降级。项目地址通过 `LINGOFLOW_CONTENT_URL` 配置，公开读密钥只在 `LINGOFLOW_CONTENT_READ_KEY` 中提供给 CLI。人工核对目标、文章、版本、版权和摘要值。
3. 获批后在生产执行候选迁移，并在随站公开的 `LingoFlowSupabaseConfig` 中启用 `publicContentEnabled: true`，沿用现有公开项目地址及公开密钥。部署一次支持该适配层的前端，后续仅发布内容即可刷新目录。
4. 将获批的批次原件、dry-run 摘要及返回的发布号归档。若收到超时、冲突或异常回执，先用独立只读计划查明当前状态，再决定是否生成新的发布计划。

```sh
# 比对真实目标当前版本，仍为只读。先在隔离环境执行。
node scripts/publish-public-content.mjs /path/to/approved-batch --remote

# 仅在批准发布后从受保护的本地环境注入 LINGOFLOW_CONTENT_PUBLISH_KEY。
node scripts/publish-public-content.mjs /path/to/approved-batch --apply <dry-run-digest>
```

`--apply` 重新检查目标和快照，摘要绑定内容和审核原件并须匹配；首次使用唯一键插入，后续以刚读到的 `revision` 为更新条件。每次只发送一条发布写入，核对返回的版本及快照。一次发布出现不确定结果时保留证据并停止，交还给只读核验。紧急情况下可关闭前端远程开关回到内置目录。修订已上线的正文应以更高内容版本发布。

Phase 1 使用模拟 HTTP、隔离 Chromium 和本地 PGlite 验证。Phase 2R 在官方本地 Supabase 上验证真实 API、权限、发布与浏览器回退。V0.9.2 的首次正式快照包含正式 Batch 001 和获批 Batch 002，静态兜底仍来自正式 Batch 001。
