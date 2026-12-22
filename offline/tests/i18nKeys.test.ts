import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import zhCN from '@/i18n/locales/zh-CN';
import i18n, { uiLanguage } from '@/i18n';

function lookup(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object' && part in (node as Record<string, unknown>)) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, zhCN);
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'i18n') continue;
      out.push(...sourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('zh-CN 裁剪语言包', () => {
  it('只保留简体中文资源，uiLanguage 固定返回 zh-CN', () => {
    expect(i18n.language).toBe('zh-CN');
    expect(i18n.options.supportedLngs).toContain('zh-CN');
    expect(i18n.options.supportedLngs).not.toContain('en-US');
    expect(uiLanguage('en-US')).toBe('zh-CN');
    expect(uiLanguage(undefined)).toBe('zh-CN');
    expect(Object.keys(zhCN).sort()).toEqual([
      'chrome', 'common', 'contextMenu', 'cropWorkbench', 'flowerWorkbench',
      'handbook', 'redesign', 'residentAssist', 'stats',
    ]);
  });

  it('源码里出现的静态 t() / l() key 在 zh-CN 中都存在且非空', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
    const missing: string[] = [];
    const empty: string[] = [];
    let count = 0;
    for (const file of sourceFiles(root)) {
      const source = fs.readFileSync(file, 'utf-8');
      const keys: string[] = [];
      for (const match of source.matchAll(/(?<![\w.])(?:t|i18n\.t)\(\s*(['"])([^'"]+)\1/g)) {
        keys.push(match[2]);
      }
      for (const match of source.matchAll(/(?<![\w.])l\(\s*(['"])([^'"]+)\1/g)) {
        keys.push(`flowerWorkbench.copy.${match[2]}`);
      }
      for (const key of keys) {
        // `t('handbook.labels.' + grade)` 这类拼接前缀由动态测试覆盖。
        if (key.endsWith('.')) continue;
        count++;
        const value = lookup(key);
        if (typeof value !== 'string') missing.push(`${path.relative(root, file)} → ${key}`);
        else if (!value.trim()) empty.push(key);
      }
    }
    expect(count).toBeGreaterThan(400);
    expect(missing).toEqual([]);
    expect(empty).toEqual([]);
  });

  it('动态 key 前缀对应的子树完整', () => {
    const labels = (zhCN as Record<string, any>).handbook.labels;
    for (const quality of ['common', 'blue', 'purple', 'gold']) {
      expect(typeof labels[quality]).toBe('string');
    }
    expect(typeof (zhCN as Record<string, any>).handbook.labels.owned).toBe('string');
    for (const color of ['white', 'red', 'pink', 'purple', 'blue', 'cyan', 'green', 'yellow', 'orange', 'black']) {
      expect(typeof (zhCN as Record<string, any>).flowerWorkbench.dye.colors[color]).toBe('string');
    }
    const deep = (zhCN as Record<string, any>).flowerWorkbench.deep;
    expect(Object.keys(deep).length).toBeGreaterThan(5);
    for (const value of Object.values(deep)) expect(String(value).trim()).not.toBe('');
    expect((zhCN as Record<string, any>).flowerWorkbench.deep.caps.match(/\{\{\w+\}\}/g)?.sort())
      .toEqual(['{{blocked}}', '{{byproducts}}', '{{isolated}}']);
    for (const key of ['cropWorkbench.market.morning', 'cropWorkbench.market.countdownHM', 'cropWorkbench.market.servers.cn']) {
      expect(typeof lookup(key)).toBe('string');
    }
  });

  it('自动化相关文案与占位键已从裁剪包移除', () => {
    const raw = JSON.stringify(zhCN);
    for (const banned of [
      '自动摆阵', '自动读取', '读取花朵数量', '扫描仓库', '切回游戏', 'Windows 桌面客户端',
      'patchwiki', 'aggregator', 'backendApi',
    ]) {
      expect(raw, banned).not.toContain(banned);
    }
    expect(lookup('flowerWorkbench.placement')).toBeUndefined();
    expect(lookup('flowerWorkbench.scanSummary')).toBeUndefined();
    const fw = (zhCN as Record<string, any>).flowerWorkbench;
    for (const value of [fw.copy.scan_failed, fw.copy.optional_local_log_enter_new_target_flowers_including_explicit_zeros_missing_failed_and_contaminated_observations_are_excluded]) {
      expect(String(value)).not.toContain('扫描');
    }
  });
});
