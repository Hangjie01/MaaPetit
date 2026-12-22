import { describe, expect, it } from 'vitest';
import {
  PETIT_DAILY_RESET_HOUR,
  SERVER_UTC_HOURS,
  countdownParts,
  cropMarketWindow,
  cropMarketWindowInfo,
  formatCountdownMs,
  gameDay,
  isGameServer,
  petitServerDayKey,
  serverTimeUntilHour,
} from '@/lib/marketWindow';

const HOUR = 3_600_000;
const at = (iso: string) => Date.parse(iso);

const labels: Record<string, string> = {
  'cropWorkbench.market.morning': '早市',
  'cropWorkbench.market.midday': '午市',
  'cropWorkbench.market.evening': '晚市',
  'cropWorkbench.market.nextMorning': '06:00 早市',
  'cropWorkbench.market.nextMidday': '12:00 午市',
  'cropWorkbench.market.nextEvening': '20:00 晚市',
  'cropWorkbench.market.countdownHM': '{{hours}}时{{minutes}}分',
  'cropWorkbench.market.countdownM': '{{minutes}}分',
};
const t = (key: string, options?: Record<string, unknown>) =>
  (labels[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(options?.[name] ?? ''));

describe('菜市时段纯函数', () => {
  it('服务器时区表与上游一致，默认 cn = UTC+8', () => {
    expect(SERVER_UTC_HOURS).toEqual({ cn: 8, asia: 8, us: -5, eu: 1, cht: 8 });
    expect(PETIT_DAILY_RESET_HOUR).toBe(6);
    expect(isGameServer('cn')).toBe(true);
    expect(isGameServer('jp')).toBe(false);
  });

  it.each([
    // [UTC 时间, 期望时段, 期望下一时段, 期望倒计时毫秒]
    ['2026-01-01T00:00:00Z', 'morning', 'midday', 4 * HOUR],
    ['2026-01-01T03:59:00Z', 'morning', 'midday', 60_000],
    ['2026-01-01T04:00:00Z', 'midday', 'evening', 8 * HOUR],
    ['2026-01-01T11:59:00Z', 'midday', 'evening', 60_000],
    ['2026-01-01T12:00:00Z', 'evening', 'morning', 10 * HOUR],
    ['2026-01-01T21:59:00Z', 'evening', 'morning', 60_000],
    ['2026-01-01T22:00:00Z', 'morning', 'midday', 6 * HOUR],
  ] as const)('cn 时区 %s → %s', (iso, period, nextPeriod, countdownMs) => {
    const window = cropMarketWindow(at(iso), 'cn');
    expect(window.period).toBe(period);
    expect(window.nextPeriod).toBe(nextPeriod);
    expect(window.countdownMs).toBe(countdownMs);
    expect(window.labelKey).toBe(`cropWorkbench.market.${period}`);
  });

  it('不同时区服在同一时刻得到各自时段', () => {
    const now = at('2026-01-01T04:00:00Z');
    expect(cropMarketWindow(now, 'cn').period).toBe('midday');   // 12:00
    expect(cropMarketWindow(now, 'asia').period).toBe('midday'); // 12:00
    expect(cropMarketWindow(now, 'cht').period).toBe('midday');  // 12:00
    expect(cropMarketWindow(now, 'us').period).toBe('evening');  // 前一天 23:00
    expect(cropMarketWindow(now, 'eu').period).toBe('evening');  // 05:00（06:00 前算晚市）

    const afternoon = at('2026-01-01T17:00:00Z');
    expect(cropMarketWindow(afternoon, 'us').period).toBe('midday'); // 12:00
    expect(cropMarketWindow(at('2026-01-01T11:00:00Z'), 'eu').period).toBe('midday');
  });

  it('serverTimeUntilHour 跨日回绕且不返回负值', () => {
    expect(serverTimeUntilHour(at('2026-01-01T12:00:00Z'), 12, 'cn')).toBe(16 * HOUR);
    expect(serverTimeUntilHour(at('2026-01-01T12:00:00Z'), 20, 'cn')).toBe(24 * HOUR);
    expect(serverTimeUntilHour(at('2026-01-01T00:00:00Z'), 6, 'cn')).toBe(22 * HOUR);
  });

  it('倒计时格式化与 info 文案', () => {
    expect(countdownParts(4 * HOUR + 30_000)).toEqual({ hours: 4, minutes: 1 });
    expect(countdownParts(-5)).toEqual({ hours: 0, minutes: 0 });
    expect(formatCountdownMs(4 * HOUR + 30_000, t)).toBe('4时01分');
    expect(formatCountdownMs(60_000, t)).toBe('1分');
    expect(formatCountdownMs(0, t)).toBe('0分');

    expect(cropMarketWindowInfo(at('2026-01-01T00:00:00Z'), 'cn', t)).toMatchObject({
      period: 'morning',
      nextPeriod: 'midday',
      label: '早市',
      nextLabel: '12:00 午市',
      nextShortLabel: '午市',
      countdown: '4时00分',
      countdownMs: 4 * HOUR,
    });
    expect(cropMarketWindowInfo(at('2026-01-01T12:00:00Z'), 'cn', t)).toMatchObject({
      label: '晚市',
      nextLabel: '06:00 早市',
      countdown: '10时00分',
    });
  });

  it('游戏日以服务器 06:00 为界', () => {
    expect(gameDay(at('2026-01-01T21:59:00Z'), 'cn').toISOString().slice(0, 10)).toBe('2026-01-01');
    expect(petitServerDayKey(at('2026-01-01T21:59:00Z'), 'cn')).toBe('2026-01-01');
    expect(petitServerDayKey(at('2026-01-01T22:00:00Z'), 'cn')).toBe('2026-01-02');
  });
});
