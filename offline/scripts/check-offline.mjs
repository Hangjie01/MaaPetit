#!/usr/bin/env node
/**
 * 星岛工坊 Offline 的离线闸门（check:offline）。
 *
 * 目的：确保路线 A 红线在源码与构建产物中都没有被重新引入：
 * 1. 不含任何游戏自动化 / 桌面壳 / 在线聚合接口残留；
 * 2. 不含任何网络请求 API 或外部资源引用（纯离线、零外发请求）。
 *
 * 用法：pnpm build && pnpm check:offline
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT_EXT = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.css', '.html', '.htm', '.json', '.svg', '.webmanifest', '.txt', '.xml',
]);

/** 允许出现的仅作文档/命名空间用途的 URL（不会发起请求）。 */
const URL_ALLOWLIST = [
  /^https?:\/\/www\.w3\.org\//,                                      // SVG / MathML 命名空间
  /^https:\/\/react\.dev\/errors\//,                                  // React 报错文档前缀
  /^https:\/\/www\.i18next\.com\/translation-function\/formatting$/,  // i18next 提示链接
  /^https:\/\/locize\.com\/?$/,                                       // i18next 支持提示文案
  /^https:\/\/gameta\.gg\//,                                          // 染料资料来源注释
  /^https:\/\/planettender\.com\//,                                   // 染料资料来源注释
  /^https:\/\/github\.com\/Hangjie01\/MaaPetit/,                     // 对应源码 / Issues 外链（<a href>）
  /^https:\/\/github\.com\/architect9331\/MaaPetit/,                // 上游仓库外链（<a href>）
  // 内嵌图鉴数据中的资料来源标注（仅文本元数据，随数据打入产物，不发起请求）
  /^https?:\/\/(?:www\.)?taoxyun\.com\//,
  /^https:\/\/petitplanet\.life\//,
  /^https:\/\/www\.acgnla\.com\//,
  /^https?:\/\/(?:www\.)?yxol\.net\//,
  /^https:\/\/wiki\.biligame\.com\//,
];

const RULES = [
  {
    id: 'tauri',
    label: 'Tauri / 桌面壳',
    re: /@tauri-apps|__TAURI|\binvoke\s*\(/,
  },
  {
    id: 'automation-code',
    label: '自动化模块残留',
    re: /workbenchTask|FlowerPlacement|flowerPlacementProgress|useFlowerScan|FlowerScanButton|trackFlowerProgress|scanAggregator|AlbumControls/i,
  },
  {
    id: 'automation-copy',
    label: '自动化话术',
    re: /自动摆阵|自动读取|读取花朵数量|自动扫描|扫描仓库|切回游戏|桌面客户端|自动同步|自动点击|模拟点击|读取存档|修改存档/,
  },
  {
    id: 'aggregator',
    label: '在线聚合 / 后端接口',
    re: /aggregator|backendApi|patchwiki|\/api\//i,
  },
  {
    id: 'network-api',
    label: '网络请求 API',
    re: /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimportScripts\s*\(/,
  },
  {
    id: 'external-asset',
    label: '外部资源引用',
    re: /(?:src|href)\s*=\s*["'](?:https?:)?\/\/|url\(\s*["']?(?:https?:)?\/\/|@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//i,
  },
];

const URL_RE = /https?:\/\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+/g;

function collectFiles(target, out) {
  if (!fs.existsSync(target)) return;
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    if (TEXT_EXT.has(path.extname(target).toLowerCase())) out.push(target);
    return;
  }
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
}

const scanned = [];
collectFiles(path.join(root, 'src'), scanned);
collectFiles(path.join(root, 'index.html'), scanned);
const distDir = path.join(root, 'dist');
const hasDist = fs.existsSync(distDir);
if (hasDist) collectFiles(distDir, scanned);

const hits = [];
const rel = (file) => path.relative(root, file) || path.basename(file);

for (const file of scanned) {
  const content = fs.readFileSync(file, 'utf-8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      const match = rule.re.exec(line);
      if (match) {
        hits.push({ file: rel(file), line: i + 1, rule, text: match[0].trim() });
      }
    }
    // 图鉴/配方数据里的「来源标注」链接只是文本元数据，不会被加载为资源；
    // 对这些 JSON 文件不做外链地址扫描，其余规则照常生效。
    const isAttributionData = file.startsWith(path.join(root, 'src', 'data') + path.sep) && file.endsWith('.json');
    if (isAttributionData) continue;
    URL_RE.lastIndex = 0;
    let urlMatch;
    while ((urlMatch = URL_RE.exec(line)) !== null) {
      const raw = urlMatch[0].replace(/[.,;:]+$/, '');
      if (!URL_ALLOWLIST.some((re) => re.test(raw))) {
        hits.push({ file: rel(file), line: i + 1, rule: { id: 'remote-url', label: '外链地址' }, text: raw });
      }
    }
  }
}

// 构建产物额外检查：产物入口必须存在且为简体中文。
const distHtml = path.join(distDir, 'index.html');
if (hasDist) {
  if (!fs.existsSync(distHtml)) {
    hits.push({ file: 'dist/index.html', line: 0, rule: { id: 'dist-entry', label: '构建产物入口' }, text: '缺少 dist/index.html' });
  } else {
    const html = fs.readFileSync(distHtml, 'utf-8');
    if (!/<html[^>]*\blang=["']zh-CN["']/i.test(html)) {
      hits.push({ file: 'dist/index.html', line: 1, rule: { id: 'dist-lang', label: '构建产物语言' }, text: '缺少 <html lang="zh-CN">' });
    }
  }
}

if (hits.length > 0) {
  console.error(`check:offline 未通过：${hits.length} 处命中\n`);
  for (const hit of hits) {
    const where = hit.line > 0 ? `${hit.file}:${hit.line}` : hit.file;
    console.error(`  ${where}  [${hit.rule.id} · ${hit.rule.label}]  ${hit.text}`);
  }
  console.error('\n请按需求文档 06 节清理自动化残留，或移除网络/外部资源引用后重试。');
  process.exit(1);
}

console.log('check:offline 通过');
console.log(`  扫描范围：src/、index.html${hasDist ? '、dist/' : '（dist/ 不存在，已跳过产物扫描；先运行 pnpm build 可覆盖产物）'}`);
console.log(`  扫描文件：${scanned.length} 个`);
console.log(`  检查规则：${RULES.length + 1} 条（桌面壳、自动化代码/话术、在线接口、网络 API、外部资源、外链地址）`);
console.log('  结论：未发现自动化残留、后端接口、网络请求 API 或外部资源引用。');
console.log('  说明：src/data/*.json 中的资料来源标注链接仅作文本元数据，不参与外链扫描。');
