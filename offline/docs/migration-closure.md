# 星岛工坊 Offline · 迁移闭包清单（D1）

- 上游基线：`architect9331/MaaPetit` @ `87abfcfe`（client/）
- 生成方式：`node scripts/analyze-closure.mjs`（静态解析 `@/`、相对路径、`@resource-data/`，并从 `new URL(...)` 补登记求解 Worker）
- 生成时间：2026-12-22 06:54:16 UTC

## 汇总

| 类别 | 文件数 | 原始体积 | 说明 |
|---|---:|---:|---|
| 迁入 keep | 111 | 3486.3 KB | 原样复制（纯逻辑、内嵌数据、纯 UI 组件；i18n / 多语言数据 D4 再裁） |
| 改接 rewire | 11 | 387.4 KB | 保留代码，替换依赖 / 删自动化调用点（D2 执行） |
| 不迁 drop | 14 | 123.7 KB | 自动化、桌面端、后端、远程图标、料理联动 |
| 重写 rewrite | 10 | — | 新写薄壳与本地能力（无上游对应） |

> 闭包总计：132 个被遍历文件（含边界节点）。未列入本表的文件均不在两条入口的 import 链上。

## 入口与改接要点（rewire）

| 文件 | KB | 必须动的位置 | 改接说明 |
|---|---:|---|---|
| `components/FlowerWorkbenchModal.tsx` | 166.0 | L11 `FlowerPlacementPanel`（含自动摆阵）→ 不迁<br>L1016 `useFlowerScan(...)` 自动读取库存数量 → 删除<br>L1566 `<FlowerScanButton />` 扫描按钮 → 删除<br>L2221–2226 `<FlowerPlacementPanel ... />` 及仅为其服务的状态 → 删除<br>L54/L1351 `AlbumControls`（图鉴自动同步）→ 删除<br>L18/L64 `HandbookItemIcon` → `LocalItemGlyph` | 整个工作台改为整页容器 FlowerPage；剥离自动读取 / 自动摆阵 / 图鉴同步 |
| `components/CropWorkbenchModal.tsx` | 106.3 | L3/L323 `useAppStore(gameServer)` → `lib/settings` 本地时区服<br>L44/L324 `accountStateStore.cropMarketWindowInfo` → `lib/marketWindow` 纯函数<br>L18/L471 `AlbumControls`（图鉴自动同步）→ 删除<br>L10/L13 `HandbookItemIcon` + 图标解析 → `LocalItemGlyph`<br>弹窗外壳（DialogFrame / useModalFocusTrap）→ 整页布局 | 整个工作台改为整页容器 CropPage；移除自动同步与全局 store 依赖 |
| `utils/cropPlanting.ts` | 40.6 | 若 `resolveExtraCropLocale` 只服务 zh-TW/ja/ko，可在 D4 删除 `cropPlantingLocales.ts` 的调用分支 | 保留计算逻辑；语言层裁剪到 zh-CN 后需核对多语言分支（D2 逐行确认） |
| `components/ui/TabRail.tsx` | 35.8 | L16 `useAppStore` → `lib/settings`<br>L554 `interfaceMotionEnabled` 读取改为本地设置 | 仅一处依赖 appStore 的动效开关 |
| `components/handbook/CropHandbookDetail.tsx` | 15.1 | L4/L6/L9/L10 删除 cuisineRecipes / recipesForCrop / cuisineOwnedRecipes / cuisineRecordStore 导入<br>L167–L171 删除料理收集状态与加载<br>L177 删除 `recipes = recipesForCrop(...)`<br>L265–L270 删除「可以做的菜」分区 | 删除“可以做的菜”料理联动（Q4 默认） |
| `components/ui/SelectionIndicator.tsx` | 9.1 | L3 `useAppStore` → `lib/settings`<br>L37 `interfaceMotionEnabled` 读取改为本地设置 | 仅一处依赖 appStore 的动效开关 |
| `i18n/index.ts` | 4.9 | 仅注册 `zh-CN`<br>移除 mxu-language 读写与其他语言包；`uiLanguage()` 固定返回 `zh-CN` | 只保留 zh-CN 单语言；去掉 6 语言资源与浏览器语言探测 |
| `utils/handbookGiftTags.ts` | 3.6 | 删除 `CUISINE_RECIPES` 导入与菜品标签分支<br>`神秘菜肴` 与素菜/荤菜/甜点类标签退化为 wiki 清单 + 预览 | 友邻礼物标签的菜品分支依赖料理数据；需改为仅保留本地花 / 鱼 / 赶海与 wiki 清单 |
| `hooks/useSaveWorkbenchProgress.ts` | 2.6 | `localStorage.setItem/getItem` → `lib/storage` 封装<br>保留自定义事件与 storage 跨标签页同步 | 直写 localStorage 的键与 schema 需统一到 `lib/storage`，以支持导入导出 / 清除 |
| `components/handbook/HandbookItemIcon.tsx` | 2.1 | L5–L6 删除 aggregatorIcons / resolveHandbookIcon 导入<br>L38 删除远程 fallback；L45 改为 `<LocalItemGlyph name={name} size={size} />` | 图标来源从远程图片改为本地程序生成 glyph，保留组件 API |
| `utils/handbookCrops.ts` | 1.2 | 删除 `recipesForCrop` 及 cuisineRecipes / handbookCooking 导入<br>保留 `cropDetails` / `dreamcrownNotes` 与 CropDetails 类型 | 只保留作物图鉴数据，去掉料理反查 |

