# 发布记录（tag ↔ 线上版本）

发布约定：每个线上版本必须对应一个公开 tag；关于页与页脚的「对应源码」链接固定指向该 tag；回滚通过重新部署旧 tag 完成，不改写已发布 tag。部署步骤与缓存策略见 [`deploy.md`](deploy.md)。

## 版本映射表

| 版本 | Tag | 线上地址 | 部署方式 | 发布日期 | 状态 |
|---|---|---|---|---|---|
| 0.1.0 | `offline-v0.1.0` | https://hangjie01.github.io/MaaPetit/ | GitHub Pages（`.github/workflows/offline-pages.yml`；首次通过 `workflow_dispatch --ref offline-v0.1.0` 触发） | 2026-12-22 | 已上线（线上复核 14/14 ✅） |
| 0.1.1 | `offline-v0.1.1` | https://hangjie01.github.io/MaaPetit/ | GitHub Pages（`.github/workflows/offline-pages.yml`，推送 tag 自动触发） | 2026-12-22 | 已上线（修复真机反馈；线上复核 16/16 ✅） |

## v0.1.0（2026-12-22）

- 上游基线：`architect9331/MaaPetit` @ `87abfcf`（v2.7.1-maapetit.35 系列）
- 范围：D1–D5 全部交付 —— 独立离线工程、去自动化与本地改接、应用壳 / hash 路由 / 主题、PWA manifest 与自绘图标、Service Worker 预缓存与更新提示、关于页与数据管理（JSON 导出 / 导入 / 清除）、Issue 模板、CSS 裁剪、依赖体检、验收与文档。
- 校验结果：`pnpm typecheck` ✅ · `pnpm test` 31 文件 / 286 用例 ✅ · `pnpm check:deps` ✅ · `pnpm build` ✅（SW 预缓存 18 文件 1829.3 KB ≤ 3 MB）· `pnpm check:offline` 155 文件 0 命中 ✅ · 无头浏览器 86 项验收检查全过、0 报错、0 外发请求。
- 验收单：[`acceptance.md`](acceptance.md)；走查：[`d3-walkthrough.md`](d3-walkthrough.md)、[`d4-walkthrough.md`](d4-walkthrough.md)；依赖：[`dependencies.md`](dependencies.md)。
- 源码入口：https://github.com/Hangjie01/MaaPetit/tree/offline-v0.1.0
- 许可全文：https://github.com/Hangjie01/MaaPetit/blob/offline-v0.1.0/LICENSE
- 回滚目标：无（首个版本）。

## v0.1.1（2026-12-22）

- 上游基线：`architect9331/MaaPetit` @ `87abfcf`（同 v0.1.0）
- 修复（真机走查反馈）：双约束排阵计算器的障碍标记原先依赖左键标记 / 右键取消，触屏无法取消障碍；现改为「涂抹障碍」工具下屏幕点击标记障碍、再次点击取消标记（拖动按起始格统一标记或取消），不再依赖左右键；手动摆花工具行为保持不变（点击 / 拖动落花、右键或空位橡皮擦除），长按不再触发额外切换。
- 实现：新增 `src/utils/flowerCellEdit.ts`（纯函数 `applyCustomGardenEdit`）与 `tests/flowerCellEdit.test.ts`（6 条）；`FlowerWorkbenchModal.tsx` 画布事件改接；`zh-CN.ts` 更新 `paintHintObstacle` / `obstacleCellTooltip` 文案。
- 校验结果：`pnpm check:deps` ✅ · `pnpm typecheck` ✅ · `pnpm test` 32 文件 / 292 用例 ✅ · `pnpm build` ✅（SW 预缓存 18 文件 1829.9 KB ≤ 3 MB）· `pnpm check:offline` 156 文件 0 命中 ✅ · Playwright 桌面 + 390px 触屏 17/17 通过（点击标记、再点取消并恢复原花位、右键不改变格子、拖动连续标记 / 取消、手动摆花点障碍不覆盖且右键仍可擦除、触屏轻点标记 / 取消、无溢出、0 报错、0 外发）。
- 源码入口：https://github.com/Hangjie01/MaaPetit/tree/offline-v0.1.1
- 许可全文：https://github.com/Hangjie01/MaaPetit/blob/offline-v0.1.1/LICENSE
- 回滚目标：`offline-v0.1.0`（重新部署旧 tag）。

## 部署流水线

- 工作流：`.github/workflows/offline-pages.yml`
- 触发：推送 `offline-v*` tag（或手动 `workflow_dispatch`）
- 流程：`pnpm install --frozen-lockfile` → `check:deps` → `typecheck` → `test` → `build` → `check:offline` → 上传 `offline/dist` → 部署 GitHub Pages
- 线上复核记录：见文末「部署复核」。

## 部署复核（v0.1.0，2026-12-22）

