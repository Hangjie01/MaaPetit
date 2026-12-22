# D4 断网走查与体积报告 · 离线与数据

- 日期：2026-12-22
- 范围：PWA manifest 与应用图标、Service Worker 预缓存与更新提示、关于页数据管理（导出 / 导入 / 清除）、关于与来源页补全、Issue 模板、CSS 裁剪、性能预算核对
- 环境：`pnpm build` 后 `pnpm preview`（127.0.0.1:4179），Chromium 无头实测（Playwright）
- 对照需求：FR-07、FR-08、FR-09、FR-30、FR-31、FR-33、FR-34、FR-36、FR-37、NFR-04、NFR-06、L-03、L-04

## 1. 本轮交付

| 模块 | 文件 | 说明 |
|---|---|---|
| 安装清单 | `public/manifest.webmanifest`、`index.html` | `id / start_url / scope` 均为相对路径 `./`，`display: standalone`，`theme_color: #2563eb`，`background_color: #f8f8f8`；补齐 `theme-color`、`apple-touch-icon`、`application-name`、`description`、`lang="zh-CN"` |
| 应用图标（自绘） | `public/icons/icon.svg`、`icon-192.png`、`icon-512.png`、`icon-maskable-192.png`、`icon-maskable-512.png` | 蓝渐变圆角底 + 白色双叶 + 黄色节点；maskable 安全区缩至 0.74；不使用官方美术 |
| SW 生成器 | `scripts/sw-generator.mjs`、`scripts/generate-sw.mjs` | 构建后扫描 `dist/` 全部静态文件生成预缓存清单与内容哈希版本号，写入 `dist/sw.js`；超 3MB 直接令构建失败；`pnpm sw` 可单独重跑 |
| SW 注册与更新提示 | `src/lib/pwa.ts`、`src/hooks/usePwaUpdate.ts`、`src/components/shell/PwaUpdateBanner.tsx` | 仅生产构建注册；相对 `document.baseURI` 解析，兼容子路径部署；新 SW 安装后进入 waiting，底部轻提示「有新版本，点击刷新」，不自动刷新；可关闭忽略本次更新；注册失败静默降级为普通网页 |
| 数据管理 | `src/lib/backup.ts`、`src/components/about/DataManagementCard.tsx` | 本机数据摘要（项数 / 体积 / 可读名称）、导出 JSON 下载、导入校验 + 合并 / 覆盖二选一、清除二次确认；操作后短暂提示并刷新使各页面重新初始化 |
| 关于页补全 | `src/pages/AboutPage.tsx` | 免责声明明确「与米哈游及《星布谷地》开发、发行方无关联」；许可全文、对应源码、反馈入口、数据来源与版本号、「以游戏内为准」齐备 |
| 反馈模板 | `.github/ISSUE_TEMPLATE/offline_data_correction.yml`、`offline_feature_request.yml`、`offline_pwa_issue.yml` | 数据纠错 / 功能建议 / 离线安装更新问题；纯外链，不产生运行时请求 |
| CSS 裁剪 | `src/index.css`、`src/styles/maapetit.css` | 依据构建产物实际出现的类名裁剪未使用样式与 keyframes，保留动态类（`mp-status-*`、`is-*` 等） |

## 2. Service Worker 策略（FR-31 / FR-33 / NFR-06）

