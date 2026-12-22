import { useEffect, useState } from 'react';
import { useLocalSettings } from '@/lib/settings';
import {
  applyResolvedTheme,
  resolveThemeMode,
  systemPrefersDark,
  watchSystemPrefersDark,
  type ResolvedTheme,
} from '@/lib/theme';

/**
 * 把本地设置里的 theme（light / dark / system）应用到根元素，并返回当前实际明暗模式。
 * system 模式会跟随 prefers-color-scheme 实时变化。
 */
export function useTheme(): ResolvedTheme {
  const preference = useLocalSettings((state) => state.theme);
  const [prefersDark, setPrefersDark] = useState<boolean>(() => systemPrefersDark());

  useEffect(() => watchSystemPrefersDark(setPrefersDark), []);

  const resolved = resolveThemeMode(preference, prefersDark);

  useEffect(() => {
    applyResolvedTheme(resolved);
  }, [resolved]);

  return resolved;
}
