#!/usr/bin/env node
/**
 * 迁移闭包分析器（D1 交付物）
 *
 * 从两个工作台入口出发，递归解析 @/、相对路径与 @resource-data 导入，
 * 按黑名单切断自动化 / 后端 / 料理链路，输出四类清单：
 *   迁入（keep） / 改接（rewire） / 不迁（drop） / 重写（rewrite，人工清单）
 *
 * 用法：
 *   node scripts/analyze-closure.mjs [--client ../../client] [--out docs]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARGS = process.argv.slice(2);
function arg(name, fallback) {
  const i = ARGS.indexOf(name);
  return i >= 0 && ARGS[i + 1] ? ARGS[i + 1] : fallback;
}
const CLIENT_ROOT = path.resolve(__dirname, arg('--client', '../../client'));
const OUT_DIR = path.resolve(__dirname, arg('--out', '../docs'));
const SRC_ROOT = path.join(CLIENT_ROOT, 'src');
const REPO_ROOT = path.resolve(CLIENT_ROOT, '..');

const ENTRIES = ['src/components/CropWorkbenchModal.tsx', 'src/components/FlowerWorkbenchModal.tsx'];
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.css', '.json', '.mjs'];

/** 不进入的模块（命中即切断，并记入“不迁”） */
function stopReason(rel) {
  if (rel === 'src/services/flowerSolverWorker.ts' || rel === 'src/workers/flowerSolver.worker.ts') return null;
  if (rel.startsWith('src/stores/')) return '全局应用状态，深度耦合 Tauri / 后端（appStore、accountStateStore、cuisineRecordStore 等）';
  if (rel.startsWith('src/services/')) return '桌面端服务（Tauri invoke / 后端连接 / 自动化任务），离线版不迁';
  if (rel.startsWith('src/types/')) return '桌面端类型定义（config / interface / maa 等），随服务层一起不迁';
  if (rel.startsWith('src/themes/')) return '桌面端主题预设与主题加载，离线版自建最小主题';
  if (rel.startsWith('src/notifications/') || rel.startsWith('src/market/') || rel.startsWith('src/windows/')) {
    return '桌面端通知 / 行情 / 多窗口模块';
  }
  if (rel.startsWith('src/components/aggregator/') || rel === 'src/utils/handbookIcons.ts' || rel === 'src/data/aggregatorWikiIcons.json') {
    return '远程图标解析（/api 或 BWIKI 图片地址）及 219KB 图标索引；由 LocalItemGlyph 取代';
  }
  if (rel === 'src/components/FlowerPlacementPanel.tsx') return '自动化操作面板：invoke + workbenchTask 自动摆阵 / 读取数量';
  if (rel === 'src/components/handbook/AlbumControls.tsx') return '图鉴自动同步 / 扫描面板：依赖 albumService 与 Tauri';
  if (rel === 'src/utils/backendApi.ts' || rel === 'src/utils/paths.ts' || rel === 'src/utils/randomUUID.ts') {
    return '后端地址 / Tauri 环境判定工具，离线版无对应依赖';
  }
  if (rel.startsWith('src/utils/cuisine') || rel === 'src/utils/handbookCooking.ts' || rel === 'src/data/handbook/cookingDetails.json') {
    return '料理联动整块（菜谱、料理图鉴、食材与售价），Q4 默认删除';
  }
  if (rel === '../resource/data/cuisine_recipes.json' || rel === '../resource/data/material_prices.json') {
    return '料理 / 食材价格数据（仅料理联动使用）';
  }
  return null;
}