- **预缓存**：构建后自动收集 `dist/` 全部 18 个文件（HTML、JS / CSS chunk、求解 Worker、拼音词典、manifest、5 个图标，排除 `sw.js` 自身），当前未压缩合计 **1829.3 KB（1.79 MB）**，低于 3 MB 预算。清单在构建时生成，无需手改。
- **版本号**：对全部预缓存文件的相对路径 + 内容做 SHA-256，取前 12 位，缓存名 `xingdao-precache-<version>`；任一产物变化（含构建注入时间）都会产生新版本。
- **安装与激活**：`install` 一次性 `cache.addAll`（`cache: 'reload'` 绕过 HTTP 缓存）；`activate` 清理旧前缀缓存并 `clients.claim()`。`skipWaiting()` 仅在收到页面消息 `{ type: 'SKIP_WAITING' }` 时触发。
- **请求处理**：仅处理同源 GET；导航请求优先返回缓存的 `index.html`（`ignoreVary: true`，避免 `Vary` 导致刷新白屏），其余按 URL 匹配缓存（忽略查询串）；未命中返回 504 文本，绝不访问网络。产物中无 `fetch(`、无 `importScripts`、无远程地址。
- **更新提示**：页面加载时注册 SW；`updatefound` 的新 worker 进入 `installed` 且已有 controller 时显示底部提示（首次安装不提示）；点击「有新版本，点击刷新」发送 `SKIP_WAITING`，待 `controllerchange` 后刷新（2.5 秒兜底）；点 × 则本次会话继续使用旧版本。页面重新可见且距上次检查超过 30 分钟时调用 `registration.update()`，离线失败静默忽略。提示为非模态 `role="status"`，不打断求解。

## 3. 数据管理（FR-07 / FR-08）

- **备份格式**：`{ format: 'xingdao-offline-backup', schemaVersion: 1, exportedAt, entries }`，仅包含 `xingdao:` 命名空间下的键（去掉前缀存入 `entries`），不影响其他站点 / 应用的同源数据。
- **导出**：文件名 `xingdao-offline-backup-YYYYMMDD-HHmm.json`（本地时间），内容带 2 空格缩进便于查看与版本管理；无数据时允许导出空备份并给出提示。
- **导入**：文件上限 5MB；依次校验 JSON 可解析、`format`、`schemaVersion`、`entries` 为非空字符串映射；失败给出具体原因且不触碰现有数据；通过后在确认弹窗展示数据项数、导出时间与「合并导入 / 覆盖导入」说明。合并只写入备份中出现的键，覆盖先清空命名空间再写入；写入中途失败整体回滚。
- **清除**：`清除本机数据` 弹出二次确认（写明不可撤销）→ 仅清空 `xingdao:` 前缀 → 回到初始态；无数据时按钮禁用。
- **联动刷新**：导入 / 清除成功后 350ms 自动刷新，确保库存、设置、图鉴等状态从新数据重新初始化。

浏览器实测（Chromium，`#/about`）：

| 步骤 | 结果 |
|---|---|
| 预置 `xingdao:maapetit-flower-inventory-v1`、`xingdao:settings-v1` 与非命名空间键 `unrelated-app-key` 后刷新 | 卡片显示「已保存 2 项数据，约 85 B，包含：花朵库存、界面设置」 |
| 点击「导出备份」 | 下载 `xingdao-offline-backup-20261222-1549.json`，`format` 正确，`entries` 恰为两个业务键 |
| 点击「清除本机数据」 | 出现二次确认；确认后 `xingdao:` 键全部消失，`unrelated-app-key` 仍为 `keep`；卡片提示无数据，清除按钮禁用 |
| 选择刚导出的文件导入 | 弹出导入确认（含合并 / 覆盖）；点「合并导入」后刷新，两项数据原样恢复，卡片重新显示 2 项 |
| 页面报错 | 0 |

单元测试另覆盖：超 5MB、读取异常、非法 JSON、合并 / 覆盖 / 失败回滚、格式化与文件名等（见 `tests/backup.test.ts`、`tests/storage.test.ts`）。

## 4. CSS 裁剪与体积

裁剪方式：构建产物类名静态分析 → 保留实际出现的类、状态类与动态前缀类 → 人工复核 keyframes 与上游变量；重建后走查布局。

| 文件 | 裁剪前 | 裁剪后 | 变化 |
|---|---|---|---|
| `src/index.css` | 32.7 KB（32,699 B） | 3.7 KB（3,740 B） | −88.6% |
| `src/styles/maapetit.css` | 84.5 KB（84,507 B） | 28.1 KB（28,102 B） | −66.7% |

