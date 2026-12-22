/**
 * 构建期注入的应用元信息（FR-09 / L-03）。
 * 数值来自 vite.config.ts 的 define；测试环境由 vitest.config.ts 注入同一组常量。
 */
export const APP_NAME = '星岛工坊 Offline';

export const APP_VERSION: string = __APP_VERSION__;
export const BUILD_TIME: string = __BUILD_TIME__;
export const UPSTREAM_COMMIT: string = __UPSTREAM_COMMIT__;
export const SOURCE_URL: string = __SOURCE_URL__;

/** 上游仓库（只作为文本链接展示，不参与任何运行时请求）。 */
export const UPSTREAM_REPO_URL = 'https://github.com/architect9331/MaaPetit';
/** 衍生仓库（对应源码入口）。 */
export const SOURCE_REPO_URL = 'https://github.com/Hangjie01/MaaPetit';
export const LICENSE_ID = 'AGPL-3.0-only';
export const LICENSE_URL = `${SOURCE_URL.replace(/\/tree\/.*$/, '')}/blob/${SOURCE_URL.replace(/^.*\/tree\//, '')}/LICENSE`;

/** 内嵌数据版本号：跟随项目版本，数据随包发布。 */
export const DATA_VERSION = APP_VERSION;

export function formatBuildTime(iso: string = BUILD_TIME): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}
