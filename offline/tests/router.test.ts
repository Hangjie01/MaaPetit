import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CROP_ROUTE_TABS, DEFAULT_CROP_ROUTE, DEFAULT_FLOWER_ROUTE, FLOWER_ROUTE_TABS, LAST_TOOL_KEY,
  defaultRouteForTool, loadLastTool, parseHash, resolveFallbackRoute, resolveInitialRoute,
  routeToHash, saveLastTool, type AppRoute,
} from '@/lib/router';
import { createFakeStorage } from './helpers/fakeStorage';

describe('hash 路由解析与生成', () => {
  it('合法路由双向映射', () => {
    const routes: AppRoute[] = [
      ...CROP_ROUTE_TABS.map((tab) => ({ tool: 'crop' as const, tab })),
      ...FLOWER_ROUTE_TABS.map((tab) => ({ tool: 'flower' as const, tab })),
      { tool: 'about' },
    ];
    for (const route of routes) {
      expect(parseHash(routeToHash(route))).toEqual(route);
    }
    expect(routeToHash({ tool: 'crop', tab: 'handbook' })).toBe('#/crop/handbook');
    expect(routeToHash({ tool: 'crop', tab: 'market' })).toBe('#/crop/market');
    expect(routeToHash({ tool: 'flower', tab: 'solver' })).toBe('#/flower/solver');
    expect(routeToHash({ tool: 'about' })).toBe('#/about');
  });

  it('容忍大小写、缺失 # 与多余斜杠', () => {
    expect(parseHash('/crop/radiant')).toEqual({ tool: 'crop', tab: 'radiant' });
    expect(parseHash('#CROP/Fertilizer/')).toEqual({ tool: 'crop', tab: 'fertilizer' });
    expect(parseHash('  #/flower/recipes  ')).toEqual({ tool: 'flower', tab: 'recipes' });
    expect(parseHash('#/About')).toEqual({ tool: 'about' });
  });

  it('未知路由与空 hash 返回 null', () => {
    for (const bad of ['', '#', '#/', '#/crop', '#/crop/unknown', '#/flower/cooking', '#/crop/handbook/extra', '#/about/x', '#/flower/dye']) {
      expect(parseHash(bad), bad).toBeNull();
    }
  });
});

describe('默认路由与上次使用工具', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('首访与无记忆时回退到作物工作台', () => {
    expect(resolveFallbackRoute('crop')).toEqual(DEFAULT_CROP_ROUTE);
    expect(resolveFallbackRoute('flower')).toEqual(DEFAULT_FLOWER_ROUTE);
    expect(resolveInitialRoute('', 'crop')).toEqual({ tool: 'crop', tab: 'handbook' });
    expect(resolveInitialRoute('#/nope', 'flower')).toEqual({ tool: 'flower', tab: 'recipes' });
  });

  it('合法 hash 优先于上次工具', () => {
    expect(resolveInitialRoute('#/crop/market', 'flower')).toEqual({ tool: 'crop', tab: 'market' });
    expect(resolveInitialRoute('#/flower/solver', 'crop')).toEqual({ tool: 'flower', tab: 'solver' });
    expect(defaultRouteForTool('flower')).toEqual({ tool: 'flower', tab: 'recipes' });
  });

  it('上次工具写入 xingdao: 前缀的本地存储', () => {
    const storage = createFakeStorage();
    vi.stubGlobal('localStorage', storage);
    expect(loadLastTool()).toBe('crop');
    saveLastTool('flower');
    expect(storage.getItem(`xingdao:${LAST_TOOL_KEY}`)).toBe('flower');
    expect(loadLastTool()).toBe('flower');
    saveLastTool('crop');
    expect(loadLastTool()).toBe('crop');
  });

  it('非法存储值按首访处理', () => {
    vi.stubGlobal('localStorage', createFakeStorage({ [`xingdao:${LAST_TOOL_KEY}`]: 'unknown' }));
    expect(loadLastTool()).toBe('crop');
  });
});