构建产物 CSS（Vite 构建器报告）：

| 产物 | raw | gzip | 说明 |
|---|---|---|---|
| `index-*.css` | 90.01 KB | 16.41 KB | 主体为 Tailwind 工具类与基础层 |
| `FlowerPage-*.css` | 6.25 KB | 1.88 KB | 裁剪后的 `maapetit.css` 片段 |
| `usePinyinEngine-*.css` | 1.08 KB | 0.47 KB | 懒加载分包样式 |
| **合计** | **97.3 KB** | **18.8 KB** | D3 为 152.0 KB / 27.7 KB → raw −36%，gzip −32%；gzip 预算 ≤ 60 KB ✅ |

## 5. 性能预算核对（最终构建，gzip 为 `gzip -9` 实测）

| 产物 | raw | gzip | 预算对照 |
|---|---|---|---|
| 首屏 `index-*.js` | 364.7 KB | 118.9 KB | ≤ 350 KB（gzip）✅ |
| 作物工具 `CropPage-*.js` + 共享 `usePinyinEngine-*.js` | 130.7 + 118.6 KB | 36.6 + 41.4 KB = 78.0 KB | 合计 ≤ 120 KB ✅（D3 口径 ≈ 82.4 KB） |
| 花朵工具 `FlowerPage-*.js` + 共享壳层 | 562.9 + 118.6 KB | 144.7 + 41.4 KB = 186.1 KB | 合计 ≤ 220 KB ✅ |
| 求解 Worker | 71.1 KB | 26.9 KB | ≤ 250 KB ✅ |
| 拼音词典 `esm-*.js`（空闲懒加载） | 306.4 KB | 138.3 KB | 不随首屏 / 工具初始 chunk 加载 |
| CSS 合计 | 97.3 KB | 18.8 KB | ≤ 60 KB ✅ |
| 关于页 `AboutPage-*.js` | 14.0 KB | 5.5 KB | 懒加载 |
| 确认弹窗 `ConfirmDialog-*.js` | 5.0 KB | 2.2 KB | 懒加载 |
| `index.html` / `manifest.webmanifest` / `sw.js` | 1.2 / 1.0 / 2.4 KB | 0.7 / 0.5 / 1.2 KB | — |
| SW 预缓存合计（18 文件，未压缩） | 1829.3 KB（1.79 MB） | — | ≤ 3 MB ✅（NFR-06） |

说明：`scripts/build-info.mjs` 在构建时注入构建时间，因此每次重新构建产物文件名哈希与体积会有约 1–2% 的浮动，属预期行为；上表为本次最终构建实测值。

## 6. 断网与更新实测（Chromium 无头）

### 6.1 断网可用（用例 08 的 D4 部分）

流程：联网首访 `/` → 等待 SW 接管 → 记录缓存键 → 浏览器上下文切为 offline → 依次整页刷新全部 8 个路由。

| 路由 | 离线整页刷新结果 | 横向溢出 |
|---|---|---|
| `/`（回退 `#/crop/handbook`） | 正常渲染，页签与图鉴卡片可见 | 无 |
| `#/crop/handbook` | 正常 | 无 |
| `#/crop/radiant` | 正常（阵型 / 焕彩果王内容） | 无 |
| `#/crop/fertilizer` | 正常（肥料桶） | 无 |
| `#/crop/market` | 正常（今日菜市） | 无 |
| `#/flower/recipes` | 正常（花朵图鉴） | 无 |
| `#/flower/solver` | 正常（双约束排阵计算器） | 无 |
| `#/about` | 正常（含数据管理卡片） | 无 |

- 离线状态下在 `#/flower/solver` 点击「深度优化」：点击成功，页面保持渲染，求解 Worker 从预缓存加载运行，无报错。
- 全程控制台错误 0；外发请求 0（离线前后均无任何非同源请求）。
- 缓存键示例：`xingdao-precache-c10ed330cbc3`。

