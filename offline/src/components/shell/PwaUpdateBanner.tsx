import { RefreshCw, X } from 'lucide-react';
import { usePwaUpdate } from '@/hooks/usePwaUpdate';
import { UPDATE_DISMISS_LABEL, UPDATE_READY_COPY } from '@/lib/pwa';

/**
 * 新版本 Service Worker 就绪后的底部轻提示（FR-33）。
 * 非模态、不抢焦点、不打断求解；用户不点击则本次会话继续使用旧版本。
 */
export function PwaUpdateBanner() {
  const { updateReady, applyUpdate, dismissUpdate } = usePwaUpdate();
  if (!updateReady) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+68px)] z-[140] flex justify-center px-3 sm:bottom-5"
      data-pwa-update-banner=""
    >
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border bg-bg-elevated ps-1.5 pe-1 text-xs font-medium text-text-primary shadow-[var(--shadow-md)]"
      >
        <button
          type="button"
          onClick={applyUpdate}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-accent transition-colors hover:bg-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          <span>{UPDATE_READY_COPY}</span>
        </button>
        <button
          type="button"
          onClick={dismissUpdate}
          aria-label={UPDATE_DISMISS_LABEL}
          title={UPDATE_DISMISS_LABEL}
          className="grid h-7 w-7 place-items-center rounded-full text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
