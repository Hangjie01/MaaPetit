import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACKUP_FORMAT,
  MAX_BACKUP_BYTES,
  SCHEMA_VERSION,
  clearAllLocalData,
  exportAllData,
  importAllData,
  listStoredEntries,
  parseBackup,
  readStoredJson,
  readStoredRaw,
  removeStored,
  storageKey,
  writeStoredJson,
  writeStoredRaw,
} from '@/lib/storage';
import { createFakeStorage } from './helpers/fakeStorage';

describe('storage 封装', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createFakeStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('统一加 xingdao: 前缀且幂等，不触碰其他命名空间', () => {
    vi.stubGlobal('localStorage', createFakeStorage({ 'other-app': 'keep-me' }));
    expect(storageKey('maapetit-crop-owned-v1')).toBe('xingdao:maapetit-crop-owned-v1');
    expect(storageKey('xingdao:already')).toBe('xingdao:already');

    expect(writeStoredRaw('maapetit-crop-owned-v1', '[1,2]')).toBe(true);
    expect(readStoredRaw('maapetit-crop-owned-v1')).toBe('[1,2]');
    expect(JSON.parse(localStorage.getItem('xingdao:maapetit-crop-owned-v1')!)).toEqual([1, 2]);
    expect(localStorage.getItem('other-app')).toBe('keep-me');
    expect(listStoredEntries()).toEqual({ 'maapetit-crop-owned-v1': '[1,2]' });
  });

  it('读取损坏 JSON 或未通过校验时回退默认值', () => {
    writeStoredRaw('broken', '{');
    expect(readStoredJson('broken', { ok: true })).toEqual({ ok: true });

    writeStoredJson('settings', { server: 'us' });
    expect(readStoredJson('settings', { server: 'cn' })).toEqual({ server: 'us' });
    expect(
      readStoredJson<{ server: string }>('settings', { server: 'cn' }, (value): value is { server: string } =>
        typeof value === 'object' && value !== null && (value as { server?: unknown }).server === 'cn'),
    ).toEqual({ server: 'cn' });
  });

  it('读取抛异常时返回默认值，写入失败返回 false', () => {
    vi.stubGlobal('localStorage', {
      getItem() { throw new Error('denied'); },
      setItem() { throw new Error('QuotaExceededError'); },
      removeItem() { throw new Error('denied'); },
    });
    expect(readStoredRaw('x')).toBeNull();
    expect(readStoredJson('x', 7)).toBe(7);
    expect(writeStoredRaw('x', '1')).toBe(false);
    expect(writeStoredJson('x', { a: 1 })).toBe(false);
    expect(removeStored('x')).toBe(false);
  });

  it('没有 localStorage 时安全降级', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readStoredRaw('x')).toBeNull();
    expect(writeStoredRaw('x', '1')).toBe(false);
    expect(listStoredEntries()).toEqual({});
    expect(clearAllLocalData()).toBe(0);
  });

  it('导出只包含 xingdao: 前缀，导入 merge 只覆盖出现的键', () => {
    vi.stubGlobal('localStorage', createFakeStorage({
      'xingdao:a': '1',
      'xingdao:b': '2',
      'unrelated': 'x',
    }));
    const backup = exportAllData(Date.UTC(2026, 0, 2, 3, 4, 5));
    expect(backup).toEqual({
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: '2026-01-02T03:04:05.000Z',
      entries: { a: '1', b: '2' },
    });

    writeStoredRaw('b', 'changed');
    const result = importAllData({ ...backup, entries: { a: 'override', c: '3' } }, 'merge');
    expect(result).toEqual({ ok: true, imported: 2, removed: 0 });
    expect(listStoredEntries()).toEqual({ a: 'override', b: 'changed', c: '3' });
    expect(localStorage.getItem('unrelated')).toBe('x');
  });

  it('replace 模式先清除不在备份中的键', () => {
    vi.stubGlobal('localStorage', createFakeStorage({ 'xingdao:a': '1', 'xingdao:old': 'x', 'unrelated': 'x' }));
    const result = importAllData({
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      entries: { b: '2' },
    }, 'replace');
    expect(result).toEqual({ ok: true, imported: 1, removed: 2 });
    expect(listStoredEntries()).toEqual({ b: '2' });
    expect(localStorage.getItem('unrelated')).toBe('x');
  });

  it('写入中途失败会回滚，不破坏现有数据', () => {
    const fake = createFakeStorage({ 'xingdao:a': 'orig', 'xingdao:b': 'keep' });
    vi.stubGlobal('localStorage', fake);
    fake.failWritesWhen((key) => key === 'xingdao:z');
    const before = listStoredEntries();
    const result = importAllData({
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      entries: { a: 'new', z: 'boom' },
    }, 'replace');
    expect(result.ok).toBe(false);
    expect(listStoredEntries()).toEqual(before);
  });

  it('校验格式、版本、entries 类型与 5MB 上限', () => {
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup({ format: 'other', schemaVersion: 1, entries: {} }).ok).toBe(false);
    expect(parseBackup({ format: BACKUP_FORMAT, schemaVersion: 2, entries: {} }).ok).toBe(false);
    expect(parseBackup({ format: BACKUP_FORMAT, schemaVersion: 1, entries: [] }).ok).toBe(false);
    expect(parseBackup({ format: BACKUP_FORMAT, schemaVersion: 1, entries: { a: 1 } }).ok).toBe(false);
    expect(parseBackup({ format: BACKUP_FORMAT, schemaVersion: 1, entries: { 'xingdao:a': '1' } }).ok).toBe(false);

    const huge = 'x'.repeat(MAX_BACKUP_BYTES + 1);
    const tooLarge = parseBackup(huge);
    expect(tooLarge.ok).toBe(false);
    if (!tooLarge.ok) expect(tooLarge.reason).toContain('5MB');

    // 字符串形式的备份同样可导入
    const parsed = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 1, entries: { a: '1' } }));
    expect(parsed.ok).toBe(true);
  });

  it('清除只删除 xingdao: 命名空间并返回数量', () => {
    vi.stubGlobal('localStorage', createFakeStorage({
      'xingdao:a': '1',
      'xingdao:b': '2',
      'other': '3',
    }));
    expect(clearAllLocalData()).toBe(2);
    expect(listStoredEntries()).toEqual({});
    expect(localStorage.getItem('other')).toBe('3');
  });
});