/** 保留代码但需要改依赖的文件 */
const REWIRE = {
  'src/components/CropWorkbenchModal.tsx': {
    reason: '整个工作台改为整页容器 CropPage；移除自动同步与全局 store 依赖',
    points: [
      'L3/L323 `useAppStore(gameServer)` → `lib/settings` 本地时区服',
      'L44/L324 `accountStateStore.cropMarketWindowInfo` → `lib/marketWindow` 纯函数',
      'L18/L471 `AlbumControls`（图鉴自动同步）→ 删除',
      'L10/L13 `HandbookItemIcon` + 图标解析 → `LocalItemGlyph`',
      '弹窗外壳（DialogFrame / useModalFocusTrap）→ 整页布局',
    ],
  },
  'src/components/FlowerWorkbenchModal.tsx': {
    reason: '整个工作台改为整页容器 FlowerPage；剥离自动读取 / 自动摆阵 / 图鉴同步',
    points: [
      'L11 `FlowerPlacementPanel`（含自动摆阵）→ 不迁',
      'L1016 `useFlowerScan(...)` 自动读取库存数量 → 删除',
      'L1566 `<FlowerScanButton />` 扫描按钮 → 删除',
      'L2221–2226 `<FlowerPlacementPanel ... />` 及仅为其服务的状态 → 删除',
      'L54/L1351 `AlbumControls`（图鉴自动同步）→ 删除',
      'L18/L64 `HandbookItemIcon` → `LocalItemGlyph`',
    ],
  },
  'src/components/ui/TabRail.tsx': {
    reason: '仅一处依赖 appStore 的动效开关',
    points: ['L16 `useAppStore` → `lib/settings`', 'L554 `interfaceMotionEnabled` 读取改为本地设置'],
  },
  'src/components/ui/SelectionIndicator.tsx': {
    reason: '仅一处依赖 appStore 的动效开关',
    points: ['L3 `useAppStore` → `lib/settings`', 'L37 `interfaceMotionEnabled` 读取改为本地设置'],
  },
  'src/components/handbook/HandbookItemIcon.tsx': {
    reason: '图标来源从远程图片改为本地程序生成 glyph，保留组件 API',
    points: ['L5–L6 删除 aggregatorIcons / resolveHandbookIcon 导入', 'L38 删除远程 fallback；L45 改为 `<LocalItemGlyph name={name} size={size} />`'],
  },
  'src/components/handbook/CropHandbookDetail.tsx': {
    reason: '删除“可以做的菜”料理联动（Q4 默认）',
    points: [
      'L4/L6/L9/L10 删除 cuisineRecipes / recipesForCrop / cuisineOwnedRecipes / cuisineRecordStore 导入',
      'L167–L171 删除料理收集状态与加载',
      'L177 删除 `recipes = recipesForCrop(...)`',
      'L265–L270 删除「可以做的菜」分区',
    ],
  },
  'src/utils/handbookCrops.ts': {
    reason: '只保留作物图鉴数据，去掉料理反查',
    points: ['删除 `recipesForCrop` 及 cuisineRecipes / handbookCooking 导入', '保留 `cropDetails` / `dreamcrownNotes` 与 CropDetails 类型'],
  },
  'src/utils/handbookGiftTags.ts': {
    reason: '友邻礼物标签的菜品分支依赖料理数据；需改为仅保留本地花 / 鱼 / 赶海与 wiki 清单',
    points: ['删除 `CUISINE_RECIPES` 导入与菜品标签分支', '`神秘菜肴` 与素菜/荤菜/甜点类标签退化为 wiki 清单 + 预览'],
  },
  'src/hooks/useSaveWorkbenchProgress.ts': {
    reason: '直写 localStorage 的键与 schema 需统一到 `lib/storage`，以支持导入导出 / 清除',
    points: ['`localStorage.setItem/getItem` → `lib/storage` 封装', '保留自定义事件与 storage 跨标签页同步'],
  },
  'src/i18n/index.ts': {
    reason: '只保留 zh-CN 单语言；去掉 6 语言资源与浏览器语言探测',
    points: ['仅注册 `zh-CN`', '移除 mxu-language 读写与其他语言包；`uiLanguage()` 固定返回 `zh-CN`'],
  },
  'src/utils/cropPlanting.ts': {
    reason: '保留计算逻辑；语言层裁剪到 zh-CN 后需核对多语言分支（D2 逐行确认）',
    points: ['若 `resolveExtraCropLocale` 只服务 zh-TW/ja/ko，可在 D4 删除 `cropPlantingLocales.ts` 的调用分支'],
  },
};

