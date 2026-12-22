/**
 * 拼音搜索引擎：按需懒加载 pinyin-pro（词典体积较大，不进首屏与工具初始增量包）。
 * 引擎未就绪时先做字面匹配；加载完成后通过订阅通知界面重新过滤。
 */
/**
 * 补充星布谷地生物/图鉴中的生僻鱼类汉字读音，确保全量图鉴 100% 支持拼音与首字母速查：
 * - 鿕 (U+9FD5): 玫瑰鿕 (Rose Danio) -> dàn
 * - 䰾 (U+4C3E): 倒刺䰾 (Phoenix Barb, 繁体) -> bā
 */
const EXTRA_HANZI_PINYIN: Record<string, string> = {
  鿕: 'dàn',
  䰾: 'bā',
};

type PinyinModule = typeof import('pinyin-pro');

let engine: { match: PinyinModule['match'] } | null = null;
let enginePromise: Promise<void> | null = null;
const readyListeners = new Set<() => void>();

export function isPinyinEngineReady(): boolean {
  return engine !== null;
}

export function subscribePinyinEngine(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => { readyListeners.delete(listener); };
}

/** 幂等地加载本地拼音词典；加载失败时保持字面匹配可用。 */
export function ensurePinyinEngine(): Promise<void> {
  if (engine) return Promise.resolve();
  if (!enginePromise) {
    enginePromise = import('pinyin-pro')
      .then((mod) => {
        mod.addDict(EXTRA_HANZI_PINYIN);
        engine = { match: mod.match };
        for (const listener of readyListeners) listener();
      })
      .catch(() => { enginePromise = null; });
  }
  return enginePromise;
}

const ASCII_LETTER_RE = /[a-z]/;
const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/;
const SEPARATOR_BEFORE_WORD_RE = /[\s/·•\-()（）【】「」《》、，,：:；;]+/g;

interface WordSegmentLike {
  readonly index: number;
  readonly isWordLike?: boolean;
}

interface WordSegmenterLike {
  segment(input: string): Iterable<WordSegmentLike>;
}

type SegmenterConstructor = new (
  locale: string,
  options: { granularity: 'word' },
) => WordSegmenterLike;

const SegmenterCtor = (Intl as unknown as { Segmenter?: SegmenterConstructor }).Segmenter;
const WORD_SEGMENTER: WordSegmenterLike | null =
  typeof SegmenterCtor === 'function'
    ? new SegmenterCtor('zh-CN', { granularity: 'word' })
    : null;

const PINYIN_MATCH_OPTIONS = {
  continuous: true,
  precision: 'start',
  space: 'ignore',
  insensitive: true,
  v: true,
} as const;

/**
 * 离线版只做本地过滤：含数字的星号编码与 8 位大写星号编码不当作拼音查询，
 * 单字输入与中文/拼音混合输入按字面匹配；8 位小写全拼（如 `huanggua`）交给本地拼音引擎。
 */
export function isPinyinSearchQuery(query: string): boolean {
  const normalized = query.normalize('NFKC').trim();
  if (!normalized || /\d/.test(normalized) || !/\p{Script=Latin}/u.test(normalized)) return false;
  if (/^[A-Z]{8}$/.test(normalized)) return false;
  if (!/^[\p{Script=Han}\p{Script=Latin}\s]+$/u.test(normalized)) return false;
  const latinLetters = normalized.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return latinLetters >= 2 || /\p{Script=Han}/u.test(normalized);
}

/**
 * 收集文本中除索引 0 以外的词起始位置，避免拼音首字母跨词腰误命中
 * （例如 `yg` 不应匹配「钓[鱼高]手」，但仍可匹配「云果」「通过云果获得食谱」「大花马齿苋」的 `mcx`）。
 */
function getWordStartIndices(text: string): number[] {
  const starts: number[] = [];
  if (WORD_SEGMENTER) {
    for (const part of WORD_SEGMENTER.segment(text)) {
      if (part.isWordLike && part.index > 0) starts.push(part.index);
    }
    return starts;
  }
  SEPARATOR_BEFORE_WORD_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SEPARATOR_BEFORE_WORD_RE.exec(text)) !== null) {
    const next = m.index + m[0].length;
    if (next > 0 && next < text.length) starts.push(next);
  }
  return starts;
}

/**
 * 判断单段文本是否匹配查询词：
 * 1. 先执行 NFKC 归一化、忽略大小写的字面包含匹配（覆盖汉字、英文、数字与符号）；
 * 2. 若查询含拉丁字母且文本含汉字，则进一步执行从词首开始的连续拼音匹配，支持：
 *    - 拼音首字母速查（如 `syt` -> `时鱼汤`、`hryj` -> `黑绒月季`、`mgd` -> `玫瑰鿕`）
 *    - 全拼与音节前缀（如 `shiyutang` / `shiyut` / `shi yu` -> `时鱼汤`）
 *    - 中拼混输（如 `时yt` -> `时鱼汤`）
 *    - 常见多音字、繁体汉字及 `v`/`u` 替代 `ü`（如 `lvxrk` / `luxrk` -> `绿向日葵`）
 */
export function matchesPinyinText(text: string | undefined | null, query: string): boolean {
  if (text == null) return false;
  const needle = query.normalize('NFKC').trim().toLowerCase();
  if (!needle) return true;
  return matchesNormalizedNeedle(text, needle);
}

function matchesNormalizedNeedle(text: string, needle: string): boolean {
  const normalized = text.normalize('NFKC');
  if (normalized.toLowerCase().includes(needle)) return true;
  if (!ASCII_LETTER_RE.test(needle) || !CJK_RE.test(normalized)) return false;

  if (!engine) return false;
  const { match } = engine;
  const firstHit = match(normalized, needle, PINYIN_MATCH_OPTIONS);
  if (!firstHit) return false;
  if (firstHit[0] === 0) return true;

  const starts = getWordStartIndices(normalized);
  if (starts.includes(firstHit[0])) return true;
  for (const start of starts) {
    if (start <= firstHit[0]) continue;
    const hit = match(normalized.slice(start), needle, PINYIN_MATCH_OPTIONS);
    if (hit && hit[0] === 0) return true;
  }
  return false;
}

/**
 * 判断查询词是否命中候选字段列表中的任意一项（支持原文、全拼、首字母与中拼混输）。
 * 当查询为空时，若存在任意已定义的候选值则返回 `true`（与原 `matchesHandbookQuery` 语义保持一致）。
 */
export function matchesPinyinQuery(
  query: string,
  ...values: ReadonlyArray<string | undefined | null>
): boolean {
  const needle = query.normalize('NFKC').trim().toLowerCase();
  if (!needle) return values.some((value) => value != null);
  return values.some((value) => value != null && matchesNormalizedNeedle(value, needle));
}