### 6.2 更新提示闭环

流程：旧版本已接管页面并记录 `window.__d4Marker = 1` → 修改 `dist/index.html` 并重跑 `node scripts/generate-sw.mjs` 生成新版本 → 触发 `registration.update()`。

| 检查项 | 结果 |
|---|---|
| 底部提示出现 | 是，文案「有新版本，点击刷新」，非模态、位于底部居中 |
| 提示出现时是否自动刷新 | 否（`__d4Marker` 仍为 1，页面未被强制刷新） |
| 点击提示后的刷新 | 是（页面整页重载，`__d4Marker` 被清除） |
| 刷新后加载到新 HTML | 是（新版本才有的 `<meta name="d4-update-test">` 出现） |
| 缓存切换 | 旧 `xingdao-precache-<旧>` 被删除，仅保留新版本缓存 |
| 刷新后提示状态 | 消失（不重复弹出） |
| 页面报错 | 0 |

### 6.3 已知取舍

- 更新检测依赖页面重新可见（30 分钟节流）或浏览器自身的 SW 更新检查，不是秒级推送；离线状态下的 `update()` 失败会被静默忽略。
- 在旧版本页面点刷新前发送的 `SKIP_WAITING` 消息，新版本首次安装（无旧 controller）时不会弹出提示，符合「首次安装不打扰」。
- 底部提示固定定位，页面内容较短时会覆盖页脚一角，属轻提示预期形态，点击刷新或关闭后即消失。

## 7. 自动化验证

| 项目 | 结果 |
|---|---|
| `pnpm typecheck` | 通过 |
| `pnpm test` | **31 文件 / 286 用例全部通过**（新增 `backup.test.ts`、`pwa.test.ts`、`swGenerator.test.ts`，共 18 条） |
| `pnpm build` | 通过；`sw.js 已生成：版本 c10ed330cbc3 · 预缓存 18 个文件 · 1829.3 KB（未压缩）` |
| `pnpm check:offline` | 通过：扫描 `src/`、`index.html`、`dist/` 共 155 个文件、0 命中 |
| 浏览器走查 | 断网 8 路由 + 离线求解、导出 / 清除 / 导入闭环、SW 更新提示均通过；0 控制台错误、0 外发请求 |

新增单测覆盖点：

- `backup.test.ts`：数据项名称映射、字节 / 体积格式化、摘要汇总、序列化与文件名、时间格式化、文件读取的超限 / 异常 / 非法 / 正常路径、无浏览器环境下载降级。
- `pwa.test.ts`：根路径与子路径（`base: './'`）下 SW 地址与 scope 解析、文案与协议常量、无 `navigator` 时的安全降级。
- `swGenerator.test.ts`：产物扫描（递归 / 排序 / 跳过隐藏文件与 `sw.js`）、内容哈希稳定与变更敏感、预缓存总量与 3MB 预算、SW 文本约束（仅消息触发 `skipWaiting`、导航回退 `ignoreVary`、无 `fetch(` / 远程地址 / `importScripts`）、写入与空目录 / 缺失目录报错。

## 8. 遗留与 D5 计划

- D5 手工回归 12 条（桌面 Chrome + 手机 iOS Safari / Android Chrome 真机），重点补真机安装到主屏、离线打开与更新提示。
- 部署说明与上线：静态托管需保证 `sw.js` / `index.html` 不被长期强缓存（建议 `Cache-Control: no-cache`），并确保支持子路径部署；tag 与部署版本一一对应。
- 打 tag 后把关于页与页脚的「对应源码」由 `feature/offline-v1` 分支固定到该 tag（`scripts/release.config.json` 一处修改）。
- 更新 README / NOTICE、发布记录与验收记录归档；用户完成 GitHub 登录后再推送分支与 tag（当前未 push）。