## 不迁清单（drop）

| 文件 | KB | 被谁引用 | 原因 | 处置 |
|---|---:|---|---|---|
| `utils/cuisineRecipes.ts` | 21.1 | `components/handbook/CropHandbookDetail.tsx`, `utils/handbookCrops.ts`, `utils/handbookGiftTags.ts` | 料理菜谱数据与逻辑 | 料理联动整块删除（Q4 默认） |
| `services/albumService.ts` | 20.3 | — | 图鉴自动扫描与同步服务（Tauri invoke + 后端 API） | 不迁 |
| `components/handbook/AlbumControls.tsx` | 17.2 | `components/CropWorkbenchModal.tsx`, `components/FlowerWorkbenchModal.tsx` | 图鉴自动同步 / 扫描面板 UI | 不迁；入口 L18/L471、L54/L1351 删除 |
| `stores/cuisineRecordStore.ts` | 14.5 | `components/handbook/CropHandbookDetail.tsx` | 全局应用状态，深度耦合 Tauri / 后端（appStore、accountStateStore、cuisineRecordStore 等） | 不迁 |
| `stores/accountStateStore.ts` | 9.7 | `components/CropWorkbenchModal.tsx` | 账户状态 + Tauri invoke + 后端；仅 `cropMarketWindowInfo` 被复用 | 提取纯函数到 `lib/marketWindow.ts`，其余不迁 |
| `components/FlowerPlacementPanel.tsx` | 9.6 | `components/FlowerWorkbenchModal.tsx` | 自动化面板（invoke + workbenchTask 自动读取 / 自动摆阵） | 整文件不迁，入口 4 处调用在 D2 删除 |
| `components/aggregator/aggregatorIcons.ts` | 7.7 | `components/handbook/HandbookItemIcon.tsx` | 远程图标 URL 构造与 fallback | 由 LocalItemGlyph 取代 |
| `services/workbenchTask.ts` | 7.3 | — | 桌面工作台任务桥（Tauri 任务调度） | 不迁 |
| `services/cuisineRecordService.ts` | 4.5 | — | 桌面端服务（Tauri invoke / 后端连接 / 自动化任务），离线版不迁 | 不迁 |
| `utils/handbookCooking.ts` | 4.1 | `utils/handbookCrops.ts` | 料理详情数据与反查 | 删除 |
| `utils/cuisineOwnedRecipes.ts` | 2.8 | `components/handbook/CropHandbookDetail.tsx` | 料理多语言 / 菜谱 / 已拥有料理 | 删除 |
| `stores/appStore.ts` | 1.8 | `components/CropWorkbenchModal.tsx`, `components/ui/TabRail.tsx`, `components/ui/SelectionIndicator.tsx` | 全局应用状态（3 处引用） | 不迁；CropModal/TabRail/SelectionIndicator 改接 settings |
| `services/flowerPlacementProgress.ts` | 1.7 | — | 自动摆阵 / 扫描进度上报，依赖 Tauri store | 不迁 |
| `utils/handbookIcons.ts` | 1.5 | `components/handbook/HandbookItemIcon.tsx` | 远程图标路径解析（/api + BWIKI） | 由 LocalItemGlyph 取代 |

