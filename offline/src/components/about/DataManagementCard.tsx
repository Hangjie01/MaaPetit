import { useRef, useState, type ChangeEvent } from 'react';
import { Database, Download, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  backupFilename,
  downloadTextFile,
  formatBytes,
  formatExportedAt,
  readBackupFile,
  serializeBackup,
  summarizeEntries,
} from '@/lib/backup';
import {
  clearAllLocalData,
  exportAllData,
  importAllData,
  listStoredEntries,
  type ImportMode,
  type StorageBackup,
} from '@/lib/storage';

interface PendingImport {
  fileName: string;
  raw: string;
  backup: StorageBackup;
}

const RELOAD_DELAY_MS = 350;

/** 导入/清除成功后短暂提示再刷新，保证所有页面与设置从新的本地数据重新初始化。 */
function scheduleReload(): void {
  window.setTimeout(() => window.location.reload(), RELOAD_DELAY_MS);
}

/**
 * 关于页 · 数据管理（FR-07 / FR-08）：
 * 展示本机数据摘要，提供导出 JSON、导入（合并 / 覆盖）、清除本地数据（二次确认）。
 */
export function DataManagementCard() {
  const [entries, setEntries] = useState<Record<string, string>>(() => listStoredEntries());
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const summary = summarizeEntries(entries);

  const handleExport = () => {
    try {
      const backup = exportAllData();
      const ok = downloadTextFile(backupFilename(new Date()), serializeBackup(backup));
      if (!ok) {
        toast.error('生成备份文件失败，请重试');
        return;
      }
      const count = Object.keys(backup.entries).length;
      toast.success(count > 0 ? `已导出 ${count} 项数据` : '本机暂无数据，已导出空备份');
    } catch {
      toast.error('生成备份文件失败，请重试');
    }
  };

  const handlePickFile = () => {
    fileInputRef.current?.click();
  };

  const handleFilePicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const result = await readBackupFile(file);
    if (!result.ok) {
      toast.error(`无法导入：${result.reason}`);
      return;
    }
    setPendingImport({ fileName: file.name, raw: result.raw, backup: result.backup });
  };

  const handleImport = (mode: ImportMode) => {
    if (!pendingImport) return;
    const result = importAllData(pendingImport.raw, mode);
    setPendingImport(null);
    if (!result.ok) {
      toast.error(`导入失败：${result.reason}`);
      return;
    }
    setEntries(listStoredEntries());
    toast.success(
      mode === 'replace'
        ? `已覆盖导入 ${result.imported} 项数据，正在刷新…`
        : `已合并导入 ${result.imported} 项数据，正在刷新…`,
    );
    scheduleReload();
  };

  const handleClear = () => {
    const removed = clearAllLocalData();
    setClearOpen(false);
    setEntries(listStoredEntries());
    if (removed === 0) {
      toast.info('本机当前没有可清除的数据');
      return;
    }
    toast.success(`已清除 ${removed} 项本地数据，正在回到初始状态…`);
    scheduleReload();
  };

  const importSummary = pendingImport ? summarizeEntries(pendingImport.backup.entries) : null;

  return (
    <section className="rounded-2xl border border-border bg-bg-secondary p-4 sm:p-5" data-data-management="">
      <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent" aria-hidden>
          <Database className="h-4 w-4" />
        </span>
        数据管理（仅保存在本机）
      </h2>

      <div className="mt-3 space-y-3 text-[13px] leading-6 text-text-secondary">
        <p>
          库存、图鉴勾选、排阵方案、日志与设置都只保存在当前浏览器中，不会上传到任何服务器。
          清理浏览器数据、更换设备或浏览器前，建议先导出备份。
        </p>

        <div className="rounded-xl border border-border bg-bg-tertiary/60 px-3 py-2.5">
          {summary.count === 0 ? (
            <p>当前浏览器还没有保存任何本地数据。</p>
          ) : (
            <p>
              当前本机已保存 <strong className="font-semibold text-text-primary">{summary.count}</strong> 项数据，约{' '}
              <strong className="font-semibold text-text-primary">{formatBytes(summary.bytes)}</strong>。
              包含：{summary.labels.join('、')}。
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Download className="h-4 w-4" aria-hidden />
            导出备份
          </button>
          <button
            type="button"
            onClick={handlePickFile}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-bg-secondary px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Upload className="h-4 w-4" aria-hidden />
            导入备份
          </button>
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            disabled={summary.count === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-error transition-colors hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            清除本机数据
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              void handleFilePicked(event);
            }}
          />
        </div>

        <p className="text-xs leading-5 text-text-muted">
          备份为 JSON 文件（格式 <code className="rounded bg-bg-tertiary px-1 py-0.5">xingdao-offline-backup</code>，
          上限 5MB）。导入时可选择「合并」或「覆盖」，校验或写入失败不会破坏现有数据。
        </p>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="导入备份"
        message={
          pendingImport && importSummary
            ? `已读取「${pendingImport.fileName}」：${importSummary.count} 项数据，导出于 ${formatExportedAt(pendingImport.backup.exportedAt)}。`
            : undefined
        }
        confirmText="合并导入"
        secondaryConfirmText="覆盖导入"
        secondaryDestructive
        cancelText="取消"
        confirmOnEnter={false}
        onConfirm={() => handleImport('merge')}
        onSecondaryConfirm={() => handleImport('replace')}
        onCancel={() => setPendingImport(null)}
      >
        <ul className="space-y-2 text-[13px] leading-6 text-text-secondary">
          <li>
            <strong className="font-semibold text-text-primary">合并导入</strong>：只更新备份里出现的数据项，其他本机数据保留。
          </li>
          <li>
            <strong className="font-semibold text-error">覆盖导入</strong>：先清空当前全部本机数据，再完整恢复备份。
          </li>
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={clearOpen}
        title="清除本机数据"
        message="将删除当前浏览器中保存的全部本地数据（库存、图鉴勾选、排阵方案、日志、设置等），且无法撤销。"
        confirmText="确认清除"
        cancelText="取消"
        destructive
        confirmOnEnter={false}
        onConfirm={handleClear}
        onCancel={() => setClearOpen(false)}
      />
    </section>
  );
}
