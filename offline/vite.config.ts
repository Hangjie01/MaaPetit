import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appDefines } from './scripts/build-info.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));

// 星岛工坊 Offline：纯静态离线工具站。
// 不配置任何代理、不依赖任何后端；所有数据随包发布。
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: appDefines(),
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
    },
  },
  server: {
    port: 5179,
    strictPort: false,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    // 关闭 Vite 注入的 modulepreload 兼容补丁：该补丁会用 fetch 预取资源，
    // 离线站不需要也不允许任何网络请求（NFR-04 / check:offline 闸门）。
    modulePreload: { polyfill: false },
  },
});
