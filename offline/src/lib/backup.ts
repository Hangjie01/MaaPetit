/**
 * 数据备份的纯函数辅助（FR-07 / FR-08）。
 * 负责导出文件名、体积摘要、备份序列化与文件读取校验；实际读写 localStorage 在 storage.ts。
 */
import {
  MAX_BACKUP_BYTES,
  parseBackup,
  type StorageBackup,
} from './storage';

/** 已知本地存储键 → 面向用户的数据项名称。 */
const ENTRY_LABELS: Readonly<Record<string, string>> = {
  'maapetit-flower-inventory-v1': '花朵库存',
  'maapetit-flower-plan-v1': '花朵排阵方案',
  'maapetit-flower-ledger-v1': '采摘账本',
  'maapetit-flower-journal-v1': '杂交日志',
  'maapetit-flower-owned-v1': '花朵图鉴标记',
  'maapetit-flower-max-count-v1': '花朵数量上限',
  'maapetit-crop-owned-v1': '作物图鉴收集',
  'maapetit-crop-meta-v1': '作物图鉴附加记录',
  'maapetit-flower-solver-seconds-v1': '求解时间预算',
  'settings-v1': '界面设置',
  'last-tool-v1': '上次使用的工具',
};

export const UNKNOWN_ENTRY_LABEL = '其他数据';

export function entryLabel(key: string): string {
  return ENTRY_LABELS[key] ?? UNKNOWN_ENTRY_LABEL;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface StorageSummary {
  count: number;
  bytes: number;
  labels: string[];
}

/** 汇总当前命名空间下的条目：数量、序列化体积与可读名称（去重）。 */
export function summarizeEntries(entries: Record<string, string>): StorageSummary {
  const keys = Object.keys(entries);
  const labels: string[] = [];
  for (const key of keys) {
    const label = entryLabel(key);
    if (!labels.includes(label)) labels.push(label);
  }
  const bytes = utf8ByteLength(JSON.stringify(entries));
  return { count: keys.length, bytes, labels };
}

/** 导出文件内容：保留格式化缩进，方便用户自行查看与版本管理。 */
export function serializeBackup(backup: StorageBackup): string {
  return JSON.stringify(backup, null, 2);
}

/** 导出文件名（本地时间）：xingdao-offline-backup-20261222-1545.json */
export function backupFilename(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `xingdao-offline-backup-${stamp}.json`;
}

/** 把备份里的 exportedAt（ISO）格式化为本地时间文本；无法解析时返回“未知时间”。 */
export function formatExportedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '未知时间';
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** 触发浏览器下载文本文件。成功返回 true（jsdom 等无 Blob URL 的环境返回 false）。 */
export function downloadTextFile(filename: string, content: string, mimeType = 'application/json'): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return false;
  }
  let url: string | null = null;
  try {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

export interface BackupFileLike {
  name: string;
  size: number;
  text(): Promise<string>;
}

export type BackupFileResult =
  | { ok: true; raw: string; backup: StorageBackup }
  | { ok: false; reason: string };

/** 读取并校验用户选择的备份文件；失败时给出具体原因，不触碰现有数据。 */
export async function readBackupFile(file: BackupFileLike): Promise<BackupFileResult> {
  if (file.size > MAX_BACKUP_BYTES) {
    return { ok: false, reason: '备份文件超过 5MB 上限' };
  }
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    return { ok: false, reason: '读取备份文件失败，请重试' };
  }
  const parsed = parseBackup(raw);
  if (!parsed.ok) return parsed;
  return { ok: true, raw, backup: parsed.backup };
}
