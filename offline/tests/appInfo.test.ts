import { describe, expect, it } from 'vitest';
import {
  APP_NAME, APP_VERSION, BUILD_TIME, DATA_VERSION, LICENSE_ID, LICENSE_URL, SOURCE_REPO_URL,
  SOURCE_URL, UPSTREAM_COMMIT, UPSTREAM_REPO_URL, formatBuildTime,
} from '@/lib/appInfo';

describe('构建期应用元信息', () => {
  it('版本、基线与源码链接来自构建注入', () => {
    expect(APP_NAME).toBe('星岛工坊 Offline');
    expect(APP_VERSION).toBe('0.1.1');
    expect(DATA_VERSION).toBe(APP_VERSION);
    expect(BUILD_TIME).toBe('2026-01-01T00:00:00.000Z');
    expect(UPSTREAM_COMMIT).toMatch(/^[0-9a-f]{7,40}$/);
    expect(SOURCE_URL).toContain(SOURCE_REPO_URL);
    expect(LICENSE_ID).toBe('AGPL-3.0-only');
    expect(SOURCE_URL).toBe(`${SOURCE_REPO_URL}/tree/offline-v0.1.1`);
    expect(LICENSE_URL).toBe(`${SOURCE_REPO_URL}/blob/offline-v0.1.1/LICENSE`);
    expect(UPSTREAM_REPO_URL).toBe('https://github.com/architect9331/MaaPetit');
  });

  it('构建时间格式化为 UTC 可读文本', () => {
    expect(formatBuildTime('2026-01-01T00:00:00.000Z')).toBe('2026-01-01 00:00 UTC');
    expect(formatBuildTime('2026-12-22T07:05:00.000Z')).toBe('2026-12-22 07:05 UTC');
    expect(formatBuildTime('not-a-date')).toBe('not-a-date');
  });
});