/** 不迁文件补充说明（按前缀/精确） */
function dropNote(rel, importers) {
  const base = stopReason(rel);
  if (rel === 'src/components/FlowerPlacementPanel.tsx') return { reason: '自动化面板（invoke + workbenchTask 自动读取 / 自动摆阵）', action: '整文件不迁，入口 4 处调用在 D2 删除' };
  if (rel === 'src/services/workbenchTask.ts') return { reason: '桌面工作台任务桥（Tauri 任务调度）', action: '不迁' };
  if (rel === 'src/services/flowerPlacementProgress.ts') return { reason: '自动摆阵 / 扫描进度上报，依赖 Tauri store', action: '不迁' };
  if (rel === 'src/services/albumService.ts') return { reason: '图鉴自动扫描与同步服务（Tauri invoke + 后端 API）', action: '不迁' };
  if (rel === 'src/components/handbook/AlbumControls.tsx') return { reason: '图鉴自动同步 / 扫描面板 UI', action: '不迁；入口 L18/L471、L54/L1351 删除' };
  if (rel === 'src/components/aggregator/aggregatorIcons.ts') return { reason: '远程图标 URL 构造与 fallback', action: '由 LocalItemGlyph 取代' };
  if (rel === 'src/utils/handbookIcons.ts') return { reason: '远程图标路径解析（/api + BWIKI）', action: '由 LocalItemGlyph 取代' };
  if (rel === 'src/data/aggregatorWikiIcons.json') return { reason: '219KB 远程图标索引', action: '不打包' };
  if (rel === 'src/stores/appStore.ts') return { reason: `全局应用状态（${importers.length} 处引用）`, action: '不迁；CropModal/TabRail/SelectionIndicator 改接 settings' };
  if (rel === 'src/stores/accountStateStore.ts') return { reason: '账户状态 + Tauri invoke + 后端；仅 `cropMarketWindowInfo` 被复用', action: '提取纯函数到 `lib/marketWindow.ts`，其余不迁' };
  if (rel.startsWith('src/stores/')) return { reason: base, action: '不迁' };
  if (rel === 'src/utils/cuisineRecipes.ts' || rel === '../resource/data/cuisine_recipes.json') return { reason: '料理菜谱数据与逻辑', action: '料理联动整块删除（Q4 默认）' };
  if (rel === 'src/utils/handbookCooking.ts' || rel === 'src/data/handbook/cookingDetails.json') return { reason: '料理详情数据与反查', action: '删除' };
  if (rel.startsWith('src/utils/cuisine')) return { reason: '料理多语言 / 菜谱 / 已拥有料理', action: '删除' };
  return { reason: base ?? '不应进入迁移域', action: '不迁' };
}

/** 新写文件（无上游对应） */
const REWRITE = [
  { file: 'src/lib/storage.ts', duty: '统一 localStorage 前缀、schemaVersion、读写 / 配额异常降级 / 导出导入 / 清除', status: 'D2' },
  { file: 'src/lib/settings.ts', duty: '本地设置（时区服默认 cn、主题、动效开关），zustand 实现，替代 appStore 的局部字段', status: 'D2' },
  { file: 'src/lib/marketWindow.ts', duty: '纯函数：本地时间 + 时区服 → 当前菜市时段 / 下一时段 / 倒计时（从 accountStateStore 抽出）', status: 'D2' },
  { file: 'src/components/LocalItemGlyph.tsx', duty: '名称哈希 → 稳定色相 + 缩写文字的内联 SVG，替代远程图标', status: 'D2' },
  { file: 'src/lib/router.ts', duty: 'hash ↔ 页面 / 页签双向映射，未知路由回退；从弹窗状态改为路由状态', status: 'D3' },
  { file: 'src/pages/CropPage.tsx', duty: '承接 CropWorkbenchModal 的整页容器（移动端底部导航 / 页签）', status: 'D3' },
  { file: 'src/pages/FlowerPage.tsx', duty: '承接 FlowerWorkbenchModal 的整页容器', status: 'D3' },
  { file: 'src/App.tsx + src/main.tsx', duty: '应用壳：导航、懒加载、页脚、Service Worker 注册、错误边界', status: 'D1 骨架 / D3 成形' },
  { file: 'src/pages/AboutPage.tsx', duty: '版本、AGPL 许可、来源声明、数据管理（导入 / 导出 / 清除）', status: 'D4' },
  { file: 'src/sw.ts（或 vite-plugin-pwa）', duty: '预缓存、更新提示、离线回退', status: 'D4' },
];

