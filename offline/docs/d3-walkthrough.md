# D3 手工走查记录（初版）· 壳与交互

- 日期：2026-12-22
- 范围：两个整页容器、双工具导航（桌面顶栏 / 移动底部 Tab）、hash 路由、主题、页脚、关于页基础版
- 环境：`pnpm build` 后 `pnpm preview`（127.0.0.1:4179），Chromium 无头走查
- 视口：桌面 1366×900；移动 375×812（DPR 2，触屏模拟）

## 1. 本轮交付

| 模块 | 文件 | 说明 |
|---|---|---|
| hash 路由 | `src/lib/router.ts`、`src/hooks/useHashRoute.ts` | 合法路由 `#/crop/{handbook,radiant,fertilizer,market}`、`#/flower/{recipes,solver}`、`#/about`；未知 / 空 hash 回退上次使用的工具（`xingdao:last-tool-v1`），首访进作物图鉴 |
| 主题 | `src/lib/theme.ts`、`src/hooks/useTheme.ts`、`src/components/shell/ThemeToggle.tsx` | 亮 / 暗 / 跟随系统三态，写入上游 CSS 变量；首屏绘制前同步应用，系统模式跟随 `prefers-color-scheme` |
| 应用壳 | `src/App.tsx`、`src/components/shell/AppHeader.tsx`、`AppFooter.tsx`、`MobileTabBar.tsx`、`PageLoading.tsx` | 桌面顶部导航 + 品牌区 + 主题切换 + 关于入口；移动底部双 Tab；页脚常驻版本 / 源码 / 许可证 / 非官方声明 |
| 整页容器 | `src/pages/CropPage.tsx`、`FlowerPage.tsx` | 直接复用上游 `variant="page"` 页面模式；新增 `initialTab` / `onTabChange` 仅用于 hash 路由同步，不改业务逻辑 |
| 关于页（基础） | `src/pages/AboutPage.tsx` | 免责声明、开源署名与对应源码、数据来源、版本信息、反馈入口；导入导出 / 清除 / 来源细则在 D4 补齐 |
| 构建注入 | `scripts/build-info.mjs`、`scripts/release.config.json`、`src/lib/appInfo.ts` | 版本取 `package.json`，构建时间 / 上游基线 / 源码地址由 Vite `define` 注入 |
| 样式 | `src/index.css`、`src/styles/maapetit.css` | 接入上游主题 token 与设计系统类（去掉字体包与 Tauri 相关注释）；后续 D4 继续按使用面裁剪 |

路由与页面状态对应：

| hash | 页面 | 上游组件页签 |
|---|---|---|
| `#/crop/handbook` | 作物 · 堆肥 | `handbook` 作物图鉴 |
| `#/crop/radiant` | 作物 · 堆肥 | `radiant` 阵型与焕彩果王 |
| `#/crop/fertilizer` | 作物 · 堆肥 | `fertilizer` 肥料桶 N-P-K |
| `#/crop/market` | 作物 · 堆肥 | `market` 今日菜市收益 |
| `#/flower/recipes` | 花朵杂交 | `recipes` 花朵图鉴 |
| `#/flower/solver` | 花朵杂交 | `simulator` 双约束排阵计算器（染发速查无独立路由，保持当前 hash） |
| `#/about` | 关于 | — |

## 2. 桌面走查（1366×900）

| 步骤 | 操作 | 结果 |
|---|---|---|
| 1 | 打开 `/`（空 hash） | 落地 `#/crop/handbook`，标题「作物 · 堆肥 · 星岛工坊 Offline」，作物图鉴卡片加载正常 |
| 2 | 点击「阵型与焕彩果王」页签 | hash → `#/crop/radiant`，17 种作物 / 4 种诱变条件 / 保底表渲染正常 |
| 3 | 点击「肥料桶 N-P-K」 | hash → `#/crop/fertilizer`，目标肥料 / 档位 / 预计产出正常 |
| 4 | 点击「今日菜市收益」 | hash → `#/crop/market`，时段「早市/午市/晚市」、倒计时、时区服下拉（默认「国服 · UTC+8」）正常 |
| 5 | 刷新页面 | 仍停留 `#/crop/market`，页签不变 |
| 6 | 顶栏切到「花朵杂交」 | hash → `#/flower/recipes`，14 花系与配方卡片正常；无「自动 / 读取 / 扫描」按钮或文案 |
| 7 | 点击「双约束排阵计算器」 | hash → `#/flower/solver`，网格与诊断渲染；点击「深度优化」求解 Worker 正常返回，无控制台报错 |
| 8 | 刷新排阵页 | 仍停留 `#/flower/solver`，仍为排阵页签 |
| 9 | 点击「关于」 | hash → `#/about`，关于页卡片与页脚外链可见（外链仅为普通 `<a>`） |
| 10 | 连点主题按钮切到暗色 | `<html class="dark">`，背景 / 文字 / 边框变量切到暗色预设；刷新后仍为暗色（`xingdao:settings-v1`） |
| 11 | 回到作物图鉴 | 暗色主题在工具页生效，布局无错位 |
| 12 | 拼音搜索「huanggua」 | 空闲加载本地拼音词典后命中「黄瓜」，无网络请求 |

