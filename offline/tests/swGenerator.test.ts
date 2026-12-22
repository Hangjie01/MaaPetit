import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CACHE_PREFIX,
  PRECACHE_BUDGET_BYTES,
  SW_FILENAME,
  buildServiceWorker,
  collectPrecacheFiles,
  computeCacheVersion,
  renderServiceWorker,
  totalPrecacheBytes,
} from '../scripts/sw-generator.mjs';

const tempDirs: string[] = [];

function makeDist(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xingdao-sw-'));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('Service Worker 生成器（FR-31 / NFR-06）', () => {
  it('收集产物文件：递归、POSIX 相对路径、排序、跳过隐藏文件与 sw.js', () => {
    const dist = makeDist({
      'index.html': '<html></html>',
      'assets/app.js': 'console.log(1)',
      'assets/app.css': 'body{}',
      'manifest.webmanifest': '{}',
      'icons/icon.svg': '<svg/>',
      '.DS_Store': 'x',
      'sw.js': 'old',
      '_headers': '/assets/*\n  Cache-Control: immutable',
      '_redirects': '/* /index.html 200',
    });
    expect(collectPrecacheFiles(dist)).toEqual([
      'assets/app.css',
      'assets/app.js',
      'icons/icon.svg',
      'index.html',
      'manifest.webmanifest',
    ]);
  });

  it('版本号由文件内容决定：内容不变保持稳定，内容变化则变化', () => {
    const a = makeDist({ 'index.html': 'v1', 'assets/app.js': 'a' });
    const b = makeDist({ 'index.html': 'v1', 'assets/app.js': 'a' });
    const c = makeDist({ 'index.html': 'v2', 'assets/app.js': 'a' });

    const filesA = collectPrecacheFiles(a);
    const versionA = computeCacheVersion(a, filesA);
    expect(versionA).toMatch(/^[0-9a-f]{12}$/);
    expect(computeCacheVersion(b, collectPrecacheFiles(b))).toBe(versionA);
    expect(computeCacheVersion(c, collectPrecacheFiles(c))).not.toBe(versionA);
  });

  it('统计预缓存总量且预算为 3MB', () => {
    const dist = makeDist({ 'a.txt': '12345', 'b/c.txt': '123' });
    expect(totalPrecacheBytes(dist, collectPrecacheFiles(dist))).toBe(8);
    expect(PRECACHE_BUDGET_BYTES).toBe(3 * 1024 * 1024);
  });

  it('生成的 SW 文本包含全部文件、缓存前缀与仅由消息触发的 skipWaiting', () => {
    const dist = makeDist({ 'index.html': '<html/>', 'assets/app.js': 'x' });
    const files = collectPrecacheFiles(dist);
    const text = renderServiceWorker({ version: 'abc123def456', files });

    expect(text).toContain(`const CACHE_PREFIX = ${JSON.stringify(CACHE_PREFIX)};`);
    expect(text).toContain('const CACHE_NAME = CACHE_PREFIX + "abc123def456";');
    expect(text).toContain('"index.html"');
    expect(text).toContain('"assets/app.js"');
    expect(text).toContain("event.data.type === 'SKIP_WAITING'");
    // 只有 message 处理里调用 skipWaiting，install 阶段不主动跳过等待
    expect(text.match(/skipWaiting\(\)/g)).toHaveLength(1);
    // 导航请求命中缓存时忽略 Vary，避免刷新拿到空响应
    expect(text).toContain("cache.match(getIndexUrl(), { ignoreVary: true })");
    expect(text).toContain('ignoreSearch: true, ignoreVary: true');
    // 不发起跨域或远程请求
    expect(text).not.toContain('fetch(');
    expect(text).not.toContain('http://');
    expect(text).not.toContain('https://');
    expect(text).not.toContain('importScripts');
  });

  it('写入 dist/sw.js 且自身不进入预缓存清单', () => {
    const dist = makeDist({ 'index.html': 'home', 'assets/app.js': 'js' });
    const first = buildServiceWorker(dist);
    expect(first.output).toBe(path.join(dist, SW_FILENAME));
    expect(first.files).toEqual(['assets/app.js', 'index.html']);
    expect(first.totalBytes).toBe(6);
    expect(fs.existsSync(first.output)).toBe(true);

    const content = fs.readFileSync(first.output, 'utf-8');
    expect(content).toContain(first.version);
    expect(collectPrecacheFiles(dist)).not.toContain('sw.js');

    const second = buildServiceWorker(dist);
    expect(second.version).toBe(first.version);
  });

  it('产物目录缺失或为空时报错', () => {
    expect(() => buildServiceWorker('/tmp/xingdao-missing-dist-dir')).toThrow(/不存在/);
    const empty = makeDist({});
    expect(() => buildServiceWorker(empty)).toThrow(/为空/);
  });
});
