import { describe, expect, it } from 'vitest';
import {
  SW_FILENAME,
  SW_SKIP_WAITING,
  UPDATE_DISMISS_LABEL,
  UPDATE_READY_COPY,
  isServiceWorkerSupported,
  resolveServiceWorkerUrls,
} from '@/lib/pwa';

describe('PWA 配置辅助（FR-30 / FR-31 / FR-33）', () => {
  it('根路径部署时 sw 与 scope 均落在站点根', () => {
    expect(resolveServiceWorkerUrls('https://example.com/')).toEqual({
      url: 'https://example.com/sw.js',
      scope: 'https://example.com/',
    });
    expect(resolveServiceWorkerUrls('https://example.com/index.html')).toEqual({
      url: 'https://example.com/sw.js',
      scope: 'https://example.com/',
    });
  });

  it('子路径部署时相对 document.baseURI 解析，不丢失前缀', () => {
    expect(resolveServiceWorkerUrls('https://example.com/xingdao/')).toEqual({
      url: 'https://example.com/xingdao/sw.js',
      scope: 'https://example.com/xingdao/',
    });
    expect(resolveServiceWorkerUrls('https://example.com/xingdao/index.html')).toEqual({
      url: 'https://example.com/xingdao/sw.js',
      scope: 'https://example.com/xingdao/',
    });
  });

  it('更新提示文案与非自动刷新约定常量保持稳定', () => {
    expect(SW_FILENAME).toBe('sw.js');
    expect(SW_SKIP_WAITING).toBe('SKIP_WAITING');
    expect(UPDATE_READY_COPY).toBe('有新版本，点击刷新');
    expect(UPDATE_DISMISS_LABEL).toBe('忽略本次更新');
  });

  it('无 navigator 环境判定为不支持并安全降级', () => {
    expect(isServiceWorkerSupported()).toBe(false);
  });
});