- **Tag / 提交**：`offline-v0.1.0`（annotated tag `4973ba53…`）→ 提交 `627a0ae889db88b4028b31b0a3cbd2e8b30bfb47`。
- **Pages 设置**：Source = GitHub Actions（`build_type: workflow`）；`https_enforced: true`。
- **触发方式**：首次发布使用 `gh workflow run offline-pages.yml --ref offline-v0.1.0` 手动触发。首次运行 `51015159964` 的构建作业通过，但部署作业被 `github-pages` 环境的默认分支保护拒绝（`Tag "offline-v0.1.0" is not allowed to deploy to github-pages due to environment protection rules`）；已在环境 `github-pages` 的部署分支策略中新增 `offline-v*`（tag），重跑成功。后续推送 `offline-v*` tag 可直接触发同一流水线。
- **成功运行**：run [`51015441409`](https://github.com/Hangjie01/MaaPetit/actions/runs/51015441409) —— 构建作业通过（`pnpm install --frozen-lockfile`、`check:deps`、`typecheck`、`test` 31 文件/286 用例、`build`、`check:offline`），部署作业通过（GitHub Pages）。线上 `sw.js` 版本 `xingdao-precache-dac56202977c`。
- **默认分支补充**：为让流水线与 Issue 模板在默认分支生效，`main` 上新增两个仅含配置的提交：`e46fc035`（`.github/workflows/offline-pages.yml`）、`ba138574`（离线版 3 个 Issue 模板）；两者内容与 `offline-v0.1.0` 中同名文件一致，不改动上游代码。同时为 fork 开启 Issues（此前 fork 默认关闭，`issues/new/choose` 为 404）。
- **线上复核**（Playwright Chromium，`docs/online-check.json`，14/14 通过）：
  - `https://hangjie01.github.io/MaaPetit/`、`sw.js`、`manifest.webmanifest`、`icons/icon-192.png` 均 HTTP 200；
  - 落地 `#/crop/handbook`；SW 作用域 `https://hangjie01.github.io/MaaPetit/`，脚本 `…/MaaPetit/sw.js`，缓存 `xingdao-precache-dac56202977c`；
  - `manifest` 相对路径解析为 `/MaaPetit/manifest.webmanifest`（`display: standalone`、`start_url: ./`、4 个图标）；`apple-touch-icon` 解析为 `/MaaPetit/icons/icon-192.png`；
  - 关于页 `v0.1.0 / 87abfcf / AGPL-3.0-only / 米哈游 / BWIKI` 可见；「对应源码入口」指向 `https://github.com/Hangjie01/MaaPetit/tree/offline-v0.1.0`、「许可全文」指向 `https://github.com/Hangjie01/MaaPetit/blob/offline-v0.1.0/LICENSE`，两者 HTTP 200；
  - 子路径下断网硬刷新 `/` 及 `#/crop/radiant|fertilizer|market`、`#/flower/recipes|solver`、`#/about` 全部可用，断网「深度优化」正常输出诊断；控制台 0 错误；
  - 移动端 375px 无横向溢出、底部双 Tab 正常（`position: static`）。
- **已知限制**：GitHub Pages 不支持自定义缓存头（`_headers` 被忽略）；`sw.js` 的更新检查仍会在导航时绕过 HTTP 缓存校验，必要时可切换 Cloudflare Pages（见 `deploy.md`）。

## 部署复核（v0.1.1，2026-12-22）

- **Tag / 提交**：`offline-v0.1.1`（annotated tag `ca8290b6…`）→ 提交 `49c5fc490f2db7658f0c89a5bced532b2caca779`。
- **触发方式**：推送 `offline-v0.1.1` tag 自动触发（`push`，无需手动 dispatch）。
- **成功运行**：run [`51042739378`](https://github.com/Hangjie01/MaaPetit/actions/runs/51042739378) —— 构建作业（`pnpm install --frozen-lockfile` → `check:deps` → `typecheck` → `test` 32 文件 / 292 用例 → `build` → `check:offline`）与部署作业（GitHub Pages）均成功。线上 `sw.js` 版本 `xingdao-precache-05b35804fcab`。
- **线上复核**（Playwright Chromium，`docs/online-check.json`，**16/16 通过**）：
  - 首页 / `sw.js` / `manifest.webmanifest` / 图标均 HTTP 200；落地 `#/crop/handbook`；SW 作用域与脚本均为 `/MaaPetit/` 子路径；
  - 关于页与页脚显示 `v0.1.1`；「对应源码」「许可全文」指向 `offline-v0.1.1` 且 HTTP 200；
  - **障碍点击切换（新增）**：桌面点击 A1 标记为 `A1 障碍`、再点恢复 `A1 粉月季 ×2 +0`；移动端 375px 触屏轻点同样可标记 / 取消；
  - 子路径断网硬刷新根路径与 6 个路由可用、断网求解正常、0 控制台错误；移动端无横向溢出、底部双 Tab 正常。
- **已知限制**：同 v0.1.0（GitHub Pages 不支持 `_headers` 自定义缓存头）。
