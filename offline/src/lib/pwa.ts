/** PWA / Service Worker 的纯配置辅助（FR-30 / FR-31 / FR-33）。 */

export const SW_FILENAME = 'sw.js';
export const SW_SKIP_WAITING = 'SKIP_WAITING';
export const UPDATE_READY_COPY = '有新版本，点击刷新';
export const UPDATE_DISMISS_LABEL = '忽略本次更新';

/**
 * 相对 document.baseURI 解析 SW 地址与作用域，适配 `base: './'` 的子路径部署。
 * 例如站点挂在 /xingdao/ 下时，sw 解析为 /xingdao/sw.js，scope 为 /xingdao/。
 */
export function resolveServiceWorkerUrls(baseUri: string): { url: string; scope: string } {
  return {
    url: new URL(SW_FILENAME, baseUri).href,
    scope: new URL('./', baseUri).href,
  };
}

export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}