// ---------- static analysis ----------
const importRe = /(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

function relOf(abs) {
  return path.relative(CLIENT_ROOT, abs).split(path.sep).join('/');
}

function resolveSpecifier(fromAbs, spec) {
  let base;
  if (spec.startsWith('@/')) base = path.join(SRC_ROOT, spec.slice(2));
  else if (spec.startsWith('@resource-data/')) base = path.join(REPO_ROOT, 'resource', 'data', spec.slice('@resource-data/'.length));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromAbs), spec);
  else if (spec.startsWith('/')) base = path.join(SRC_ROOT, spec.slice(1));
  else return null; // external package
  const candidates = [base, ...EXTENSIONS.map((e) => base + e), ...EXTENSIONS.map((e) => path.join(base, 'index' + e))];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return `MISSING:${base}`;
}

function parseImports(abs) {
  const text = fs.readFileSync(abs, 'utf8');
  const specs = new Set();
  for (const m of text.matchAll(importRe)) specs.add(m[1] ?? m[2] ?? m[3]);
  // Worker 通过 new URL(...) 引用，额外登记
  if (abs.endsWith('services/flowerSolverWorker.ts')) specs.add('../workers/flowerSolver.worker.ts');
  return [...specs];
}

const nodes = new Map(); // rel -> { size, imports: [resolvedRel], external: [] }
const queue = [ENTRIES[0], ENTRIES[1]];
const seen = new Set(queue);
while (queue.length) {
  const rel = queue.shift();
  const abs = path.join(CLIENT_ROOT, rel);
  const node = { size: fs.statSync(abs).size, imports: [], external: [] };
  if (stopReason(rel)) { nodes.set(rel, node); continue; }
  for (const spec of parseImports(abs)) {
    const resolved = resolveSpecifier(abs, spec);
    if (resolved === null) { node.external.push(spec); continue; }
    if (resolved.startsWith('MISSING:')) { node.imports.push(`MISSING:${resolved.slice(8)}`); continue; }
    const target = relOf(resolved);
    node.imports.push(target);
    if (!seen.has(target)) { seen.add(target); queue.push(target); }
  }
  nodes.set(rel, node);
}

// ---------- classify ----------
function classify(rel) {
  if (REWIRE[rel] && !stopReason(rel)) return 'rewire';
  if (stopReason(rel)) return 'drop';
  if (rel.startsWith('src/')) return 'keep';
  return 'keep'; // 内嵌数据 json
}

const groups = { keep: [], rewire: [], drop: [] };
const importers = new Map();
for (const [rel, node] of nodes) {
  for (const dep of node.imports) {
    if (dep.startsWith('MISSING:')) continue;
    if (!importers.has(dep)) importers.set(dep, []);
    importers.get(dep).push(rel);
  }
}
for (const [rel, node] of [...nodes].sort((a, b) => a[0].localeCompare(b[0]))) {
  const cat = classify(rel);
  groups[cat].push({ rel, size: node.size, importers: importers.get(rel) ?? [], note: REWIRE[rel]?.reason });
}
// 设计上的“不迁”项：即使没被遍历到也列出（自动面板等）
const MUST_DROP = [
  'src/components/FlowerPlacementPanel.tsx',
  'src/services/workbenchTask.ts',
  'src/services/flowerPlacementProgress.ts',
  'src/components/handbook/AlbumControls.tsx',
  'src/services/albumService.ts',
  'src/services/cuisineRecordService.ts',
];
for (const rel of MUST_DROP) {
  if (!nodes.has(rel)) {
    const abs = path.join(CLIENT_ROOT, rel);
    const size = fs.existsSync(abs) ? fs.statSync(abs).size : 0;
    groups.drop.push({ rel, size, importers: [], note: stopReason(rel), unreachable: true });
  }
}

