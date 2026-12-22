# 部署说明（GitHub Pages / Cloudflare Pages）

星岛工坊 Offline 是**纯静态站点**：`vite build` 输出 `offline/dist/`，`base: './'` + hash 路由，不依赖服务端重写或任何后端。
本文记录两种推荐托管方式、缓存头、子路径与回滚；发布记录见 [`releases.md`](releases.md)。

## 构建产物

`pnpm build` 生成 `offline/dist/`（约 1.83 MB 未压缩，全部被 Service Worker 预缓存）：

```
dist/
├─ index.html
├─ manifest.webmanifest
├─ sw.js                  # 由 scripts/generate-sw.mjs 按内容哈希生成
├─ _headers               # 仅供 Cloudflare Pages（GitHub Pages 忽略）
├─ assets/*.js|*.css      # 带内容哈希
└─ icons/*                # 自绘图标
```

> 每次构建都会注入构建时间（`scripts/build-info.mjs`），资产哈希与 `sw.js` 版本随之变化；发布必须从固定 tag 构建，保证「线上版本 ↔ tag」一一对应。

## 方式一：GitHub Pages（当前默认，自动部署）

仓库包含 [`.github/workflows/offline-pages.yml`](../../.github/workflows/offline-pages.yml)：

- 触发：推送 `offline-v*` tag（或手动 `workflow_dispatch`）。
- 步骤：`pnpm install --frozen-lockfile` → `pnpm check:deps` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm check:offline` → 上传 `offline/dist` 为 Pages artifact → 部署。
- 首次启用：仓库 **Settings → Pages → Build and deployment → Source 选择 GitHub Actions**（或执行一次
  `gh api -X POST repos/Hangjie01/MaaPetit/pages -f build_type=workflow`）。
- 地址：`https://hangjie01.github.io/MaaPetit/`（子路径部署，`base: './'` 与 SW 的 `document.baseURI` 解析已适配）。
- **缓存限制**：GitHub Pages 不支持自定义响应头，`_headers` 会被忽略；`index.html` / `sw.js` 默认缓存约 10 分钟。Service Worker 每次导航都会向服务器校验 `sw.js`（浏览器对 SW 脚本默认绕过 HTTP 缓存），因此更新通常仍在一分钟内被检测到并提示刷新。如需要更严格的 `no-cache` 头，请改用 Cloudflare Pages。

部署后可这样确认：

```bash
curl -I https://hangjie01.github.io/MaaPetit/
curl -s https://hangjie01.github.io/MaaPetit/ | head
curl -sI https://hangjie01.github.io/MaaPetit/sw.js
```

## 方式二：Cloudflare Pages（可自定义缓存头，国内可达性通常更好）

- 连接仓库 `Hangjie01/MaaPetit`，生产分支选 `main` 或指定 tag 的部署流程。
- 根目录：仓库根；构建命令：`corepack enable && cd offline && pnpm install --frozen-lockfile && pnpm build`；输出目录：`offline/dist`。
- 环境变量：`NODE_VERSION=24`（或 `24.13.0`）。
- 缓存头：`offline/public/_headers` 会随构建复制到 `dist/_headers`（不进入 SW 预缓存），策略为：
  - `assets/*`（带哈希）：`public, max-age=31536000, immutable`
  - `icons/*`：`public, max-age=604800`
  - `/`、`/index.html`、`/sw.js`、`/manifest.webmanifest`：`public, max-age=0, must-revalidate`
- 根路径部署；若放在子路径，需相应调整 `_headers` 中的路径前缀（应用本身已支持子路径）。

也可以用 Wrangler 手动上传某个 tag 的构建产物：

```bash
cd offline && pnpm install --frozen-lockfile && pnpm build
npx wrangler pages deploy dist --project-name xingdao-offline
```

## 发布步骤（与需求文档 8.5 一致）

```bash
# 1. 确认 tag 对应提交全部校验通过
cd offline
corepack pnpm install --frozen-lockfile
corepack pnpm check:deps && corepack pnpm typecheck && corepack pnpm test
corepack pnpm build && corepack pnpm check:offline

# 2. 打 tag 并推送（触发部署流水线）
cd ..
git tag -a offline-v0.1.0 -m "星岛工坊 Offline v0.1.0"
git push origin offline-v0.1.0
# 也可手动触发：gh workflow run offline-pages.yml --ref offline-v0.1.0

# 3. 查看运行结果并在 docs/releases.md 记录（tag ↔ 线上地址）
gh run list -R Hangjie01/MaaPetit --workflow offline-pages.yml -L 3
```

Tag 命名约定：`offline-v<major>.<minor>.<patch>`（与上游 `v*` tag 区分，互不覆盖）。

## 回滚

1. 找到上一个可用 tag（`docs/releases.md`）。
2. 重新运行部署流水线并指定该 tag 构建：`gh workflow run offline-pages.yml --ref offline-v0.1.0-prev`，或按 Cloudflare Pages 的 tag 部署流程回滚。
3. 回滚后 `sw.js` 内容随之回到旧版本；已打开页面会在下次更新检查时提示「有新版本，点击刷新」，用户确认后清理新缓存并接管旧版本。

> 不要通过改写已发布 tag 的方式「回滚」：AGPL 源码对应关系与用户缓存版本都会失去一致性。应发布新 patch 版本或重新部署旧 tag。

## 常见问题

- **子路径白屏 / 图标 404**：确认通过 `base: './'` 构建，且访问地址以 `/` 结尾；不要手工把 `index.html` 里的相对路径改成绝对路径。
- **更新提示不出现**：确认站点通过 HTTPS（或 `localhost`）访问、首次加载已等待 SW 接管；新版本 `sw.js` 字节必须变化（任何构建产物变化都会改变版本哈希）。
- **`_headers` 不生效**：GitHub Pages 不支持响应头，属预期；改用 Cloudflare Pages。
- **Service Worker 不可用**（隐私模式 / 旧浏览器）：页面自动降级为普通网页，所有功能可用，仅失去离线能力。
