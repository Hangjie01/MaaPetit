/**
 * 今日菜市时段计算的纯函数层（替代 accountStateStore 的 holdout）。
 *
 * 上游用桌面端账号状态里的游戏服务器（GameServer）计算时段；离线版只依赖
 * 本地时间 + 本地设置中的时区服，不读取任何账号 / 网络 / Tauri 状态。
 * 时段常量取自 cropPlanting.ts 的 CROP_MARKET_CONSTANTS.resetHours（12:00 / 20:00），
 * 每日重置时刻固定为 06:00。
 */

export const GAME_SERVER_IDS = ['cn', 'asia', 'us', 'eu', 'cht'] as const;
export type GameServer = (typeof GAME_SERVER_IDS)[number];

/** Fixed UTC offsets from the in-game Weather Clock, independent of host DST. */
export const SERVER_UTC_HOURS: Record<GameServer, number> = {
  cn: 8, asia: 8, us: -5, eu: 1, cht: 8,
};

export const PETIT_DAILY_RESET_HOUR = 6;
/** 与 CROP_MARKET_CONSTANTS.resetHours 一致：12:00 午市、20:00 晚市。 */
export const PETIT_CROP_PRICE_HOURS = [12, 20] as const;
export const HOUR_MS = 60 * 60 * 1000;

export type MarketPeriod = 'morning' | 'midday' | 'evening';

export interface CropMarketWindow {
  period: MarketPeriod;
  nextPeriod: MarketPeriod;
  labelKey: string;
  nextLabelKey: string;
  nextShortLabelKey: string;
  /** 距离下一时段（或次日早市）的毫秒数。 */
  countdownMs: number;
}

export type MarketTranslate = (key: string, options?: Record<string, unknown>) => string;

export function isGameServer(value: unknown): value is GameServer {
  return typeof value === 'string' && (GAME_SERVER_IDS as readonly string[]).includes(value);
}

/** 游戏日：以服务器 06:00 为日的边界（UTC 方法读取平移到服务器时区的钟）。 */
export function gameDay(now = Date.now(), server: GameServer = 'cn'): Date {
  return new Date(now + (SERVER_UTC_HOURS[server] - PETIT_DAILY_RESET_HOUR) * HOUR_MS);
}

export function petitServerDayKey(now = Date.now(), server: GameServer = 'cn'): string {
  return gameDay(now, server).toISOString().slice(0, 10);
}

/** 距服务器下一次整点的毫秒数（`hour` 为服务器当地时间 0–23）。 */
export function serverTimeUntilHour(now: number, hour: number, server: GameServer): number {
  const serverNow = now + SERVER_UTC_HOURS[server] * HOUR_MS;
  const next = new Date(serverNow);
  next.setUTCHours(hour, 0, 0, 0);
  if (next.getTime() <= serverNow) next.setUTCDate(next.getUTCDate() + 1);
  return next.getTime() - serverNow;
}

export function countdownParts(ms: number): { hours: number; minutes: number } {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000));
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

export function formatCountdownMs(ms: number, t: MarketTranslate): string {
  const { hours, minutes } = countdownParts(ms);
  const paddedMinutes = String(minutes).padStart(2, '0');
  return hours > 0
    ? t('cropWorkbench.market.countdownHM', { hours, minutes: paddedMinutes })
    : t('cropWorkbench.market.countdownM', { minutes });
}

export function cropMarketWindow(now = Date.now(), server: GameServer = 'cn'): CropMarketWindow {
  const hour = new Date(now + SERVER_UTC_HOURS[server] * HOUR_MS).getUTCHours();
  const [midday, evening] = PETIT_CROP_PRICE_HOURS;
  if (hour >= evening || hour < PETIT_DAILY_RESET_HOUR) {
    return {
      period: 'evening',
      nextPeriod: 'morning',
      labelKey: 'cropWorkbench.market.evening',
      nextLabelKey: 'cropWorkbench.market.nextMorning',
      nextShortLabelKey: 'cropWorkbench.market.morning',
      countdownMs: serverTimeUntilHour(now, PETIT_DAILY_RESET_HOUR, server),
    };
  }
  if (hour >= midday) {
    return {
      period: 'midday',
      nextPeriod: 'evening',
      labelKey: 'cropWorkbench.market.midday',
      nextLabelKey: 'cropWorkbench.market.nextEvening',
      nextShortLabelKey: 'cropWorkbench.market.evening',
      countdownMs: serverTimeUntilHour(now, evening, server),
    };
  }
  return {
    period: 'morning',
    nextPeriod: 'midday',
    labelKey: 'cropWorkbench.market.morning',
    nextLabelKey: 'cropWorkbench.market.nextMidday',
    nextShortLabelKey: 'cropWorkbench.market.midday',
    countdownMs: serverTimeUntilHour(now, midday, server),
  };
}

export interface CropMarketWindowInfo {
  period: MarketPeriod;
  nextPeriod: MarketPeriod;
  label: string;
  nextLabel: string;
  nextShortLabel: string;
  countdown: string;
  countdownMs: number;
}

/** 给界面直接展示的文案对象：计算仍是纯函数，翻译函数由调用方传入。 */
export function cropMarketWindowInfo(
  now = Date.now(),
  server: GameServer = 'cn',
  t: MarketTranslate = (key) => key,
): CropMarketWindowInfo {
  const window = cropMarketWindow(now, server);
  return {
    period: window.period,
    nextPeriod: window.nextPeriod,
    label: t(window.labelKey),
    nextLabel: t(window.nextLabelKey),
    nextShortLabel: t(window.nextShortLabelKey),
    countdown: formatCountdownMs(window.countdownMs, t),
    countdownMs: window.countdownMs,
  };
}
