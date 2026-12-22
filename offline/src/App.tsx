import { lazy, Suspense, useCallback, useEffect } from 'react';
import { Toaster } from 'sonner';
import { AppFooter } from '@/components/shell/AppFooter';
import { AppHeader } from '@/components/shell/AppHeader';
import { MobileTabBar } from '@/components/shell/MobileTabBar';
import { PageLoading } from '@/components/shell/PageLoading';
import { PwaUpdateBanner } from '@/components/shell/PwaUpdateBanner';
import { useHashRoute } from '@/hooks/useHashRoute';
import { useTheme } from '@/hooks/useTheme';
import { APP_NAME } from '@/lib/appInfo';
import { defaultRouteForTool, type AppRoute, type ToolId } from '@/lib/router';

// 两个工具与关于页按路由懒加载，首屏只加载壳与当前工具（NFR-01）。
const CropPage = lazy(() => import('@/pages/CropPage'));
const FlowerPage = lazy(() => import('@/pages/FlowerPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));

function documentTitle(route: AppRoute): string {
  if (route.tool === 'crop') return `作物 · 堆肥 · ${APP_NAME}`;
  if (route.tool === 'flower') return `花朵杂交 · ${APP_NAME}`;
  return `关于 · ${APP_NAME}`;
}

export default function App() {
  const { route, navigate } = useHashRoute();
  const resolvedTheme = useTheme();
  const activeTool: ToolId | 'about' = route.tool;

  const selectTool = useCallback((tool: ToolId) => {
    if (route.tool === tool) return;
    navigate(defaultRouteForTool(tool));
  }, [navigate, route.tool]);

  useEffect(() => {
    document.title = documentTitle(route);
  }, [route]);

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary">
      <AppHeader active={activeTool} onSelectTool={selectTool} />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col">
          <Suspense fallback={<PageLoading />}>
            {route.tool === 'crop' && (
              <CropPage
                tab={route.tab}
                onTabChange={(tab) => navigate({ tool: 'crop', tab }, { replace: true })}
              />
            )}
            {route.tool === 'flower' && (
              <FlowerPage
                tab={route.tab}
                onTabChange={(tab) => navigate({ tool: 'flower', tab }, { replace: true })}
              />
            )}
            {route.tool === 'about' && <AboutPage />}
          </Suspense>
        </div>
      </main>

      <AppFooter />
      <MobileTabBar active={activeTool} onSelectTool={selectTool} />
      <PwaUpdateBanner />

      <Toaster
        theme={resolvedTheme}
        position="top-center"
        toastOptions={{
          className: '!bg-bg-secondary !text-text-primary !border !border-border',
        }}
      />
    </div>
  );
}
