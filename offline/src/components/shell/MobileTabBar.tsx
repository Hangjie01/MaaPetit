import type { MouseEvent } from 'react';
import { Flower2, Sprout } from 'lucide-react';
import clsx from 'clsx';
import { defaultRouteForTool, routeToHash, type ToolId } from '@/lib/router';

const TOOLS: ReadonlyArray<{ id: ToolId; label: string; Icon: typeof Sprout }> = [
  { id: 'crop', label: '作物 · 堆肥', Icon: Sprout },
  { id: 'flower', label: '花朵杂交', Icon: Flower2 },
];

/**
 * 移动端底部工具 Tab（FR-01）：位于正常文档流底部，不覆盖页面内容（FR-19 / 验收 11）。
 */
export function MobileTabBar({
  active,
  onSelectTool,
}: {
  active: ToolId | 'about';
  onSelectTool: (tool: ToolId) => void;
}) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>, tool: ToolId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onSelectTool(tool);
  };

  return (
    <nav aria-label="底部工具切换" className="shrink-0 border-t border-border bg-bg-secondary pb-[env(safe-area-inset-bottom)] sm:hidden">
      <div className="grid grid-cols-2">
        {TOOLS.map(({ id, label, Icon }) => {
          const selected = active === id;
          return (
            <a
              key={id}
              href={routeToHash(defaultRouteForTool(id))}
              onClick={(event) => handleClick(event, id)}
              aria-current={selected ? 'page' : undefined}
              className={clsx(
                'flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent',
                selected ? 'text-accent' : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
              )}
            >
              <Icon className={clsx('h-5 w-5', selected && 'text-accent')} aria-hidden />
              <span>{label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
