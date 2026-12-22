/**
 * 壳层 hash 路由：不引第三方依赖，静态托管零配置、无需服务端重写（FR-02）。
 *
 * 合法路由：
 * - #/crop/handbook | radiant | fertilizer | market
 * - #/flower/recipes | solver
 * - #/about
 *
 * 空 hash / 未知路由回退：上次使用的工具（本地记忆，FR-01），首访为作物工作台。
 */
import { readStoredRaw, writeStoredRaw } from './storage';

export const CROP_ROUTE_TABS = ['handbook', 'radiant', 'fertilizer', 'market'] as const;
export type CropRouteTab = (typeof CROP_ROUTE_TABS)[number];

export const FLOWER_ROUTE_TABS = ['recipes', 'solver'] as const;
export type FlowerRouteTab = (typeof FLOWER_ROUTE_TABS)[number];

export type ToolId = 'crop' | 'flower';

export type AppRoute =
  | { tool: 'crop'; tab: CropRouteTab }
  | { tool: 'flower'; tab: FlowerRouteTab }
  | { tool: 'about' };

/** 上次使用的工具（仅记录工具，不记录具体页签；刷新由 hash 保持当前页签）。 */
export const LAST_TOOL_KEY = 'last-tool-v1';

export const DEFAULT_CROP_ROUTE: AppRoute = { tool: 'crop', tab: 'handbook' };
export const DEFAULT_FLOWER_ROUTE: AppRoute = { tool: 'flower', tab: 'recipes' };

export function isCropRouteTab(value: unknown): value is CropRouteTab {
  return typeof value === 'string' && (CROP_ROUTE_TABS as readonly string[]).includes(value);
}

export function isFlowerRouteTab(value: unknown): value is FlowerRouteTab {
  return typeof value === 'string' && (FLOWER_ROUTE_TABS as readonly string[]).includes(value);
}

export function defaultRouteForTool(tool: ToolId): AppRoute {
  return tool === 'flower' ? { ...DEFAULT_FLOWER_ROUTE } : { ...DEFAULT_CROP_ROUTE };
}

export function routeToHash(route: AppRoute): string {
  if (route.tool === 'about') return '#/about';
  return `#/${route.tool}/${route.tab}`;
}

/** 解析 hash；空串、未知路径、未知页签统一返回 null，由调用方决定回退。 */
export function parseHash(hash: string): AppRoute | null {
  const cleaned = hash.trim().replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
  if (!cleaned) return null;
  const parts = cleaned.split('/');
  if (parts.length === 1 && parts[0] === 'about') return { tool: 'about' };
  if (parts.length !== 2) return null;
  const [tool, tab] = parts;
  if (tool === 'crop' && isCropRouteTab(tab)) return { tool: 'crop', tab };
  if (tool === 'flower' && isFlowerRouteTab(tab)) return { tool: 'flower', tab };
  return null;
}

export function loadLastTool(): ToolId {
  return readStoredRaw(LAST_TOOL_KEY) === 'flower' ? 'flower' : 'crop';
}

export function saveLastTool(tool: ToolId): void {
  writeStoredRaw(LAST_TOOL_KEY, tool);
}

/** 首次进入 / 未知路由时的解析结果：优先本地记忆的上次工具，缺省进作物工作台。 */
export function resolveFallbackRoute(lastTool: ToolId = loadLastTool()): AppRoute {
  return defaultRouteForTool(lastTool === 'flower' ? 'flower' : 'crop');
}

/** 纯函数：给定当前 hash 与上次工具，得出应落地并写回地址栏的路由。 */
export function resolveInitialRoute(hash: string, lastTool: ToolId = loadLastTool()): AppRoute {
  return parseHash(hash) ?? resolveFallbackRoute(lastTool);
}