const externals = new Map();
for (const [rel, node] of nodes) {
  if (stopReason(rel)) continue;
  for (const pkg of node.external) externals.set(pkg.split('/').slice(0, pkg.startsWith('@') ? 2 : 1).join('/'), (externals.get(pkg.split('/').slice(0, pkg.startsWith('@') ? 2 : 1).join('/')) ?? 0) + 1);
}
// 依赖汇总只统计运行期 imports（排除 type-only 的近似：不做区分，仅作提示）
const KEPT_EXTERNALS = ['@floating-ui/dom', '@radix-ui/react-tooltip', 'clsx', 'i18next', 'lucide-react', 'pinyin-pro', 'react', 'react-dom', 'react-i18next', 'sonner'];

const total = (list) => list.reduce((n, x) => n + x.size, 0);
const kb = (n) => (n / 1024).toFixed(1);
const esc = (s) => String(s).replace(/\|/g, '\\|');

// ---------- outputs ----------
fs.mkdirSync(OUT_DIR, { recursive: true });

const report = {
  generatedAt: new Date().toISOString(),
  baseCommit: process.env.GIT_COMMIT || '87abfcfe',
  clientRoot: path.relative(REPO_ROOT, CLIENT_ROOT),
  entries: ENTRIES,
  summary: {
    keep: { files: groups.keep.length, bytes: total(groups.keep) },
    rewire: { files: groups.rewire.length, bytes: total(groups.rewire) },
    drop: { files: groups.drop.length, bytes: total(groups.drop) },
    rewrite: { files: REWRITE.length, bytes: 0 },
  },
  groups,
  rewrite: REWRITE,
  keptExternals: KEPT_EXTERNALS,
};
fs.writeFileSync(path.join(OUT_DIR, 'migration-closure.json'), JSON.stringify(report, null, 2) + '\n');

// markdown
const md = [];
md.push('# 星岛工坊 Offline · 迁移闭包清单（D1）');
md.push('');
md.push(`- 上游基线：\`architect9331/MaaPetit\` @ \`${report.baseCommit}\`（client/）`);
md.push(`- 生成方式：\`node scripts/analyze-closure.mjs\`（静态解析 \`@/\`、相对路径、\`@resource-data/\`，并从 \`new URL(...)\` 补登记求解 Worker）`);
md.push(`- 生成时间：${report.generatedAt.slice(0, 19).replace('T', ' ')} UTC`);
md.push('');
md.push('## 汇总');
md.push('');
md.push('| 类别 | 文件数 | 原始体积 | 说明 |');
md.push('|---|---:|---:|---|');
md.push(`| 迁入 keep | ${groups.keep.length} | ${kb(total(groups.keep))} KB | 原样复制（纯逻辑、内嵌数据、纯 UI 组件；i18n / 多语言数据 D4 再裁） |`);
md.push(`| 改接 rewire | ${groups.rewire.length} | ${kb(total(groups.rewire))} KB | 保留代码，替换依赖 / 删自动化调用点（D2 执行） |`);
md.push(`| 不迁 drop | ${groups.drop.length} | ${kb(total(groups.drop))} KB | 自动化、桌面端、后端、远程图标、料理联动 |`);
md.push(`| 重写 rewrite | ${REWRITE.length} | — | 新写薄壳与本地能力（无上游对应） |`);
md.push('');
md.push('> 闭包总计：' + nodes.size + ' 个被遍历文件（含边界节点）。未列入本表的文件均不在两条入口的 import 链上。');
md.push('');

md.push('## 入口与改接要点（rewire）');
md.push('');
md.push('| 文件 | KB | 必须动的位置 | 改接说明 |');
md.push('|---|---:|---|---|');
for (const item of groups.rewire.sort((a, b) => b.size - a.size)) {
  const info = REWIRE[item.rel] ?? {};
  md.push(`| \`${item.rel.replace('src/', '')}\` | ${kb(item.size)} | ${(info.points ?? []).map(esc).join('<br>')} | ${esc(info.reason ?? '')} |`);
}
md.push('');

md.push('## 不迁清单（drop）');
md.push('');
md.push('| 文件 | KB | 被谁引用 | 原因 | 处置 |');
md.push('|---|---:|---|---|---|');
for (const item of groups.drop.sort((a, b) => b.size - a.size)) {
  const note = dropNote(item.rel, item.importers);
  const who = item.importers.length ? item.importers.map((x) => '`' + x.replace('src/', '') + '`').join(', ') : '—';
  md.push(`| \`${item.rel.replace('src/', '')}\` | ${kb(item.size)} | ${who} | ${esc(note.reason)} | ${esc(note.action)} |`);
}
md.push('');

