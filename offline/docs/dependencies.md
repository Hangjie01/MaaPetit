# 依赖清单与许可（L-07 / G-04）

> 本文件由 `pnpm deps:report`（`scripts/check-deps.mjs --write`）生成，随仓库提交；
> 升级依赖后请重新生成并一并提交。星岛工坊 Offline 整体以 **AGPL-3.0-only** 发布（见根目录 `LICENSE`）。

## 体检结论

| 项目 | 结果 |
|---|---|
| 运行时依赖 | 11 个 |
| 开发依赖 | 8 个 |
| 已移除的桌面 / 字体依赖（`@tauri-apps/*`、`@fontsource*` 等） | 0 处命中（期望 0） |
| 许可兼容性 | 全部兼容 ✅ |
| 体检脚本退出状态 | 通过 |

## 运行时依赖（dependencies）

| 包 | 声明版本 | 安装版本 | 许可 | 状态 |
|---|---|---|---|---|
| `@floating-ui/dom` | 1.7.5 | 1.7.5 | MIT | ✅ |
| `@radix-ui/react-tooltip` | ^1.5.1 | 1.5.1 | MIT | ✅ |
| `clsx` | ^2.1.1 | 2.1.1 | MIT | ✅ |
| `i18next` | ^25.7.4 | 25.10.10 | MIT | ✅ |
| `lucide-react` | ^0.562.0 | 0.562.0 | ISC | ✅ |
| `pinyin-pro` | ^3.29.5 | 3.29.5 | MIT | ✅ |
| `react` | ^19.1.0 | 19.3.1 | MIT | ✅ |
| `react-dom` | ^19.1.0 | 19.3.1 | MIT | ✅ |
| `react-i18next` | ^16.5.3 | 16.6.6 | MIT | ✅ |
| `sonner` | ^2.0.8 | 2.0.8 | MIT | ✅ |
| `zustand` | ^5.1.1 | 5.1.1 | MIT | ✅ |

## 开发依赖（devDependencies）

| 包 | 声明版本 | 安装版本 | 许可 | 状态 |
|---|---|---|---|---|
| `@tailwindcss/vite` | ^4.1.18 | 4.3.5 | MIT | ✅ |
| `@types/react` | ^19.1.8 | 19.3.4 | MIT | ✅ |
| `@types/react-dom` | ^19.1.6 | 19.3.0 | MIT | ✅ |
| `@vitejs/plugin-react` | ^4.6.0 | 4.7.0 | MIT | ✅ |
| `tailwindcss` | ^4.1.18 | 4.3.5 | MIT | ✅ |
| `typescript` | ~5.8.3 | 5.8.3 | Apache-2.0 | ✅ |
| `vite` | ^7.0.4 | 7.3.8 | MIT | ✅ |
| `vitest` | 5.1.2 | 5.1.2 | MIT | ✅ |

## 说明

- 本清单只列直接依赖；传递依赖的许可见 `pnpm-lock.yaml` 及各包目录。
- 已移除：`@tauri-apps/*`（桌面壳 / 自动化通道）、`@fontsource-variable/*`（改系统字体栈）、
  MaaPetit 桌面端其余模块依赖（闭包分析见 `docs/migration-closure.md`）。
- 构建与发布流水线在部署前运行 `pnpm check:deps`（同 `pnpm check:offline`、`pnpm test`、`pnpm build`）。
- 本清单不构成法律意见；新增依赖前请先确认许可与 AGPL-3.0-only 兼容。
