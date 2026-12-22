import { useCallback, useEffect, useRef, useState } from 'react';
import { SW_SKIP_WAITING, isServiceWorkerSupported, resolveServiceWorkerUrls } from '@/lib/pwa';

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export interface PwaUpdateState {
  /** 检测到已安装等待中的新版本 SW。 */
  updateReady: boolean;
  /** 用户点击刷新：通知等待中的 SW 接管并刷新页面。 */
  applyUpdate: () => void;
  /** 用户忽略本次提示：当前会话继续使用旧版本，不自动刷新。 */
  dismissUpdate: () => void;
}

/**
 * Service Worker 注册与更新提示（FR-31 / FR-33）。
 * - 仅在构建产物中注册；不支持或注册失败时静默降级为普通网页（NFR-03）。
 * - 新版本安装完成后只进入 waiting，不调用 skipWaiting，直到用户主动点击刷新。
 */
export function usePwaUpdate(): PwaUpdateState {
  const [updateReady, setUpdateReady] = useState(false);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadOnControllerChangeRef = useRef(false);
  const dismissedRef = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !isServiceWorkerSupported()) return;

    let disposed = false;
    const container = navigator.serviceWorker;

    const markWaiting = (worker: ServiceWorker | null) => {
      if (disposed || !worker) return;
      waitingRef.current = worker;
      if (!dismissedRef.current) setUpdateReady(true);
    };

    const watchInstalling = (installing: ServiceWorker | null) => {
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state !== 'installed') return;
        if (!container.controller) return; // 首次安装不提示
        markWaiting(registrationRef.current?.waiting ?? installing);
      });
    };

    const onControllerChange = () => {
      if (!reloadOnControllerChangeRef.current) return;
      reloadOnControllerChangeRef.current = false;
      window.location.reload();
    };

    let lastUpdateCheck = Date.now();
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const registration = registrationRef.current;
      if (!registration) return;
      const now = Date.now();
      if (now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) return;
      lastUpdateCheck = now;
      registration.update().catch(() => {
        // 离线或网络不可用时忽略，继续使用当前缓存版本。
      });
    };

    const register = async () => {
      try {
        const { url, scope } = resolveServiceWorkerUrls(document.baseURI);
        const registration = await container.register(url, { scope });
        if (disposed) return;
        registrationRef.current = registration;
        if (registration.waiting && container.controller) markWaiting(registration.waiting);
        registration.addEventListener('updatefound', () => watchInstalling(registration.installing));
      } catch {
        // 注册失败（隐私模式 / 浏览器限制等）时降级为普通网页，功能不受影响。
      }
    };

    container.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    void register();

    return () => {
      disposed = true;
      container.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    const worker = waitingRef.current ?? registrationRef.current?.waiting ?? null;
    if (!worker) {
      window.location.reload();
      return;
    }
    reloadOnControllerChangeRef.current = true;
    worker.postMessage({ type: SW_SKIP_WAITING });
    // 极少数环境不派发 controllerchange 时兜底刷新一次。
    window.setTimeout(() => {
      if (!reloadOnControllerChangeRef.current) return;
      reloadOnControllerChangeRef.current = false;
      window.location.reload();
    }, 2500);
  }, []);

  const dismissUpdate = useCallback(() => {
    dismissedRef.current = true;
    setUpdateReady(false);
  }, []);

  return { updateReady, applyUpdate, dismissUpdate };
}
