/**
 * Service Worker 生成器（D4 / FR-31 / NFR-06）。
 *
 * - 构建结束后扫描 dist/ 全部静态产物，生成预缓存清单与基于内容的版本号；
 * - 输出纯静态的 sw.js：安装时一次性预缓存；激活时清理旧缓存；
 * - 更新策略：新 SW 安装完成后进入 waiting，只有页面发送 SKIP_WAITING 才接管，
 *   因此不会在用户不知情时强制刷新（FR-33）；
 * - 运行时只读缓存、不做任何跨域或远程请求（NFR-04 / FR-31）。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const SW_FILENAME = 'sw.js';
export const CACHE_PREFIX = 'xingdao-precache-';
export const PRECACHE_BUDGET_BYTES = 3 * 1024 * 1024;

/** 递归收集产物中的可预缓存文件（相对路径、POSIX 分隔符、排序）。 */
export function collectPrecacheFiles(distDir) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      const rel = path.relative(distDir, full).split(path.sep).join('/');
      if (rel === SW_FILENAME) continue;
      // 托管平台配置（Cloudflare Pages 等）不是站点资源，不进预缓存
      if (rel === '_headers' || rel === '_redirects') continue;
      files.push(rel);
    }
  };
  walk(distDir);
  return files.sort();
}

/** 基于全部预缓存文件内容计算缓存版本号；任一文件变化都会产生新版本。 */
export function computeCacheVersion(distDir, files) {
  const hash = crypto.createHash('sha256');
  for (const rel of files) {
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(path.join(distDir, rel)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

export function totalPrecacheBytes(distDir, files) {
  return files.reduce((sum, rel) => sum + fs.statSync(path.join(distDir, rel)).size, 0);
}

/** 生成 sw.js 文本。 */
export function renderServiceWorker({ version, files }) {
  const precacheList = files.map((file) => `  ${JSON.stringify(file)}`).join(',\n');
  return `/* 星岛工坊 Offline · Service Worker（构建时自动生成，请勿手改） */
const CACHE_PREFIX = ${JSON.stringify(CACHE_PREFIX)};
const CACHE_NAME = CACHE_PREFIX + ${JSON.stringify(version)};
const PRECACHE_FILES = [
${precacheList}
];

function scopedUrl(file) {
  return new URL(file, self.registration.scope).href;
}

var INDEX_URL = null;

function getIndexUrl() {
  if (INDEX_URL === null) INDEX_URL = scopedUrl('index.html');
  return INDEX_URL;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(
        PRECACHE_FILES.map((file) => new Request(scopedUrl(file), { cache: 'reload' }))
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      if (request.mode === 'navigate') {
        const shell = await cache.match(getIndexUrl(), { ignoreVary: true });
        if (shell) return shell;
      }
      const hit = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      return new Response('离线模式下资源不可用', {
        status: 504,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    })()
  );
});
`;
}

/** 扫描 dist、生成并写入 sw.js。 */
export function buildServiceWorker(distDir) {
  if (!fs.existsSync(distDir)) {
    throw new Error(`构建产物目录不存在：${distDir}`);
  }
  const files = collectPrecacheFiles(distDir);
  if (files.length === 0) throw new Error('构建产物为空，无法生成 Service Worker');
  const version = computeCacheVersion(distDir, files);
  const totalBytes = totalPrecacheBytes(distDir, files);
  const output = path.join(distDir, SW_FILENAME);
  fs.writeFileSync(output, renderServiceWorker({ version, files }), 'utf-8');
  return { version, files, totalBytes, output };
}
