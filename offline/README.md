# 星岛工坊 Offline

面向《星布谷地》玩家的**纯离线**规划工具站：作物图鉴与堆肥配比、焕彩果王与保底、今日菜市收益，花朵图鉴、配方反查与双约束排阵求解。

- 纯静态 **Web / PWA**：首次打开后可断网使用，可安装到主屏 / 桌面。
- **不连接游戏、不读取内存或存档、不模拟操作、不修改客户端**；所有库存 / 进度由你手动填写。
- **零外发请求**：无账号、无 Cookie、无遥测、无第三方脚本、无远程字体 / 图片；数据只存本机 `localStorage`（`xingdao:` 命名空间），可一键导出 / 导入 JSON 或清除。
- 非官方工具，与米哈游及《星布谷地》开发、发行方无关联或授权关系；不使用官方 Logo / 美术。

> 本项目衍生自 [architect9331/MaaPetit](https://github.com/architect9331/MaaPetit)（commit `87abfcf`），主要修改为去除自动化与桌面依赖、改为独立 Web / PWA、替换图标与语言包；保留上游版权与作者署名。整个仓库（含离线衍生版）以 **AGPL-3.0-only** 发布，见根目录 [`LICENSE`](../LICENSE) 与 [`NOTICE`](../NOTICE)。

## 功能范围

| 模块 | 内容 |
|---|---|
| 作物 · 堆肥 | 153 种作物图鉴（搜索 / 拼音 / 收集筛选 / 详情）、17 种作物 × 4 种焕彩果王诱变条件与 5 档保底表、肥料桶 N-P-K 配比与凑档、今日菜市收益与多时区服倒计时 |
| 花朵杂交 | 14 花系花色图鉴、手头数量与收集标记、多代繁育路线、双约束排阵计算器（Worker 求解 / 手动微调 / 诊断 / 期望与概率分布） |
| 应用壳 | 桌面顶栏 / 移动底部 Tab、hash 深链（`#/crop/{handbook,radiant,fertilizer,market}`、`#/flower/{recipes,solver}`、`#/about`）、亮 / 暗 / 跟随系统主题、精简 zh-CN 语言包 |
| 离线与数据 | `manifest.webmanifest` + 自绘图标、Service Worker 预缓存（18 文件，未压缩 1.79 MB）、新版本底部轻提示不强制刷新、关于页 JSON 导出 / 导入（合并 / 覆盖）/ 清除 |

**不在范围内**：任何自动化 / 外挂 / 读取游戏能力、联网行情、云同步、账号、料理 / 钓鱼 / 相册等上游其他模块、商业化。详见需求文档 `星岛工坊Offline_需求文档.html`（仓库外评审稿）与 `docs/migration-closure.md`。

## 快速开始

需要 Node ≥ 24 与 pnpm 10（`corepack enable` 即可，版本由 `packageManager` 固定）。

```bash
cd offline
corepack pnpm install --frozen-lockfile
corepack pnpm dev          # 本地开发 http://localhost:5179
corepack pnpm build        # 类型检查 + 构建 + 生成 dist/sw.js
corepack pnpm preview      # 预览构建产物（默认 4179 端口）
```

常用校验：

```bash
corepack pnpm typecheck    # tsc --noEmit（strict + noUnusedLocals/Parameters）
corepack pnpm test         # Vitest：31 文件 / 286 用例
corepack pnpm check:deps   # 依赖体检 + 许可兼容（G-04 / L-07）
corepack pnpm check:offline# 离线闸门：自动化残留 / 网络 API / 外链（G-03）
corepack pnpm deps:report  # 重新生成 docs/dependencies.md
```

## 目录结构

```
offline/
├─ public/                 # manifest.webmanifest、_headers（Cloudflare Pages）、icons/ 自绘图标
├─ src/
│  ├─ main.tsx / App.tsx   # 入口、SW 注册、壳、hash 路由与懒加载
│  ├─ pages/               # CropPage / FlowerPage / AboutPage
│  ├─ components/          # 工作台组件（上游迁入）、LocalItemGlyph、壳与关于页组件
│  ├─ lib/                 # storage / settings / marketWindow / router / theme / pwa / backup / appInfo
│  ├─ hooks/               # useHashRoute / useTheme / usePwaUpdate / usePinyinEngine 等
│  ├─ i18n/                # 单语言 zh-CN 裁剪包
│  ├─ utils/               # 迁入的纯逻辑（18 个 flower*.ts、cropPlanting*.ts、flowerText 等）
│  ├─ data/                # 内嵌图鉴数据与花色名索引
│  ├─ workers/             # 求解 Worker 入口
│  ├─ index.css            # 主题 token 与基础层
│  └─ styles/maapetit.css  # 上游设计系统类（按使用面裁剪）
├─ scripts/                # check-offline / check-deps / generate-sw / sw-generator / build-info / release.config
├─ tests/                  # 31 个测试文件（纯逻辑、存储、路由、PWA、SW 生成器等）
├─ docs/                   # 走查记录、验收单、部署说明、发布记录、依赖清单、上游同步、迁移闭包
├─ index.html
├─ package.json / pnpm-lock.yaml / vite.config.ts / vitest.config.ts / tsconfig.json
```

## 数据与隐私

- 所有数据随包发布：主要来自上游 MaaPetit 内嵌图鉴数据（AGPL-3.0-only），部分标签与说明整理自公开社区资料与 BWIKI（CC BY-SA 4.0）。**仅作规划参考，以游戏内为准。**
- 本地数据统一存放在 `xingdao:` 前缀下（`maapetit-*`、`settings-v1`、`last-tool-v1`）；备份格式为 `{ format: 'xingdao-offline-backup', schemaVersion: 1, exportedAt, entries }`，上限 5MB，导入失败回滚不破坏现有数据。
- 应用图标全部自绘 / 程序生成；不搬运游戏素材或 BWIKI 图片，不解析游戏文件。

## 部署、发布与回滚

- 访问地址与版本映射见 [`docs/releases.md`](docs/releases.md)。
- 部署步骤、缓存头与子路径说明见 [`docs/deploy.md`](docs/deploy.md)。
- 发布流水线（`.github/workflows/offline-pages.yml`）：推送 `offline-v*` tag → `pnpm install --frozen-lockfile` → `check:deps` → `typecheck` → `test` → `build` → `check:offline` → 部署 `offline/dist` 到 GitHub Pages。
- 回滚：重新部署上一个 `offline-v*` tag 的构建产物即可（`sw.js` 版本随内容变化，页面会提示更新）；发布记录写入 `docs/releases.md`。

## 上游同步与基线

- 基线：`upstream/main` @ `87abfcf`（v2.7.1-maapetit.35 系列），记录于 `scripts/release.config.json` 与 `docs/upstream-sync.md`。
- 业务文件遵循「最小改写迁移」：算法与图鉴数据从上游迁入；差异集中在 `src/lib/`、壳层、样式裁剪与依赖接缝。
- 上游迭代较快，本项目**按季度评估是否回合**，不承诺实时跟随；同步步骤与冲突处理见 [`docs/upstream-sync.md`](docs/upstream-sync.md)。
- 合规与协作说明见根目录 [`CONTRIBUTING.md`](../CONTRIBUTING.md)、[`NOTICE`](../NOTICE)。

## 文档索引

| 文档 | 内容 |
|---|---|
| [`docs/acceptance.md`](docs/acceptance.md) | D5 验收单：12 条手工回归、G-01 ~ G-08、L-01 ~ L-08、预算与已知限制 |
| [`docs/releases.md`](docs/releases.md) | 版本 ↔ tag ↔ 线上地址对应关系与回滚记录 |
| [`docs/deploy.md`](docs/deploy.md) | GitHub Pages / Cloudflare Pages 部署与缓存策略 |
| [`docs/dependencies.md`](docs/dependencies.md) | 依赖清单与许可（`pnpm deps:report` 生成） |
| [`docs/upstream-sync.md`](docs/upstream-sync.md) | 上游基线、同步步骤与季度评估表 |
| [`docs/d3-walkthrough.md`](docs/d3-walkthrough.md) / [`docs/d4-walkthrough.md`](docs/d4-walkthrough.md) | D3 壳与交互、D4 离线与数据阶段的走查与体积报告 |
| [`docs/migration-closure.md`](docs/migration-closure.md) | 迁移闭包清单（迁入 / 改接 / 重写 / 不迁） |

## 许可

AGPL-3.0-only。完整许可见根目录 [`LICENSE`](../LICENSE)。依据 AGPL-3.0 第 13 条，线上版本对应的完整源码在关于页与页脚「对应源码」中指向当前版本 tag。

上游版权归 [architect9331/MaaPetit](https://github.com/architect9331/MaaPetit) 及其贡献者所有；保留上游版权与署名。若发现数据或内容问题，欢迎通过 [GitHub Issues](https://github.com/Hangjie01/MaaPetit/issues/new/choose) 选择对应模板反馈。