## 迁入清单（keep）

| 文件 | KB | 备注 |
|---|---:|---|
| `components/ConfirmDialog.tsx` | 4.9 |  |
| `components/FlowerBreedingChart.tsx` | 17.1 |  |
| `components/FlowerColorChip.tsx` | 1.3 |  |
| `components/flowerGarden.css` | 3.1 |  |
| `components/FlowerInsights.tsx` | 12.7 |  |
| `components/FlowerOptimization.tsx` | 12.7 |  |
| `components/FlowerStock.tsx` | 5.1 |  |
| `components/handbook/CollectIcon.tsx` | 1.4 |  |
| `components/handbook/FlowerHandbookDetail.tsx` | 7.2 |  |
| `components/handbook/HandbookBatchMarkButton.tsx` | 4.8 |  |
| `components/handbook/HandbookUI.tsx` | 13.0 |  |
| `components/handbook/NeighborGiftSelect.tsx` | 2.6 |  |
| `components/ui/DialogFrame.tsx` | 7.9 |  |
| `components/ui/Disclosure.tsx` | 1.6 |  |
| `components/ui/FloatingScroll.css` | 1.3 |  |
| `components/ui/FloatingScroll.tsx` | 3.6 |  |
| `components/ui/Modal.tsx` | 4.4 |  |
| `components/ui/PageFrame.tsx` | 3.7 |  |
| `components/ui/SearchInput.tsx` | 1.7 |  |
| `components/ui/Segmented.tsx` | 4.1 |  |
| `components/ui/SelectDropdown.tsx` | 21.2 |  |
| `components/ui/Slider.tsx` | 3.3 |  |
| `components/ui/StatusBadge.tsx` | 2.0 |  |
| `components/ui/tabRailScroll.ts` | 1.3 |  |
| `components/ui/thumbnail.ts` | 0.5 |  |
| `components/ui/Tooltip.tsx` | 3.1 |  |
| `components/ui/useMenuNavigation.ts` | 1.4 |  |
| `components/ui/WorkbenchModalShell.tsx` | 0.9 |  |
| `data/handbook/albumSetNames.json` | 4.9 | 内嵌数据 |
| `data/handbook/creatures.json` | 179.5 | 内嵌数据 |
| `data/handbook/cropDetails.json` | 12.1 | 内嵌数据 |
| `data/handbook/flowerDetails.json` | 56.5 | 内嵌数据 |
| `data/handbook/locales/en.json` | 53.8 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/locales/ja.json` | 64.0 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/locales/jaDescriptions.json` | 158.3 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/locales/ko.json` | 56.5 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/locales/koDescriptions.json` | 144.7 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/locales/zh-TW.json` | 49.8 | 他语言图鉴名称：D4 裁剪 |
| `data/handbook/neighborGiftTags.json` | 73.4 | 内嵌数据 |
| `data/handbook/neighbors.json` | 32.1 | 内嵌数据 |
| `data/handbook/starsea.json` | 48.9 | 内嵌数据 |
| `data/handbook/viDescriptions.json` | 54.5 | 内嵌数据 |
| `data/handbook/viNames.json` | 60.4 | 内嵌数据 |
| `features/flower-dye/DyeDetail.tsx` | 0.8 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/DyeFlowerIcon.tsx` | 0.9 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/dyeFlowerList.css` | 0.8 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/DyeFlowerList.tsx` | 3.7 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/dyeLookup.ts` | 2.9 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/DyeSwatch.tsx` | 0.9 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/flowerDyeMatrix.css` | 3.4 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/FlowerDyeMatrix.tsx` | 9.1 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/flowerHairDye.json` | 6.3 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/FlowerHairDye.tsx` | 8.6 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/index.tsx` | 1.5 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/useDyeDisclosure.tsx` | 1.6 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `features/flower-dye/useDyeFrames.ts` | 3.4 | 染花（发色）功能，依赖 flowerHybrid 与 HandbookUI |
| `hooks/useFlowerSolver.ts` | 5.0 |  |
| `i18n/locales/chrome/en-US.ts` | 20.9 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/chrome/ja-JP.ts` | 24.4 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/chrome/ko-KR.ts` | 23.6 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/chrome/vi-VN.ts` | 24.0 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/chrome/zh-CN.ts` | 21.1 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/chrome/zh-TW.ts` | 21.1 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/en-US.ts` | 236.6 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/ja-JP.ts` | 288.1 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/ko-KR.ts` | 271.6 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/en-US.ts` | 20.7 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/ja-JP.ts` | 25.2 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/ko-KR.ts` | 23.4 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/vi-VN.ts` | 21.5 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/zh-CN.ts` | 20.2 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/notifications/zh-TW.ts` | 20.0 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/vi-VN.ts` | 264.0 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/zh-CN.ts` | 232.8 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `i18n/locales/zh-TW.ts` | 233.6 | 语言包：D4 仅保留 zh-CN 裁剪子集 |
| `services/flowerSolverWorker.ts` | 5.1 | 排阵求解 Worker（Web Worker，非自动化） |
| `utils/controlMotion.ts` | 3.2 |  |
| `utils/cropPlantingData.ts` | 52.7 |  |
| `utils/cropPlantingLocales.ts` | 16.4 |  |
| `utils/dialogMotion.ts` | 7.5 |  |
| `utils/fishRarity.ts` | 9.8 |  |
| `utils/flowerAnneal.ts` | 14.8 |  |
| `utils/flowerBoard.ts` | 7.0 |  |
| `utils/flowerCandidates.ts` | 10.7 |  |
| `utils/flowerExact.ts` | 11.9 |  |
| `utils/flowerGardenView.ts` | 1.0 |  |
| `utils/flowerHybrid.ts` | 128.1 |  |
| `utils/flowerIncremental.ts` | 8.6 |  |
| `utils/flowerJournal.ts` | 8.2 |  |
| `utils/flowerLabels.ts` | 10.8 |  |
| `utils/flowerNeighborhood.ts` | 2.9 |  |
| `utils/flowerPatterns.ts` | 6.7 |  |
| `utils/flowerPlan.ts` | 9.9 |  |
| `utils/flowerRepair.ts` | 4.3 |  |
| `utils/flowerRowBound.ts` | 5.0 |  |
| `utils/flowerSearch.ts` | 15.5 |  |
| `utils/flowerSolver.ts` | 11.7 |  |
| `utils/flowerTimeBudget.ts` | 1.1 |  |
| `utils/flowerYield.ts` | 36.9 |  |
| `utils/handbook.ts` | 8.5 |  |
| `utils/handbookCreatures.ts` | 9.1 |  |
| `utils/handbookFlowers.ts` | 4.7 |  |
| `utils/handbookNeighborGifts.ts` | 2.2 |  |
| `utils/handbookNeighbors.ts` | 1.9 |  |
| `utils/handbookStarsea.ts` | 3.3 |  |
| `utils/interfaceMotion.ts` | 9.0 |  |
| `utils/neighborGifts.ts` | 1.9 |  |
| `utils/pinyinSearch.ts` | 5.2 |  |
| `utils/tabBarWheelScroll.ts` | 5.0 |  |
| `utils/textTooltip.ts` | 4.9 |  |
| `workers/flowerSolver.worker.ts` | 1.6 | 排阵求解 Worker（Web Worker，非自动化） |

