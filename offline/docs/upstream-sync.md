# 上游基线与同步说明（L-08 / NFR-08）

## 基线

| 项 | 值 |
|---|---|
| 上游仓库 | [architect9331/MaaPetit](https://github.com/architect9331/MaaPetit)（AGPL-3.0-only） |
| 基线 commit | `87abfcf`（`upstream/main`，v2.7.1-maapetit.35 系列） |
| Fork 仓库 | [Hangjie01/MaaPetit](https://github.com/Hangjie01/MaaPetit)（保留完整 git 历史） |
| 衍生开发分支 | `feature/offline-v1` → 首个发布 tag `offline-v0.1.0` |
| 衍生工程目录 | `offline/`（独立 Vite + React + TS + Tailwind 工程） |
| 基线登记位置 | `offline/scripts/release.config.json`（`upstreamCommit`）、`offline/docs/dependencies.md`、本文件 |

上游基线之外的内容为离线衍生版修改：

1. 去除全部自动化与桌面壳（Tauri / MaaFramework / 任务调度 / 自动摆阵 / 自动读取 / 扫码类能力），改为独立 Web / PWA；
2. 替换图标为本地生成 / 自绘（`LocalItemGlyph`、`public/icons/*`），不再请求远程图标；
3. 语言包裁剪为单语言 zh-CN；补齐本地存储、hash 路由、主题、PWA、导入导出 / 清除、关于与来源说明；
4. 样式按实际使用面裁剪；求解 Worker 与拼音词典懒加载；补齐离线、PWA、依赖体检脚本与测试。

## 同步策略

- **不承诺实时跟随上游**；按季度评估一次是否回合，或在离线版出现阻断性数据错误 / 上游关键数据修正时临时评估。
- 业务纯逻辑（`offline/src/utils/flower*.ts`、`cropPlanting*.ts`、`offline/src/data/`）与上游同名文件保持「可对照」关系，便于用 diff 判断冲突；壳层、存储与合规差异集中在 `offline/src/lib/`、`offline/src/components/shell/`、`offline/src/pages/` 与脚本，不混入业务算法。
- 上游含自动化 / 桌面依赖的文件（`FlowerPlacementPanel`、`workbenchTask`、`store` 等）**永不回合**；`offline/scripts/analyze-closure.mjs` 可在上游更新后重跑闭包，复核 `docs/migration-closure.md`。

## 同步步骤

```bash
cd xingdao-offline
git fetch upstream --tags
# 1. 评估变更：查看基线与 upstream/main 的差异，重点关注
#    client/src/utils/flower*.ts、cropPlanting*.ts、client/src/data/**、handbook 数据与组件
git log --oneline 87abfcf..upstream/main -- client/src/utils client/src/data client/src/components/handbook client/src/components/flower* | head -50

# 2. 仅将确认属于「离线版范围」的改动回合到离线分支（逐文件 cherry-pick / 手工对照），
#    不要合并整个 upstream/main（会带回自动化与桌面依赖）。
# 3. 若上游移动了文件或改了数据结构，先更新闭包清单再迁入：
cd offline && corepack pnpm closure

# 4. 全量校验
corepack pnpm install --frozen-lockfile
corepack pnpm check:deps && corepack pnpm typecheck && corepack pnpm test
corepack pnpm build && corepack pnpm check:offline
corepack pnpm deps:report   # 依赖变化时更新 docs/dependencies.md

# 5. 更新基线登记（release.config.json 的 upstreamCommit、本文件与 README），
#    在 docs/acceptance.md / 新版本记录中说明数据变更，再按发布流程打新 tag。
```

## 冲突处理原则

| 场景 | 处理 |
|---|---|
| 上游修改了业务纯逻辑 / 图鉴数据 | 优先回合，保持函数签名与文件路径不变；用 `pnpm test` 与 `docs/acceptance.md` 用例验证 |
| 上游修改了依赖自动化的组件 | 跳过，不回合；在 `docs/migration-closure.md` 中标记为「不迁」 |
| 上游新增依赖 | 先确认许可与 AGPL-3.0-only 兼容、且不引入网络请求 / 桌面能力，再 `pnpm add` 并执行 `pnpm deps:report` |
| 上游语言包 / 文案更新 | 只抽取 zh-CN 中离线版可达的 key 合入 `src/i18n/locales/zh-CN.ts`，并用 `tests/i18nKeys.test.ts` 校验 |
| 上游数据与游戏版本不一致 | 只收录有社区来源（游戏内截图 / wiki，注明 CC BY-SA 4.0）且可核对的修正；关于页标注「以游戏内为准」 |

## 季度评估记录

| 日期 | 上游 HEAD | 是否有批次回合 | 结论 / 变更 |
|---|---|---|---|
| 2026-12-22 | `87abfcf` | 初始基线 | D1–D5 以该基线完成离线版 v0.1.0 |
