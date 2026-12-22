import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeStorage } from './helpers/fakeStorage';

async function loadModule() {
  return import('@/lib/settings');
}

describe('本地设置', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('localStorage', createFakeStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('默认 cn / 跟随系统 / 开启动效', async () => {
    const { useLocalSettings, DEFAULT_SETTINGS } = await loadModule();
    expect(DEFAULT_SETTINGS).toEqual({ server: 'cn', theme: 'system', interfaceMotionEnabled: true });
    expect(useLocalSettings.getState()).toMatchObject(DEFAULT_SETTINGS);
  });

  it('设置写入 xingdao:settings-v1，重新加载后保留', async () => {
    const first = await loadModule();
    first.useLocalSettings.getState().setServer('us');
    first.useLocalSettings.getState().setTheme('dark');
    first.useLocalSettings.getState().setInterfaceMotionEnabled(false);
    expect(JSON.parse(localStorage.getItem('xingdao:settings-v1')!)).toEqual({
      server: 'us', theme: 'dark', interfaceMotionEnabled: false,
    });

    vi.resetModules();
    const second = await loadModule();
    expect(second.useLocalSettings.getState()).toMatchObject({
      server: 'us', theme: 'dark', interfaceMotionEnabled: false,
    });
  });

  it('非法存储值回退到默认值，非法 setter 参数被忽略', async () => {
    vi.stubGlobal('localStorage', createFakeStorage({
      'xingdao:settings-v1': JSON.stringify({ server: 'mars', theme: 'neon', interfaceMotionEnabled: 'yes' }),
    }));
    const { useLocalSettings } = await loadModule();
    expect(useLocalSettings.getState()).toMatchObject({ server: 'cn', theme: 'system', interfaceMotionEnabled: true });

    useLocalSettings.getState().setServer('us');
    useLocalSettings.getState().setServer('mars' as never);
    expect(useLocalSettings.getState().server).toBe('us');
    expect(localStorage.getItem('xingdao:settings-v1')).toContain('"us"');
  });

  it('resetSettings 清掉持久化并恢复默认值', async () => {
    const { useLocalSettings } = await loadModule();
    useLocalSettings.getState().setServer('eu');
    useLocalSettings.getState().resetSettings();
    expect(useLocalSettings.getState()).toMatchObject({ server: 'cn', theme: 'system', interfaceMotionEnabled: true });
    expect(localStorage.getItem('xingdao:settings-v1')).toBeNull();
  });
});