## 重写清单（rewrite，新文件）

| 新文件 | 职责 | 计划阶段 |
|---|---|---|
| `src/lib/storage.ts` | 统一 localStorage 前缀、schemaVersion、读写 / 配额异常降级 / 导出导入 / 清除 | D2 |
| `src/lib/settings.ts` | 本地设置（时区服默认 cn、主题、动效开关），zustand 实现，替代 appStore 的局部字段 | D2 |
| `src/lib/marketWindow.ts` | 纯函数：本地时间 + 时区服 → 当前菜市时段 / 下一时段 / 倒计时（从 accountStateStore 抽出） | D2 |
| `src/components/LocalItemGlyph.tsx` | 名称哈希 → 稳定色相 + 缩写文字的内联 SVG，替代远程图标 | D2 |
| `src/lib/router.ts` | hash ↔ 页面 / 页签双向映射，未知路由回退；从弹窗状态改为路由状态 | D3 |
| `src/pages/CropPage.tsx` | 承接 CropWorkbenchModal 的整页容器（移动端底部导航 / 页签） | D3 |
| `src/pages/FlowerPage.tsx` | 承接 FlowerWorkbenchModal 的整页容器 | D3 |
| `src/App.tsx + src/main.tsx` | 应用壳：导航、懒加载、页脚、Service Worker 注册、错误边界 | D1 骨架 / D3 成形 |
| `src/pages/AboutPage.tsx` | 版本、AGPL 许可、来源声明、数据管理（导入 / 导出 / 清除） | D4 |
| `src/sw.ts（或 vite-plugin-pwa）` | 预缓存、更新提示、离线回退 | D4 |