## 3. 移动端走查（375×812）

| 页面 | 横向溢出（scrollWidth/innerWidth） | 观察 |
|---|---|---|
| 作物图鉴 | 375 / 375 | 页签折叠为「… +2」菜单；搜索 / 筛选纵排；底部双 Tab 固定于文档流底部不遮挡内容 |
| 果王 / 肥料桶 / 菜市 | 375 / 375 | 卡片单列排布，时区服下拉可展开 |
| 花朵图鉴 / 排阵 | 375 / 375 | 页签折叠；网格区在容器内滚动，页面不横向撑破 |
| 关于 | 375 / 375 | 页脚单行紧凑显示四项要素；底部 Tab 可见 |

模拟点击底部 Tab 可在「作物 · 堆肥 / 花朵杂交」间切换并更新 hash。

## 4. 自动化验证

| 项目 | 结果 |
|---|---|
| `pnpm typecheck` | 通过 |
| `pnpm test` | 28 文件 / 268 用例全部通过（新增 router / theme / appInfo 测试） |
| `pnpm build` | 通过 |
| `pnpm check:offline` | 通过：扫描 146 个文件、0 命中 |
| 浏览器控制台 | 0 error / 0 warning |
| 外发请求 | 0（15 个请求全部来自 `127.0.0.1:4179` 自身资源） |

## 5. 当前构建体积（D4 预算核对输入，gzip 为构建器输出）

| 产物 | raw | gzip | 预算对照 |
|---|---|---|---|
| 首屏 `index-*.js` | 367.8 KB | 121.1 KB | ≤ 350 KB（gzip）✅ |
| 作物工具 `CropPage-*.js` | 133.8 KB | 38.4 KB | 含共享壳层 `usePinyinEngine-*.js`（43.95 KB gzip）合计 ≈ 82.4 KB gzip ✅ |
| 花朵工具 `FlowerPage-*.js` | 576.4 KB | 150.9 KB | 加共享壳层合计 ≈ 194.9 KB gzip ✅（≤ 220 KB） |
| 求解 Worker | 72.8 KB | 27.0 KB | ≤ 250 KB ✅ |
| 拼音词典 `esm-*.js`（空闲懒加载） | 313.8 KB | 143.1 KB | 不随首屏 / 工具初始 chunk 加载；仅在空闲时按需载入 |
| CSS | 152.0 KB | 27.7 KB | gzip ≤ 60 KB ✅；raw 偏大，D4 继续按使用面裁剪 |

说明：共享壳层 chunk 命名来自 Rollup 自动分包（以首个共享模块命名），实际承载 UI 基座 / handbook 工具等公共模块。已把多语言图鉴包裁掉，并把作物侧对花色大模块的依赖改成 2.4 KB 的轻量花色名索引；拼音词典改为空闲懒加载。

> D4 已按实际使用类名裁剪 CSS 并复核预算：CSS 由 152.0 KB / 27.7 KB gzip 降至 97.3 KB / 18.8 KB gzip（gzip −32%），见 `docs/d4-walkthrough.md` 第 4–5 节。

## 6. 遗留与 D4 计划

> 以下 D4 项已在 D4 完成并实测，见 `docs/d4-walkthrough.md`；仅剩 tag 固定源码链接与真机走查留待 D5。

- 安装为 PWA、Service Worker 预缓存与更新提示（FR-30 / FR-31 / FR-33）尚未实现；断网用例 08 留待 D4。
- 关于页数据管理（导出 / 导入 / 清除，FR-07 / FR-08）尚未实现。
- CSS raw 体积偏大，D4 按实际使用类名裁剪 `maapetit.css` / `index.css`。
- 页脚「对应源码 / 许可证」当前指向 `feature/offline-v1` 分支；D5 打 tag 后改为固定 tag 链接（`scripts/release.config.json` 一处修改）。
- 手工真机（iOS Safari / Android Chrome）走查留待 D5 验收。
