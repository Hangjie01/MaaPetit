import { LocalItemGlyph, type LocalItemGlyphProps } from '@/components/LocalItemGlyph';

/**
 * 图鉴物品图标（离线版）。
 * 保留原组件的 props 形态与调用点，内部改为本地生成的缩写色块，
 * 不加载远程图标，也不再携带图标 URL 解析分支。
 */
export type HandbookItemIconProps = LocalItemGlyphProps;

export function HandbookItemIcon(props: HandbookItemIconProps) {
  return <LocalItemGlyph {...props} />;
}
