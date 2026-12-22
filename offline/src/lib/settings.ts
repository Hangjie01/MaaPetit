/**
 * 本地设置（替代桌面端 appStore 中与工作台相关的少数字段）。
 * - server：菜市时区服，默认 cn（UTC+8）
 * - theme：亮 / 暗 / 跟随系统，默认跟随系统（D3 主题层消费）
 * - interfaceMotionEnabled：界面动效开关，默认开启
 */
import { create } from 'zustand';
import { readStoredJson, removeStored, writeStoredJson } from './storage';
import { isGameServer, type GameServer } from './marketWindow';

export const SETTINGS_KEY = 'settings-v1';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface LocalSettingsValues {
  server: GameServer;
  theme: ThemePreference;
  interfaceMotionEnabled: boolean;
}

export const DEFAULT_SETTINGS: Readonly<LocalSettingsValues> = Object.freeze({
  server: 'cn',
  theme: 'system',
  interfaceMotionEnabled: true,
});

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function sanitizeSettings(value: unknown): LocalSettingsValues {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_SETTINGS };
  const raw = value as Partial<Record<keyof LocalSettingsValues, unknown>>;
  return {
    server: isGameServer(raw.server) ? raw.server : DEFAULT_SETTINGS.server,
    theme: isThemePreference(raw.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
    interfaceMotionEnabled: typeof raw.interfaceMotionEnabled === 'boolean'
      ? raw.interfaceMotionEnabled
      : DEFAULT_SETTINGS.interfaceMotionEnabled,
  };
}

export function loadLocalSettings(): LocalSettingsValues {
  return sanitizeSettings(readStoredJson<unknown>(SETTINGS_KEY, null));
}

export function persistLocalSettings(values: LocalSettingsValues): boolean {
  return writeStoredJson(SETTINGS_KEY, values);
}

export interface LocalSettingsState extends LocalSettingsValues {
  setServer: (server: GameServer) => void;
  setTheme: (theme: ThemePreference) => void;
  setInterfaceMotionEnabled: (enabled: boolean) => void;
  resetSettings: () => void;
}

function commit(set: (partial: Partial<LocalSettingsState>) => void, values: LocalSettingsValues): void {
  persistLocalSettings(values);
  set(values);
}

export const useLocalSettings = create<LocalSettingsState>()((set, get) => ({
  ...loadLocalSettings(),
  setServer: (server) => {
    if (!isGameServer(server) || get().server === server) return;
    commit(set, { server, theme: get().theme, interfaceMotionEnabled: get().interfaceMotionEnabled });
  },
  setTheme: (theme) => {
    if (!isThemePreference(theme) || get().theme === theme) return;
    commit(set, { server: get().server, theme, interfaceMotionEnabled: get().interfaceMotionEnabled });
  },
  setInterfaceMotionEnabled: (enabled) => {
    if (get().interfaceMotionEnabled === enabled) return;
    commit(set, { server: get().server, theme: get().theme, interfaceMotionEnabled: enabled });
  },
  resetSettings: () => {
    removeStored(SETTINGS_KEY);
    set({ ...DEFAULT_SETTINGS });
  },
}));
