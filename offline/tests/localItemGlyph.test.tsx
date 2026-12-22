import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HandbookItemIcon } from '@/components/handbook/HandbookItemIcon';
import { LocalItemGlyph, glyphHash, glyphHue, glyphInitials } from '@/components/LocalItemGlyph';

describe('LocalItemGlyph 本地缩写徽章', () => {
  it('哈希稳定且只由名称决定', () => {
    const a = glyphHash('白百合');
    const b = glyphHash('白百合');
    expect(a).toBe(b);
    expect(Number.isInteger(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(2 ** 32);
    expect(glyphHash('粉月季')).not.toBe(a);
    expect(glyphHue('白百合')).toBe(a % 360);
  });

  it('中文取前两字、英文取首字母、忽略井号前缀', () => {
    expect(glyphInitials('粉月季')).toBe('粉月');
    expect(glyphInitials('#白百合')).toBe('白百');
    expect(glyphInitials('White Lily')).toBe('WL');
    expect(glyphInitials('  golden  ')).toBe('GO');
    expect(glyphInitials('')).toBe('?');
  });

  it('渲染内联 SVG，不产生图片或网络地址', () => {
    const html = renderToStaticMarkup(
      <LocalItemGlyph name="白百合" label="白百合" size={48} />,
    );
    expect(html).toContain('<svg');
    expect(html).toContain('白百');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="白百合"');
    expect(html).toContain('data-local-glyph="白百合"');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('http');
    expect(html).not.toContain('url(');
    expect(html).toContain('hsl(');
  });

  it('同名的色相保持稳定，不同名一般不同', () => {
    const first = renderToStaticMarkup(<LocalItemGlyph name="白百合" size={32} />);
    const second = renderToStaticMarkup(<LocalItemGlyph name="白百合" size={32} />);
    const other = renderToStaticMarkup(<LocalItemGlyph name="粉月季" size={32} />);
    expect(first).toBe(second);
    expect(first).not.toBe(other);
  });

  it('空名称回退到占位内容，rounded 使用圆角', () => {
    const fallback = renderToStaticMarkup(
      <LocalItemGlyph name="  " label="未知" fallbackIcon={<span data-fallback>?</span>} />,
    );
    expect(fallback).toContain('data-fallback');
    expect(fallback).not.toContain('<svg');
    expect(renderToStaticMarkup(<LocalItemGlyph name="鱼" rounded />)).toContain('rounded-full');
  });

  it('HandbookItemIcon 保留原 API 并委托给本地 glyph', () => {
    const html = renderToStaticMarkup(
      <HandbookItemIcon name="白百合" label="白百合" size={28} rounded className="extra" />,
    );
    expect(html).toContain('data-local-glyph="白百合"');
    expect(html).toContain('width="28"');
    expect(html).toContain('rounded-full');
    expect(html).toContain('extra');
    expect(html).not.toContain('<img');
  });
});