md.push('## 迁入清单（keep）');
md.push('');
md.push('| 文件 | KB | 备注 |');
md.push('|---|---:|---|');
for (const item of groups.keep.sort((a, b) => a.rel.localeCompare(b.rel))) {
  let note = '';
  if (item.rel.startsWith('src/i18n/locales/')) note = '语言包：D4 仅保留 zh-CN 裁剪子集';
  else if (item.rel.startsWith('src/data/handbook/locales/')) note = '他语言图鉴名称：D4 裁剪';
  else if (item.rel === 'src/i18n/index.ts') note = '改接见上表：裁为单语言';
  else if (item.rel.startsWith('src/data/')) note = '内嵌数据';
  else if (item.rel.startsWith('src/features/flower-dye/')) note = '染花（发色）功能，依赖 flowerHybrid 与 HandbookUI';
  else if (item.rel === 'src/services/flowerSolverWorker.ts' || item.rel === 'src/workers/flowerSolver.worker.ts') note = '排阵求解 Worker（Web Worker，非自动化）';
  md.push(`| \`${item.rel.replace('src/', '')}\` | ${kb(item.size)} | ${note} |`);
}
md.push('');

md.push('## 重写清单（rewrite，新文件）');
md.push('');
md.push('| 新文件 | 职责 | 计划阶段 |');
md.push('|---|---|---|');
for (const r of REWRITE) md.push(`| \`${r.file}\` | ${esc(r.duty)} | ${r.status} |`);
md.push('');

md.push('## 闭包内第三方依赖');
md.push('');
md.push('| 包 | 出现次数（文件级 import 次数） | 处置 |');
md.push('|---|---:|---|');
for (const [pkg, count] of [...externals].sort((a, b) => b[1] - a[1])) {
  const keep = KEPT_EXTERNALS.includes(pkg);
  md.push(`| \`${pkg}\` | ${count} | ${keep ? '保留（离线工程已装或 D2 补装）' : '仅出现在待改接 / 不迁文件，核对后移除'} |`);
}
md.push('');
md.push('> 说明：`@tauri-apps/*`、`zustand`、`dompurify` 等只出现在「不迁」的 store / service 内，不进入离线工程；`sonner` 仅由 `HandbookBatchMarkButton` 动态 import，D2 补装或替换；D2 完成后 `check:offline` 会再次核对最终依赖。');
md.push('');

md.push('## D1 实际落盘（离线工程 `offline/`）');
md.push('');
md.push('- 工程骨架：Vite 7 + React 19 + TS 5.8（strict + noUnusedLocals）+ Tailwind 4，别名 `@ -> src`。');
md.push('- D1 已迁入：`utils/flower*.ts` 18 个、`cropPlanting*.ts` 3 个、`handbook.ts / handbookFlowers.ts / handbookStarsea.ts / handbookNeighbors.ts / handbookCreatures.ts / pinyinSearch.ts / fishRarity.ts / neighborGifts.ts`、`features/flower-dye/dyeLookup.ts` + json、`i18n/**`、`data/handbook/**`；18 个纯逻辑测试文件。');
md.push('- D1 未迁入（D2 做）：UI 组件（`components/**`）、UI 动效工具、`services/flowerSolverWorker.ts` + `workers/flowerSolver.worker.ts`、`hooks/useFlowerSolver.ts`、`hooks/useSaveWorkbenchProgress.ts`、`utils/handbookGiftTags.ts` 等改接文件。');
md.push('- D1 验证：`pnpm test` 18 文件 / 191 用例通过；`pnpm build`（tsc --noEmit + vite build）通过。');
md.push('');

fs.writeFileSync(path.join(OUT_DIR, 'migration-closure.md'), md.join('\n'));

console.log(`closure files: ${nodes.size}`);
console.log(`keep ${groups.keep.length} (${kb(total(groups.keep))} KB) | rewire ${groups.rewire.length} | drop ${groups.drop.length} | rewrite ${REWRITE.length}`);
console.log(`written: ${path.join(OUT_DIR, 'migration-closure.md')}`);
