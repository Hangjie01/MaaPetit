#!/usr/bin/env node
/**
 * 构建后生成 dist/sw.js 并核对预缓存预算（NFR-06：未压缩总量 ≤ 3MB）。
 * 用法：vite build && node scripts/generate-sw.mjs
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildServiceWorker, PRECACHE_BUDGET_BYTES } from './sw-generator.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

try {
  const result = buildServiceWorker(distDir);
  const kb = (result.totalBytes / 1024).toFixed(1);
  console.log(`sw.js 已生成：版本 ${result.version} · 预缓存 ${result.files.length} 个文件 · ${kb} KB（未压缩）`);
  if (result.totalBytes > PRECACHE_BUDGET_BYTES) {
    console.error(`预缓存总量 ${kb} KB 超过 3MB 预算（NFR-06），请裁剪产物后重试。`);
    process.exit(1);
  }
} catch (error) {
  console.error(`生成 Service Worker 失败：${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
