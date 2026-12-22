/**
 * 主题层（FR-04）：亮 / 暗 / 跟随系统 三态，复用上游 CSS 变量。
 *
 * - 预设取自上游 themes/presets（light / dark / 默认强调色 quece）
 * - 运行时仅写入 CSS 自定义属性并切换 html.dark，不改任何业务组件
 * - 不加载远程字体 / 图片，主题切换完全本地完成
 */
import type { ThemePreference } from './settings';

export type ResolvedTheme = 'light' | 'dark';

interface ModeTheme {
  bg: {
    primary: string; secondary: string; tertiary: string; hover: string; active: string;
    switchOff: string; chrome: string; elevated: string; log: string;
  };
  text: { primary: string; secondary: string; tertiary: string; muted: string };
  border: { default: string; strong: string; chrome: string };
  shadow: { sm: string; md: string; lg: string };
}

interface AccentTheme {
  default: string;
  hover: string;
  secondary: string;
  light: string;
  lightDark: string;
  dark?: { default?: string; hover?: string; secondary?: string; cta?: string; ctaHover?: string };
}

export const LIGHT_THEME: ModeTheme = {
  bg: {
    primary: '#f8f8f8', secondary: '#ffffff', tertiary: '#efefef', hover: '#00000012',
    active: '#00000020', switchOff: '#898989', chrome: '#efefef', elevated: '#ffffff', log: '#f8f8f8',
  },
  text: { primary: '#191919', secondary: '#535353', tertiary: '#606060', muted: '#606060' },
  border: { default: '#00000019', strong: '#00000030', chrome: '#00000019' },
  shadow: {
    sm: '0 1px 2px rgb(0 0 0 / 0.04)',
    md: '0 1px 3px rgb(0 0 0 / 0.06), 0 10px 28px -6px rgb(0 0 0 / 0.14)',
    lg: '0 2px 6px rgb(0 0 0 / 0.08), 0 20px 44px -10px rgb(0 0 0 / 0.2)',
  },
};

export const DARK_THEME: ModeTheme = {
  bg: {
    primary: '#181818', secondary: '#212121', tertiary: '#2b2b2b', hover: '#ffffff17',
    active: '#ffffff26', switchOff: '#757575', chrome: '#212121', elevated: '#282828', log: '#181818',
  },
  text: { primary: '#f0f0f0', secondary: '#cacaca', tertiary: '#a6a6a6', muted: '#9c9c9c' },
  border: { default: '#ffffff12', strong: '#ffffff29', chrome: '#ffffff12' },
  shadow: {
    sm: '0 1px 2px rgb(0 0 0 / 0.24)',
    md: '0 12px 32px rgb(0 0 0 / 0.48)',
    lg: '0 20px 48px rgb(0 0 0 / 0.58)',
  },
};

/** 默认强调色：沿用上游 DEFAULT_ACCENT = quece（鹊可羽蓝）。 */
export const DEFAULT_ACCENT: AccentTheme = {
  default: '#2563eb',
  hover: '#1d4ed8',
  secondary: '#e47f8e',
  light: '#e8f0fe',
  lightDark: '#1a2d40',
  dark: { default: '#58b2fa', hover: '#7cc4ff', secondary: '#f49ca9', cta: '#2f6feb', ctaHover: '#2660d6' },
};

const SEMANTIC_COLORS = {
  light: {
    success: '#047857', warning: '#d97706', error: '#dc2626', dangerCta: '#dc2626',
    gold: '#eab308', purple: '#7c3aed', radiant: '#db2777', backdrop: 'rgba(0, 0, 0, 0.36)',
  },
  dark: {
    success: '#6fd39e', warning: '#f0c875', error: '#f59891', dangerCta: '#d13438',
    gold: '#f0c45c', purple: '#b197fc', radiant: '#f58eb2', backdrop: 'rgba(0, 0, 0, 0.56)',
  },
} as const;

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

export const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: '亮色' },
  { value: 'dark', label: '暗色' },
  { value: 'system', label: '跟随系统' },
];

