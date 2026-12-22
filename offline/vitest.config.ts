import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appDefines } from './scripts/build-info.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  define: appDefines('2026-01-01T00:00:00.000Z'),
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
