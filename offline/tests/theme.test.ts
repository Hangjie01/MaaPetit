import { describe, expect, it } from 'vitest';
import {
  DARK_THEME, LIGHT_THEME, THEME_OPTIONS, applyResolvedTheme, nextThemePreference, onAccentColor,
  readableText, resolveThemeMode, themePreferenceLabel,
} from '@/lib/theme';

function createFakeRoot() {
  const props = new Map<string, string>();
  const classes = new Set<string>();
  const root = {
    style: {
      colorScheme: '',
      setProperty(name: string, value: string) { props.set(name, value); },
      getPropertyValue(name: string) { return props.get(name) ?? ''; },
    },
    classList: {
      toggle(name: string, force?: boolean) {
        if (force) classes.add(name); else classes.delete(name);
        return force ?? false;
      },
      contains(name: string) { return classes.has(name); },
    },
  };
  return { root: root as unknown as HTMLElement, props, classes };
}

describe('主题偏好解析', () => {
  it('亮 / 暗 / 跟随系统三态', () => {
    expect(resolveThemeMode('light', true)).toBe('light');
    expect(resolveThemeMode('dark', false)).toBe('dark');
    expect(resolveThemeMode('system', true)).toBe('dark');
    expect(resolveThemeMode('system', false)).toBe('light');
  });

  it('单按钮循环切换：系统 → 亮 → 暗 → 系统', () => {
    expect(nextThemePreference('system')).toBe('light');
    expect(nextThemePreference('light')).toBe('dark');
    expect(nextThemePreference('dark')).toBe('system');
    expect(themePreferenceLabel('light')).toBe('亮色');
    expect(themePreferenceLabel('dark')).toBe('暗色');
    expect(themePreferenceLabel('system')).toBe('跟随系统');
    expect(THEME_OPTIONS.map((o) => o.value)).toEqual(['light', 'dark', 'system']);
  });
});

describe('写入 CSS 变量', () => {
  it('亮色移除 dark 类并写入亮色表面 token', () => {
    const { root, props, classes } = createFakeRoot();
    classes.add('dark');
    applyResolvedTheme('light', root);
    expect(classes.has('dark')).toBe(false);
    expect(root.style.colorScheme).toBe('light');
    expect(props.get('--color-bg-primary')).toBe(LIGHT_THEME.bg.primary);
    expect(props.get('--color-text-primary')).toBe(LIGHT_THEME.text.primary);
    expect(props.get('--color-border')).toBe(LIGHT_THEME.border.default);
    expect(props.get('--color-accent')).toBe('#2563eb');
    expect(props.get('--color-accent-secondary')).toBe('#e47f8e');
    expect(props.get('--color-success')).toBe('#047857');
  });

  it('暗色添加 dark 类并使用暗色预设与深色强调色', () => {
    const { root, props, classes } = createFakeRoot();
    applyResolvedTheme('dark', root);
    expect(classes.has('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
    expect(props.get('--color-bg-primary')).toBe(DARK_THEME.bg.primary);
    expect(props.get('--color-bg-canvas')).toBe(DARK_THEME.bg.primary);
    expect(props.get('--color-bg-elevated')).toBe(DARK_THEME.bg.elevated);
    expect(props.get('--color-text-primary')).toBe(DARK_THEME.text.primary);
    expect(props.get('--color-accent')).toBe('#58b2fa');
    expect(props.get('--color-cta-bg')).toBe('#2f6feb');
  });

  it('强调色前景与可读文字保持对比度', () => {
    expect(onAccentColor('#2563eb')).toBe('#ffffff');
    expect(onAccentColor('#f0f0f0')).toBe('#181818');
    expect(readableText('#2563eb', LIGHT_THEME)).toMatch(/^#[0-9a-f]{6}$/);
    expect(readableText('#58b2fa', DARK_THEME)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
