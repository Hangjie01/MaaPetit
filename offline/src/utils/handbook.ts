import { uiLanguage } from '@/i18n';
import { readStoredRaw } from '@/lib/storage';
import { matchesPinyinQuery } from './pinyinSearch';

export interface HandbookNames {
  'zh-CN': string;
  'zh-TW': string;
  en: string;
}

/** 离线版只打包 zh-CN：保留上游多语言包的类型位，但不再加载任何外语言数据。 */
export type HandbookPackLocale = 'en' | 'zh-TW' | 'ja' | 'ko' | 'vi';

/**
 * 上游按语言返回对应图鉴语言包；离线版固定简体中文，始终返回 null（使用内嵌中文原名）。
 */
export function resolveHandbookPackLocale(_language: string): HandbookPackLocale | null {
  return null;
}

export function isVietnameseLanguage(_language: string): boolean {
  return uiLanguage(_language).toLowerCase().startsWith('vi');
}

export function getHandbookPackNames(_locale: HandbookPackLocale): Readonly<Record<string, string>> {
  return {};
}

export const VI_FLOWER_FAMILY_NAMES: Readonly<Record<string, string>> = {};

export function vietnameseName(_zhName: string | undefined | null): string | undefined {
  return undefined;
}

export function localizedPackName(_zhName: string | undefined | null, _language: string): string | undefined {
  return undefined;
}

export function localizedFlowerFamilyName(_familyId: string, _language: string): string | undefined {
  return undefined;
}

/** 友邻图鉴文本：离线版仅简体中文，原样返回。 */
export function neighborText(zhText: string, _language: string): string {
  return zhText;
}

export function hasNeighborText(_zhText: string, _language = 'zh-CN'): boolean {
  return true;
}

export function neighborBondUnlock(
  unlock: string,
  _t: (key: string, options?: Record<string, unknown>) => string,
  _language: string,
): string {
  return unlock;
}

/** 物品名：仅简体中文，中文名优先，缺省时回退英文备注。 */
export function localizedItemName(zhName: string, enName: string | undefined | null, _language: string): string {
  return zhName || enName || '';
}

export function handbookName(names: HandbookNames, _language: string): string {
  return names['zh-CN'];
}

export function handbookCreatureDescription(_id: string, description: HandbookNames, language: string): string {
  return handbookName(description, language);
}

export function handbookRecipeDescription(_zhName: string, description: HandbookNames, language: string): string {
  return handbookName(description, language);
}

export function matchesHandbookQuery(query: string, ...values: (string | undefined)[]): boolean {
  // 仅 zh-CN：只按中文原名与拼音匹配，不再查任何外语别名。
  return matchesPinyinQuery(query, ...values);
}

export function matchesProgress(mode: 'all' | 'missing' | 'owned', owned: boolean): boolean {
  return mode === 'all' || (mode === 'owned' ? owned : !owned);
}

export function readKnownProgress<T extends string | number>(key: string, ids: ReadonlySet<T>): Set<T> {
  try {
    const stored: unknown = JSON.parse(readStoredRaw(key) ?? '[]');
    if (Array.isArray(stored)) return new Set(stored.filter((id): id is T => ids.has(id)));
  } catch {
    // The in-memory catalog remains usable with unavailable or malformed storage.
  }
  return new Set();
}

export function daysUntilBirthday(month: number, day: number, today = new Date()): number {
  const year = today.getFullYear();
  const currentDay = Date.UTC(year, today.getMonth(), today.getDate());
  // Honor February 29 on the next leap year, using local calendar dates for the comparison.
  for (let offset = 0; offset <= 8; offset++) {
    const birthday = new Date(Date.UTC(year + offset, month - 1, day));
    if (birthday.getUTCMonth() === month - 1 && birthday.getTime() >= currentDay) {
      return (birthday.getTime() - currentDay) / 86_400_000;
    }
  }
  return 0;
}
