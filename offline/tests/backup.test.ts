import { describe, expect, it } from 'vitest';
import {
  UNKNOWN_ENTRY_LABEL,
  backupFilename,
  downloadTextFile,
  entryLabel,
  formatBytes,
  formatExportedAt,
  readBackupFile,
  serializeBackup,
  summarizeEntries,
  utf8ByteLength,
} from '@/lib/backup';
import { BACKUP_FORMAT, MAX_BACKUP_BYTES, SCHEMA_VERSION } from '@/lib/storage';

describe('备份辅助（FR-07 / FR-08）', () => {
  it('已知键映射为可读名称，未知键归为“其他数据”', () => {
    expect(entryLabel('maapetit-flower-inventory-v1')).toBe('花朵库存');
    expect(entryLabel('settings-v1')).toBe('界面设置');
    expect(entryLabel('last-tool-v1')).toBe('上次使用的工具');
    expect(entryLabel('some-future-key')).toBe(UNKNOWN_ENTRY_LABEL);
  });

  it('字节与体积格式化', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('花')).toBe(3);
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-1)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.50 MB');
  });

  it('汇总条目数量、序列化体积与去重标签', () => {
    const summary = summarizeEntries({
      'maapetit-flower-inventory-v1': '[]',
      'maapetit-flower-plan-v1': '{}',
      'settings-v1': '{}',
      'mystery-a': '1',
      'mystery-b': '2',
    });
    expect(summary.count).toBe(5);
    expect(summary.labels).toEqual(['花朵库存', '花朵排阵方案', '界面设置', UNKNOWN_ENTRY_LABEL]);
    expect(summary.bytes).toBeGreaterThan(0);
    expect(summarizeEntries({})).toEqual({ count: 0, bytes: 2, labels: [] });
  });

  it('导出内容带缩进且可被 parseBackup 原样解析', () => {
    const backup = {
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: '2026-12-22T07:45:00.000Z',
      entries: { 'maapetit-flower-inventory-v1': '[1]' },
    };
    const text = serializeBackup(backup);
    expect(text).toContain('\n  "format"');
    expect(JSON.parse(text)).toEqual(backup);
  });

  it('导出文件名使用本地时间戳', () => {
    expect(backupFilename(new Date(2026, 11, 22, 9, 5))).toBe(
      'xingdao-offline-backup-20261222-0905.json',
    );
    expect(backupFilename(new Date(2027, 0, 3, 23, 59))).toBe(
      'xingdao-offline-backup-20270103-2359.json',
    );
  });

  it('导出时间格式化与无效输入', () => {
    expect(formatExportedAt('2026-12-22T07:45:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(formatExportedAt('not-a-date')).toBe('未知时间');
  });

  it('读取备份文件：超限、读取失败、格式错误与成功路径', async () => {
    const makeFile = (size: number, text: () => Promise<string>) => ({
      name: 'backup.json',
      size,
      text,
    });

    const tooLarge = await readBackupFile(makeFile(MAX_BACKUP_BYTES + 1, async () => '{}'));
    expect(tooLarge).toEqual({ ok: false, reason: '备份文件超过 5MB 上限' });

    const unreadable = await readBackupFile(
      makeFile(10, async () => {
        throw new Error('denied');
      }),
    );
    expect(unreadable).toEqual({ ok: false, reason: '读取备份文件失败，请重试' });

    const invalid = await readBackupFile(makeFile(2, async () => '{'));
    expect(invalid.ok).toBe(false);

    const good = serializeBackup({
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: '2026-12-22T00:00:00.000Z',
      entries: { 'settings-v1': '{}' },
    });
    const parsed = await readBackupFile(makeFile(good.length, async () => good));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.raw).toBe(good);
      expect(parsed.backup.entries).toEqual({ 'settings-v1': '{}' });
    }
  });

  it('无浏览器环境时下载安全降级为 false', () => {
    expect(downloadTextFile('a.json', '{}')).toBe(false);
  });
});
