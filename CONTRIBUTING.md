# 参与贡献（星岛工坊 Offline）

本仓库是 [architect9331/MaaPetit](https://github.com/architect9331/MaaPetit) 的 fork，在 `offline/` 目录维护离线衍生版「星岛工坊 Offline」。上游桌面端代码仍保留在仓库其他目录用于对照与署名，**本文件的流程针对 `offline/`**。

## 先读这几条边界

- 只做**离线规划与计算**（作物 · 堆肥、花朵杂交）；**不接受**任何自动操作游戏、读取内存 / 存档、外挂、远程接口、云同步、账号或商业化相关改动。
- 不请求任何在线接口、远程字体、远程图片或第三方脚本；新能力必须离线可用，数据只存本机 `localStorage`（`xingdao:` 命名空间）。
- 不搬运游戏素材、官方 Logo 或 BWIKI 图片；新增图标请自绘或程序生成。
- 整体许可为 **AGPL-3.0-only**；新增依赖须为 MIT / ISC / Apache-2.0 等兼容许可，且不引入桌面 / 自动化依赖。改动前请阅读 [`NOTICE`](NOTICE) 与 [`offline/docs/upstream-sync.md`](offline/docs/upstream-sync.md)。

## 反馈渠道

优先使用仓库的 Issue 模板（纯外链，不产生运行时请求）：

- 数据纠错：`.github/ISSUE_TEMPLATE/offline_data_correction.yml`
- 功能建议：`.github/ISSUE_TEMPLATE/offline_feature_request.yml`
- 离线 / 安装 / 更新问题：`.github/ISSUE_TEMPLATE/offline_pwa_issue.yml`

数据纠错请尽量附可核对来源（游戏内截图、版本号或 wiki 页面）；离线问题请说明浏览器、设备型号与是否能在断网后复现。

## 本地开发

```bash
cd offline
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

提交前请确保以下检查全部通过（与 CI / 发布流水线一致）：

```bash
corepack pnpm check:deps
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm check:offline
```

- 修改依赖后运行 `corepack pnpm deps:report` 并提交更新后的 `docs/dependencies.md`。
- 修改 UI 交互后请补充或更新 `offline/tests/` 测试，并在 PR 描述中写明桌面 1366 / 移动 375 的自测结果；涉及离线 / 缓存的改动请附断网验证结果。
- 不手工修改 `offline/src/data/` 中内嵌数据以外的构建产物（`dist/` 不入库）；不手改 `dist/sw.js`（由构建脚本生成）。

## 代码约定

- 业务纯逻辑（`src/utils/flower*.ts`、`cropPlanting*.ts`、`src/data/`）保持与上游同名文件可对照，尽量不重写算法；壳层、存储、路由、PWA、合规集中在 `src/lib/`、`src/components/shell/`、`src/pages/` 与 `scripts/`。
- 用户可见文案只使用简体中文（`src/i18n/locales/zh-CN.ts`），新增 key 需通过 `tests/i18nKeys.test.ts`。
- 任何网络 API（`fetch(`、`XMLHttpRequest`、`WebSocket` 等）都会被 `pnpm check:offline` 拦截；外链仅允许作为普通 `<a href>` 且域名在白名单内。
- 保持 `strict`、`noUnusedLocals`、`noUnusedParameters` 下零报错，不通过放宽配置绕过类型问题。

## 上游同步

基线为 `architect9331/MaaPetit` @ `87abfcf`。上游迭代较快，本项目按季度评估是否回合，**不合并上游自动化 / 桌面端改动**。同步步骤、冲突处理与季度评估表见 [`offline/docs/upstream-sync.md`](offline/docs/upstream-sync.md)。

## 发布

发布由维护者执行：确认检查全过后在发布提交上打 `offline-v*` tag 并推送，触发 `.github/workflows/offline-pages.yml` 部署到 GitHub Pages；同时更新 [`offline/docs/releases.md`](offline/docs/releases.md) 与 [`offline/docs/acceptance.md`](offline/docs/acceptance.md)。不要改写已发布的 tag。