export function resolveThemeMode(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function nextThemePreference(current: ThemePreference): ThemePreference {
  if (current === 'system') return 'light';
  if (current === 'light') return 'dark';
  return 'system';
}

export function themePreferenceLabel(preference: ThemePreference): string {
  return THEME_OPTIONS.find((option) => option.value === preference)?.label ?? '跟随系统';
}

function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  const trimmed = hex?.trim() ?? '';
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function relativeLuminance(hex: string): number {
  if (!HEX_COLOR_RE.test(hex)) return 0.5;
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** 强调色底上的前景文字：优先白色，其次深色，最后黑色。 */
export function onAccentColor(hex: string): string {
  if (contrastRatio('#ffffff', hex) >= 4.5) return '#ffffff';
  return contrastRatio('#181818', hex) >= 4.5 ? '#181818' : '#000000';
}

/** 在给定模式的全部表面色上都达到 4.5:1 对比度的前提下，尽量保留原色相。 */
export function readableText(color: string, mode: ModeTheme): string {
  const surfaces = [
    mode.bg.primary, mode.bg.secondary, mode.bg.tertiary,
    mode.bg.chrome, mode.bg.elevated, mode.bg.log,
  ];
  const primary = mode.text.primary;
  const source = sanitizeHexColor(color, primary);
  for (let step = 0; step < 20; step++) {
    const candidate = '#' + [1, 3, 5].map((offset) => {
      const from = parseInt(source.slice(offset, offset + 2), 16);
      const to = parseInt(primary.slice(offset, offset + 2), 16);
      return Math.round(from + ((to - from) * step) / 20).toString(16).padStart(2, '0');
    }).join('');
    if (surfaces.every((bg) => contrastRatio(candidate, bg) >= 4.5)) return candidate;
  }
  return primary;
}

function resolveCtaColors(accent: AccentTheme, isDark: boolean): {
  bg: string; hover: string; text: string; hoverText: string;
} {
  const dark = isDark ? accent.dark : undefined;
  const bg = sanitizeHexColor(dark?.cta ?? accent.default, DEFAULT_ACCENT.default);
  const hover = sanitizeHexColor(dark?.ctaHover ?? accent.hover, DEFAULT_ACCENT.hover);
  return { bg, hover, text: onAccentColor(bg), hoverText: onAccentColor(hover) };
}

/**
 * 将解析后的明暗模式写入根元素 CSS 变量（不触发任何网络 / 存储副作用）。
 */
export function applyResolvedTheme(mode: ResolvedTheme, root: HTMLElement = document.documentElement): void {
  const isDark = mode === 'dark';
  const theme = isDark ? DARK_THEME : LIGHT_THEME;
  const accent = DEFAULT_ACCENT;

  root.classList.toggle('dark', isDark);
  root.style.colorScheme = mode;

  const set = (name: string, value: string) => root.style.setProperty(name, value);

  const bgCanvas = theme.bg.primary;
  const bgPanel = isDark ? theme.bg.secondary : theme.bg.tertiary;
  const bgChrome = theme.bg.chrome ?? bgPanel;
  const bgElevated = theme.bg.elevated ?? (isDark ? theme.bg.tertiary : theme.bg.secondary);
  const bgLog = theme.bg.log ?? bgPanel;

  set('--color-bg-primary', theme.bg.primary);
  set('--color-bg-secondary', theme.bg.secondary);
  set('--color-bg-tertiary', theme.bg.tertiary);
  set('--color-bg-hover', theme.bg.hover);
  set('--color-bg-active', theme.bg.active);
  set('--color-switch-off', theme.bg.switchOff);
  set('--color-bg-canvas', bgCanvas);
  set('--color-bg-panel', bgPanel);
  set('--color-bg-chrome', bgChrome);
  set('--color-bg-elevated', bgElevated);
  set('--color-log-bg', bgLog);

  set('--color-text-primary', theme.text.primary);
  set('--color-text-secondary', theme.text.secondary);
  set('--color-text-tertiary', theme.text.tertiary);
  set('--color-text-muted', theme.text.muted);

  set('--color-border', theme.border.default);
  set('--color-border-strong', theme.border.strong);
  set('--color-border-chrome', theme.border.chrome ?? theme.border.default);

  set('--shadow-sm', theme.shadow.sm);
  set('--shadow-md', theme.shadow.md);
  set('--shadow-lg', theme.shadow.lg);

  const accentColor = isDark ? accent.dark?.default ?? accent.default : accent.default;
  const accentHover = isDark ? accent.dark?.hover ?? accent.hover : accent.hover;
  const cta = resolveCtaColors(accent, isDark);
  const accentText = readableText(accentColor, theme);

  set('--color-accent-text', accentText);
  set('--color-accent-hover-text', readableText(accentHover, theme));
  set('--color-accent', accentColor);
  set('--color-accent-hover', accentHover);
  set('--color-accent-light', isDark ? accent.lightDark : accent.light);
  set('--color-on-accent', onAccentColor(accentColor));
  set('--color-on-accent-hover', onAccentColor(accentHover));
  set('--color-accent-secondary', (isDark ? accent.dark?.secondary : accent.secondary) ?? accentColor);
  set('--color-cta-bg', cta.bg);
  set('--color-cta-hover', cta.hover);
  set('--color-cta-text', cta.text);
  set('--color-cta-hover-text', cta.hoverText);

  const semantic = isDark ? SEMANTIC_COLORS.dark : SEMANTIC_COLORS.light;
  set('--color-success', semantic.success);
  set('--color-on-success', onAccentColor(semantic.success));
  set('--color-success-text', readableText(semantic.success, theme));
  set('--color-info', accentColor);
  set('--color-warning', semantic.warning);
  set('--color-on-warning', onAccentColor(semantic.warning));
  set('--color-warning-text', readableText(semantic.warning, theme));
  set('--color-error', semantic.error);
  set('--color-on-error', onAccentColor(semantic.error));
  set('--color-error-text', readableText(semantic.error, theme));
  set('--color-danger-cta', semantic.dangerCta);
  set('--color-danger-cta-text', '#ffffff');
  set('--color-gold', semantic.gold);
  set('--color-purple', semantic.purple);
  set('--color-radiant', semantic.radiant);
  set('--color-kbd-bg', bgElevated);
  set('--color-kbd-border', theme.border.strong);
  set('--color-kbd-text', theme.text.secondary);
  set('--color-backdrop', semantic.backdrop);
  set('--color-log-info', accentText);
}

/** 跟随系统主题的事件订阅；在无 matchMedia 的环境中返回空清理函数。 */
export function watchSystemPrefersDark(listener: (prefersDark: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const handleChange = (event: MediaQueryListEvent) => listener(event.matches);
  query.addEventListener('change', handleChange);
  return () => query.removeEventListener('change', handleChange);
}

export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
