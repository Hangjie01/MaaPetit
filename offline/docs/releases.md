# 发布记录（tag ↔ 线上版本）

发布约定：每个线上版本必须对应一个公开 tag；关于页与页脚的「对应源码」链接固定指向该 tag；回滚通过重新部署旧 tag 完成，不改写已发布 tag。部署步骤与缓存策略见 [`deploy.md`](deploy.md)。

## 版本映射表

| 版本 | Tag | 线上地址 | 部署方式 | 发布日期 | 状态 |
|---|---|---|---|---|---|
| 0.1.0 | `offline-v0.1.0` | https://hangjie01.github.io/MaaPetit/ | GitHub Pages（`.github/workflows/offline-pages.yml`，tag 触发） | 2026-12-22 | 首次发布 |

## v0.1.0（2026-12-22）

- 上游基线：`architect9331/MaaPetit` @ `87abfcf`（v2.7.1-maapetit.35 系列）
- 范围：D1–D5 全部交付 —— 独立离线工程、去自动化与本地改接、应用壳 / hash 路由 / 主题、PWA manifest 与自绘图标、Service Worker 预缓存与更新提示、关于页与数据管理（JSON 导出 / 导入 / 清除）、Issue 模板、CSS 裁剪、依赖体检、验收与文档。
- 校验结果：`pnpm typecheck` ✅ · `pnpm test` 31 文件 / 286 用例 ✅ · `pnpm check:deps` ✅ · `pnpm build` ✅（SW 预缓存 18 文件 1829.3 KB ≤ 3 MB）· `pnpm check:offline` 155 文件 0 命中 ✅ · 无头浏览器 86 项验收检查全过、0 报错、0 外发请求。
- 验收单：[`acceptance.md`](acceptance.md)；走查：[`d3-walkthrough.md`](d3-walkthrough.md)、[`d4-walkthrough.md`](d4-walkthrough.md)；依赖：[`dependencies.md`](dependencies.md)。
- 源码入口：https://github.com/Hangjie01/MaaPetit/tree/offline-v0.1.0
- 许可全文：https://github.com/Hangjie01/MaaPetit/blob/offline-v0.1.0/LICENSE
- 回滚目标：无（首个版本）。

## 部署流水线

- 工作流：`.github/workflows/offline-pages.yml`
- 触发：推送 `offline-v*` tag（或手动 `workflow_dispatch`）
- 流程：`pnpm install --frozen-lockfile` → `check:deps` → `typecheck` → `test` → `build` → `check:offline` → 上传 `offline/dist` → 部署 GitHub Pages
- 线上复核记录：见文末「部署复核」。

## 部署复核

- 待 tag 推送与工作流完成后补录（运行 ID、完成时间、线上 HTTP / SW / 离线 / 源码链接校验结果）。
