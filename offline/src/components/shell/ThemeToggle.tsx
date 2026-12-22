import { Monitor, Moon, Sun } from 'lucide-react';
import { useLocalSettings } from '@/lib/settings';
import { nextThemePreference, themePreferenceLabel } from '@/lib/theme';

/**
 * 亮 / 暗 / 跟随系统 三态切换（FR-04）。
 * 单按钮循环切换，图标 + 文字标签同时给出当前状态；选择写入本地设置。
 */
export function ThemeToggle() {
  const theme = useLocalSettings((state) => state.theme);
  const setTheme = useLocalSettings((state) => state.setTheme);
  const label = themePreferenceLabel(theme);
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  const next = nextThemePreference(theme);

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-2 text-xs font-medium text-text-secondary transition-colors hover:border-border hover:bg-bg-hover hover:text-text-primary"
      aria-label={`主题：${label}（点击切换为${themePreferenceLabel(next)}）`}
      title={`主题：${label}（点击切换为${themePreferenceLabel(next)}）`}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}
