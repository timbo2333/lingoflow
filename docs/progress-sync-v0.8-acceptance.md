# LingoFlow V0.8 阅读进度云同步验收

三项核心流程已在真实 Chrome 中通过验收。范围为专用测试账号和测试文章《A Quiet Day in the City》。V0.8 尚未正式发布。

## Reader 被动滚动保护 — PASS

打开文章、打开及关闭阅读显示面板，再返回文章列表。全程没有主动滚动。前后对比确认 Resume、Furthest、Fence、Desired、Attempt 均无非预期变化。

## 跨浏览器云端恢复 — PASS

在独立 Chrome 访客窗口中，恢复前目标文章没有本地 Resume，Furthest 为初始 0%，Desired 和 Attempt 均不存在。

打开文章后，本地 Resume 恢复到 13.97%，`paragraphIndex` 为 2，恢复来源为云端 revision 6。Fence 与恢复来源一致，Furthest 保持初始值，Desired 和 Attempt 均无新增。本次网络观察未捕获 Progress Push。

## 主动阅读自动上传 — PASS

2026-11-23，用户在真实 Chrome 的文章正文中主动向下滚动一次。

| 证据 | 验收结果 |
| --- | --- |
| 本地阅读位置 | Resume 从 13.97% 更新至 66.03%，`paragraphIndex` 从 2 更新至 10，Fence 版本从 1 增至 2 |
| 本地结算 | Attempt 为 `succeeded`，Desired 无未完成动作 |
| 网络 | 捕获 1 条实际 Progress Push，HTTP 200，结果为 `applied`。另有 1 条 CORS 预检 |
| 独立云端查询 | revision 从 6 增至 7，最终为 66.03%，`paragraphIndex` 为 10，与本地一致 |
| 测试收尾 | 已暂停同步，四个 Progress 开关均为 OFF。未观察到额外 Push 或冲突 |

`paragraphIndex` 使用从零开始的换行索引，沿用现有 Reader 的编号。

## 已知限制

- 验收仅覆盖专用测试账号和指定文章。Progress Sync 仍处于内部试用阶段，普通账号尚未开放。
- 早前 revision 6 的具体写入来源仍未完全追溯。
- 离线及重连、长期使用、多设备并发和账号重新绑定尚未完成充分的真实场景验证。
