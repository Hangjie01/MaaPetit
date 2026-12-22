/**
 * 本地物品缩写徽章（LocalItemGlyph）。
 *
 * 原 HandbookItemIcon 会拼远程图标地址并在失败时回退；
 * 离线版不能发起任何网络请求，也不打包官方美术，因此改为：
 *   名称哈希 → 稳定色相 + 1–2 字缩写 → 内联 SVG。
 * 同一名称在任意设备、任意主题下得到同一颜色；不依赖随机数或远程资源。
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';

export interface LocalItemGlyphProps {
  name: string;
  label?: string;
  size?: number;
  rounded?: boolean;
  className?: string;
  fallbackIcon?: ReactNode;
}

/** FNV-1a 32 位哈希，保证跨运行稳定。 */
export function glyphHash(name: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function glyphHue(name: string): number {
  return glyphHash(name) % 360;
}

/** 中文取前两个汉字；其他文字取前两个字母并大写。 */
export function glyphInitials(name: string): string {
  const stripped = name.replace(/^[#\s]+/, '');
  if (!stripped) return '?';
  const han = stripped.match(/[\u3400-\u9fff]/g);
  if (han) return han.slice(0, 2).join('');
  const words = stripped.split(/[\s·・\-_/（）()【】[\]「」『』]+/).filter(Boolean);
  if (words.length >= 2) return words.slice(0, 2).map((word) => Array.from(word)[0]?.toUpperCase() ?? '').join('');
  return Array.from(stripped).slice(0, 2).join('').toUpperCase();
}

export function LocalItemGlyph({
  name,
  label,
  size = 48,
  rounded = false,
  className,
  fallbackIcon,
}: LocalItemGlyphProps) {
  if (!name || !name.trim()) {
    return (
      <span
        role={label ? 'img' : undefined}
        aria-hidden={label ? undefined : true}
        aria-label={label}
        data-mp-tooltip={label}
        style={{ width: size, height: size }}
        className={clsx(
          'inline-flex shrink-0 items-center justify-center overflow-hidden bg-bg-tertiary p-0.5 font-semibold text-text-secondary',
          rounded ? 'rounded-full' : 'rounded-lg',
          className,
        )}
      >
        {fallbackIcon}
      </span>
    );
  }

  const hue = glyphHue(name);
  const initials = glyphInitials(name);
  const background = `hsl(${hue} 48% 90%)`;
  const foreground = `hsl(${hue} 55% 28%)`;
  return (
    <span
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      data-mp-tooltip={label}
      data-local-glyph={name}
      style={{ width: size, height: size }}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center overflow-hidden align-middle select-none',
        rounded ? 'rounded-full' : 'rounded-lg',
        className,
      )}
    >
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        className="block h-full w-full"
      >
        <rect width="48" height="48" rx={rounded ? 24 : 10} fill={background} />
        <rect x="1" y="1" width="46" height="46" rx={rounded ? 23 : 9} fill="none" stroke={foreground} strokeOpacity="0.18" />
        <text
          x="24"
          y="24"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={initials.length > 1 ? 16 : 24}
          fontWeight="700"
          fill={foreground}
          style={{ fontFamily: 'inherit' }}
        >
          {initials}
        </text>
      </svg>
    </span>
  );
}
