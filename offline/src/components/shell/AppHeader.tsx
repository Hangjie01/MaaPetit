import type { MouseEvent } from 'react';
import { Flower2, Info, Sprout } from 'lucide-react';
import clsx from 'clsx';
import { defaultRouteForTool, routeToHash, type ToolId } from '@/lib/router';
import { APP_NAME } from '@/lib/appInfo';
import { BrandMark } from './PageLoading';
import { ThemeToggle } from './ThemeToggle';

const TOOLS: ReadonlyArray<{ id: ToolId; label: string; Icon: typeof Sprout }> = [
  { id: 'crop', label: '作物 · 堆肥', Icon: Sprout },
  { id: 'flower', label: '花朵杂交', Icon: Flower2 },
];

export function AppHeader({
  active,
  onSelectTool,
}: {
  active: ToolId | 'about';
  onSelectTool: (tool: ToolId) => void;
}) {
  const handleToolClick = (event: MouseEvent<HTMLAnchorElement>, tool: ToolId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onSelectTool(tool);
  };

  return (
    <header className="shrink-0 border-b border-border bg-bg-secondary">
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <a
          href={routeToHash(defaultRouteForTool('crop'))}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            if (active !== 'crop') onSelectTool('crop');
          }}
          className="flex min-w-0 items-center gap-2 rounded-lg py-1 pe-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-label={`${APP_NAME} 首页`}
        >
          <BrandMark className="h-8 w-8" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold leading-tight tracking-tight text-text-primary">
              星岛工坊 <span className="font-semibold text-text-secondary">Offline</span>
            </span>
            <span className="hidden text-[11px] leading-tight text-text-muted sm:block">非官方离线工具 · 不连游戏</span>
          </span>
        </a>

        <nav
          aria-label="工具切换"
          className="ms-1 hidden items-center gap-1 rounded-xl border border-border bg-bg-tertiary/70 p-1 sm:flex"
        >
          {TOOLS.map(({ id, label, Icon }) => {
            const selected = active === id;
            return (
              <a
                key={id}
                href={routeToHash(defaultRouteForTool(id))}
                onClick={(event) => handleToolClick(event, id)}
                aria-current={selected ? 'page' : undefined}
                className={clsx(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  selected
                    ? 'bg-bg-secondary text-accent shadow-[var(--shadow-sm)] ring-1 ring-border'
                    : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span>{label}</span>
              </a>
            );
          })}
        </nav>

        <div className="ms-auto flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <a
            href="#/about"
            aria-current={active === 'about' ? 'page' : undefined}
            className={clsx(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              active === 'about'
                ? 'border-border bg-bg-secondary text-accent ring-1 ring-border'
                : 'border-transparent text-text-secondary hover:border-border hover:bg-bg-hover hover:text-text-primary',
            )}
          >
            <Info className="h-4 w-4" aria-hidden />
            <span>关于</span>
          </a>
        </div>
      </div>
    </header>
  );
}
