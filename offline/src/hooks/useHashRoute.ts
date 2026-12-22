import { useCallback, useEffect, useState } from 'react';
import {
  parseHash,
  resolveFallbackRoute,
  routeToHash,
  saveLastTool,
  type AppRoute,
} from '@/lib/router';

function readWindowHash(): string {
  return typeof window === 'undefined' ? '' : window.location.hash;
}

function initialRoute(): AppRoute {
  return parseHash(readWindowHash()) ?? resolveFallbackRoute();
}

/**
 * 双向同步：地址栏 hash ↔ 当前路由。
 * - 未知 / 空 hash 落地为默认路由并写回地址栏（不产生历史记录）
 * - 切换工具时记住“上次使用的工具”（FR-01），刷新后仍由 hash 保持当前页签
 */
export function useHashRoute(): {
  route: AppRoute;
  navigate: (next: AppRoute, options?: { replace?: boolean }) => void;
} {
  const [route, setRoute] = useState<AppRoute>(initialRoute);

  useEffect(() => {
    const canonical = routeToHash(route);
    if (window.location.hash !== canonical) {
      window.history.replaceState(null, '', canonical);
    }
    if (route.tool !== 'about') saveLastTool(route.tool);

    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      if (parsed) {
        setRoute(parsed);
        if (parsed.tool !== 'about') saveLastTool(parsed.tool);
        return;
      }
      const fallback = resolveFallbackRoute();
      window.history.replaceState(null, '', routeToHash(fallback));
      setRoute(fallback);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
    // 仅在挂载时绑定一次；后续路由变化通过 navigate / hashchange 驱动。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback((next: AppRoute, options?: { replace?: boolean }) => {
    const hash = routeToHash(next);
    if (window.location.hash === hash) {
      setRoute(next);
    } else if (options?.replace) {
      window.history.replaceState(null, '', hash);
      setRoute(next);
    } else {
      window.location.hash = hash;
      setRoute(next);
    }
    if (next.tool !== 'about') saveLastTool(next.tool);
  }, []);

  return { route, navigate };
}