## 闭包内第三方依赖

| 包 | 出现次数（文件级 import 次数） | 处置 |
|---|---:|---|
| `react` | 35 | 保留（离线工程已装或 D2 补装） |
| `clsx` | 22 | 保留（离线工程已装或 D2 补装） |
| `react-i18next` | 19 | 保留（离线工程已装或 D2 补装） |
| `lucide-react` | 14 | 保留（离线工程已装或 D2 补装） |
| `react-dom` | 4 | 保留（离线工程已装或 D2 补装） |
| `i18next` | 1 | 保留（离线工程已装或 D2 补装） |
| `sonner` | 1 | 保留（离线工程已装或 D2 补装） |
| `@floating-ui/dom` | 1 | 保留（离线工程已装或 D2 补装） |
| `pinyin-pro` | 1 | 保留（离线工程已装或 D2 补装） |
| `@radix-ui/react-tooltip` | 1 | 保留（离线工程已装或 D2 补装） |

> 说明：`@tauri-apps/*`、`zustand`、`dompurify` 等只出现在「不迁」的 store / service 内，不进入离线工程；`sonner` 仅由 `HandbookBatchMarkButton` 动态 import，D2 补装或替换；D2 完成后 `check:offline` 会再次核对最终依赖。

## D1 实际落盘（离线工程 `offline/`）

- 工程骨架：Vite 7 + React 19 + TS 5.8（strict + noUnusedLocals）+ Tailwind 4，别名 `@ -> src`。
- D1 已迁入：`utils/flower*.ts` 18 个、`cropPlanting*.ts` 3 个、`handbook.ts / handbookFlowers.ts / handbookStarsea.ts / handbookNeighbors.ts / handbookCreatures.ts / pinyinSearch.ts / fishRarity.ts / neighborGifts.ts`、`features/flower-dye/dyeLookup.ts` + json、`i18n/**`、`data/handbook/**`；18 个纯逻辑测试文件。
- D1 未迁入（D2 做）：UI 组件（`components/**`）、UI 动效工具、`services/flowerSolverWorker.ts` + `workers/flowerSolver.worker.ts`、`hooks/useFlowerSolver.ts`、`hooks/useSaveWorkbenchProgress.ts`、`utils/handbookGiftTags.ts` 等改接文件。
- D1 验证：`pnpm test` 18 文件 / 191 用例通过；`pnpm build`（tsc --noEmit + vite build）通过。
