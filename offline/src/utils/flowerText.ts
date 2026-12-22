/**
 * 花朵数据的轻量文本工具：只依赖 2.4KB 的花色中文名索引与固定文案键，
 * 不引入 flowerHybrid / flowerDetails / handbookStarsea 等大模块。
 * 作物工作台展示「可用花朵」跳转时走这里，避免作物工具增量包被花朵数据拖大。
 */
import displayNames from '@/data/flowerDisplayNames.json';
import { uiLanguage } from '@/i18n';

/** 花艺数据（flowerDetails.json）中固定中文短语 → flowerWorkbench 文案键。 */
const FLOWER_TEXT_KEYS: Readonly<Record<string, string>> = {
  '中文 Wiki': 'sourceChineseWiki',
  '英文 Wiki': 'sourceEnglishWiki',
  'PetitPlanet.ink': 'sourcePetitPlanet',
  'GameNavi': 'sourceGameNavi',
  'PetitPlanetDex': 'sourcePetitPlanetDex',
  格连商店: 'seedShopGlenn',
  碎钱: 'currencyCoins',
  完成友邻事件: 'sourceNeighborEvent',
  开启禾夏星海旅行惊喜箱可能获得: 'sourceHexiaBox',
  开启塔法星海旅行惊喜箱可能获得: 'sourceTaffehBox',
  开启沐雪季星海旅行惊喜箱可能获得: 'sourceSnowBox',
};

const DISPLAY_NAMES: Readonly<Record<string, string>> = displayNames;

/** 离线版仅简体中文：数据原文可直接展示。 */
export function readsFlowerDataText(_language?: string): boolean {
  return uiLanguage(_language).toLowerCase().startsWith('zh');
}

export function localizeFlowerText(
  text: string,
  t: (key: string) => string,
  language?: string,
): string | undefined {
  const key = FLOWER_TEXT_KEYS[text];
  if (key) return t(`flowerWorkbench.${key}`);
  return readsFlowerDataText(language ?? uiLanguage()) ? text : undefined;
}

/** 花色展示名（如 `moon_rose:pink` → 粉月季），仅用于作物肥料材料的花色跳转标签。 */
export function flowerDisplayName(family: string, color: string): string {
  return DISPLAY_NAMES[`${family}:${color}`] ?? color;
}
