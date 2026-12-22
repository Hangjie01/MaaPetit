/**
 * 本地存储统一封装（FR-06 ~ FR-08）。
 *
 * - 所有键统一加 `xingdao:` 前缀，值为字符串（JSON 由调用方序列化）。
 * - 读失败回退默认值；写失败不抛异常而是返回 false 并广播事件，由界面给出提示。
 * - 导出 / 导入 / 清除只操作 `xingdao:` 命名空间，不碰同域其他数据。
 */

export const STORAGE_PREFIX = 'xingdao:';
export const BACKUP_FORMAT = 'xingdao-offline-backup';
export const SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
export const STORAGE_ERROR_EVENT = 'xingdao:storage-error';

export type StorageErrorKind = 'read' | 'write' | 'remove';

export interface StorageErrorDetail {
  kind: StorageErrorKind;
  key: string;
  error: unknown;
}

export interface StorageBackup {
  format: typeof BACKUP_FORMAT;
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: string;
  /** 键为去掉 `xingdao:` 前缀后的原始键，值为原始字符串。 */
  entries: Record<string, string>;
}

export type ImportMode = 'merge' | 'replace';

export type ImportResult =
  | { ok: true; imported: number; removed: number }
  | { ok: false; reason: string };

function getStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function reportStorageError(kind: StorageErrorKind, key: string, error: unknown): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent === 'undefined') {
    return;
  }
  try {
    window.dispatchEvent(new CustomEvent<StorageErrorDetail>(STORAGE_ERROR_EVENT, {
      detail: { kind, key, error },
    }));
  } catch {
    // 事件广播失败不影响主流程。
  }
}

/** 把业务原始键转换为带前缀的完整 localStorage 键；已带前缀则原样返回。 */
export function storageKey(key: string): string {
  return key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
}

/** 去掉前缀，得到导出文件中的键名；不是本应用命名空间则返回 null。 */
export function stripStoragePrefix(fullKey: string): string | null {
  return fullKey.startsWith(STORAGE_PREFIX) ? fullKey.slice(STORAGE_PREFIX.length) : null;
}

export function readStoredRaw(key: string): string | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(storageKey(key));
  } catch (error) {
    reportStorageError('read', key, error);
    return null;
  }
}

export function writeStoredRaw(key: string, value: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(storageKey(key), value);
    return true;
  } catch (error) {
    reportStorageError('write', key, error);
    return false;
  }
}

export function removeStored(key: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.removeItem(storageKey(key));
    return true;
  } catch (error) {
    reportStorageError('remove', key, error);
    return false;
  }
}

export function readStoredJson<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => value is T,
): T {
  const raw = readStoredRaw(key);
  if (raw === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeStoredJson(key: string, value: unknown): boolean {
  try {
    return writeStoredRaw(key, JSON.stringify(value));
  } catch (error) {
    reportStorageError('write', key, error);
    return false;
  }
}

/** 列出当前命名空间下的所有条目（原始键 → 字符串值）。 */
export function listStoredEntries(): Record<string, string> {
  const storage = getStorage();
  const entries: Record<string, string> = {};
  if (!storage) return entries;
  try {
    for (let i = 0; i < storage.length; i++) {
      const fullKey = storage.key(i);
      if (!fullKey) continue;
      const key = stripStoragePrefix(fullKey);
      if (key === null) continue;
      const value = storage.getItem(fullKey);
      if (value !== null) entries[key] = value;
    }
  } catch (error) {
    reportStorageError('read', '*', error);
  }
  return entries;
}

export function exportAllData(now: number | Date = Date.now()): StorageBackup {
  const time = now instanceof Date ? now : new Date(now);
  return {
    format: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: time.toISOString(),
    entries: listStoredEntries(),
  };
}

/** 删除所有 `xingdao:` 前缀键，返回删除数量。 */
export function clearAllLocalData(): number {
  const storage = getStorage();
  if (!storage) return 0;
  const keys = Object.keys(listStoredEntries());
  let removed = 0;
  for (const key of keys) {
    try {
      storage.removeItem(storageKey(key));
      removed++;
    } catch (error) {
      reportStorageError('remove', key, error);
    }
  }
  return removed;
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseBackup(input: string | unknown): { ok: true; backup: StorageBackup } | { ok: false; reason: string } {
  let candidate: unknown = input;
  if (typeof input === 'string') {
    if (byteLength(input) > MAX_BACKUP_BYTES) {
      return { ok: false, reason: '备份文件超过 5MB 上限' };
    }
    try {
      candidate = JSON.parse(input);
    } catch {
      return { ok: false, reason: '备份文件不是有效的 JSON' };
    }
  }
  if (!isRecord(candidate)) return { ok: false, reason: '备份文件格式不正确' };
  if (candidate.format !== BACKUP_FORMAT) return { ok: false, reason: '不是星岛工坊的备份文件' };
  if (candidate.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, reason: `备份版本不受支持（需要 v${SCHEMA_VERSION}）` };
  }
  if (!isRecord(candidate.entries)) return { ok: false, reason: '备份内容缺少 entries' };

  const entries: Record<string, string> = {};
  for (const [key, value] of Object.entries(candidate.entries)) {
    if (!key || key.startsWith(STORAGE_PREFIX) || typeof value !== 'string') {
      return { ok: false, reason: '备份内容包含无效条目' };
    }
    entries[key] = value;
  }
  const serialized = JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, entries });
  if (byteLength(serialized) > MAX_BACKUP_BYTES) {
    return { ok: false, reason: '备份内容超过 5MB 上限' };
  }
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
      entries,
    },
  };
}

function restoreEntries(entries: Record<string, string>): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    for (const key of Object.keys(listStoredEntries())) storage.removeItem(storageKey(key));
    for (const [key, value] of Object.entries(entries)) storage.setItem(storageKey(key), value);
  } catch {
    // 回滚尽力而为；原始错误会在调用处返回。
  }
}

/**
 * 导入备份。merge 只覆盖快照里出现的键；replace 先清空本命名空间再写入。
 * 任一步写入失败会回滚到导入前的状态，不破坏现有数据。
 */
export function importAllData(input: string | unknown, mode: ImportMode = 'merge'): ImportResult {
  const parsed = parseBackup(input);
  if (!parsed.ok) return parsed;
  const storage = getStorage();
  if (!storage) return { ok: false, reason: '当前浏览器无法使用本地存储' };

  const before = listStoredEntries();
  const incoming = parsed.backup.entries;
  const keysToRemove = mode === 'replace'
    ? Object.keys(before).filter((key) => !(key in incoming))
    : [];
  let removed = 0;
  try {
    for (const key of keysToRemove) {
      storage.removeItem(storageKey(key));
      removed++;
    }
    for (const [key, value] of Object.entries(incoming)) {
      storage.setItem(storageKey(key), value);
    }
  } catch {
    restoreEntries(before);
    return { ok: false, reason: '写入本地存储失败（空间不足或被禁用），已保留原有数据' };
  }
  return { ok: true, imported: Object.keys(incoming).length, removed };
}
