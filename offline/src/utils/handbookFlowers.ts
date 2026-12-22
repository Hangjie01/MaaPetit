import data from '@/data/handbook/flowerDetails.json';
import { FLOWER_FAMILIES, flowerKey, getFamilyColorTiers, getFlowerIconName, type FlowerColorId, type FlowerFamilyId } from './flowerHybrid';
import { handbookName } from './handbook';
import { isletById } from './handbookStarsea';
import type { FlowerInventory } from './flowerBoard';

interface FlowerDetails {
  family: FlowerFamilyId;
  sourceId: string;
  /** 花色中文名，如「白」「奶桃」 */
  color: string;
  quality: string;
  itemId: number;
  price: number;
  description: string;
  seed?: { sources?: string[]; shops?: { name: string; prices: number[]; currency: string }[] };
  uses: { diy: string[]; gifts: { love?: string[]; like?: string[] } };
  acquisition: { id: string; name: string }[];
  ruleMeta: { parents: string[] | null; sources?: string[]; confidence?: string; dispute?: string; alternatives?: string[][] }[];
}

export const flowerDetails = data.variants as unknown as Readonly<Record<string, FlowerDetails>>;
export const flowerPinyin: Readonly<Record<string, string>> = data.pinyin;
export const flowerGuide = data.guideSections;

export const flowerTargets = new Map(FLOWER_FAMILIES.flatMap(({ id: family }) =>
  getFamilyColorTiers(family).map(({ color }) => {
    const entry = getFlowerDetails(family, color);
    return [entry?.sourceId ?? flowerKey(family, color), { family, color }] as const;
  }),
));

/** The Chinese name flowerDetails.json is keyed by (the handbook drops 「大花」 from 大花马齿苋). */
function flowerDetailsName(family: FlowerFamilyId, color: FlowerColorId) {
  const name = getFlowerIconName(family, color);
  return family === 'portulaca' ? name.replace('大花马齿苋', '马齿苋') : name;
}

export function getFlowerDetails(family: FlowerFamilyId, color: FlowerColorId) {
  return flowerDetails[flowerDetailsName(family, color)];
}

const GLENN_SHOP = '格连商店';

/** Flowers whose seeds the 格连商店 sells: as many as needed, so their stock is never counted. */
export const SHOP_FLOWER_KEYS: ReadonlySet<string> = new Set(FLOWER_FAMILIES.flatMap(({ id: family }) =>
  getFamilyColorTiers(family)
    .filter(({ color }) => getFlowerDetails(family, color)?.seed?.shops?.some(({ name }) => name === GLENN_SHOP))
    .map(({ color }) => flowerKey(family, color)),
));

export function isShopFlower(family: FlowerFamilyId, color: FlowerColorId): boolean {
  return SHOP_FLOWER_KEYS.has(flowerKey(family, color));
}

/** The seed's item name in the 格连商店（商店种子名，用于显示与图鉴对照）。 */
export function shopSeedName(family: FlowerFamilyId, color: FlowerColorId): string | null {
  return isShopFlower(family, color) ? `${flowerDetailsName(family, color)}种子` : null;
}

/** Stock with every shop flower unlimited, for everything that asks whether there are enough flowers. */
export function withShopFlowers(stock: FlowerInventory): FlowerInventory {
  const result = { ...stock };
  for (const key of SHOP_FLOWER_KEYS) result[key] = Infinity;
  return result;
}

export { localizeFlowerText, readsFlowerDataText } from './flowerText';

/** Islet names come from the Starsea catalog; Vietnamese names come from viNames.json (gameta Starsea map). */
export function flowerIsletName(islet: { id: string; name: string }, language: string): string {
  const entry = isletById.get(islet.id);
  return entry ? handbookName(entry.names, language) : islet.name;
}
