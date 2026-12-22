/**
 * 构建期注入的应用元信息（FR-09）。
 * 版本取自 package.json；上游基线与源码入口集中在 scripts/release.config.json。
 */
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));
const release = JSON.parse(readFileSync(new URL('./release.config.json', import.meta.url), 'utf-8'));

export const APP_VERSION = pkg.version;
export const UPSTREAM_COMMIT = release.upstreamCommit;
export const SOURCE_URL = release.sourceUrl;

/** 生成 Vite `define` 映射；构建时间在每次启动时生成。 */
export function appDefines(buildTime = new Date().toISOString()) {
  return {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __BUILD_TIME__: JSON.stringify(buildTime),
    __UPSTREAM_COMMIT__: JSON.stringify(UPSTREAM_COMMIT),
    __SOURCE_URL__: JSON.stringify(SOURCE_URL),
  };
}
