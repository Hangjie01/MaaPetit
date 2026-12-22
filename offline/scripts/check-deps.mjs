#!/usr/bin/env node
/**
 * 依赖体检与许可报告（G-04 / L-07）。
 *
 * 1. package.json 与 pnpm-lock.yaml 中不得出现桌面壳 / 字体包等已移除依赖；
 * 2. 保留的直接依赖许可需与 AGPL-3.0-only 兼容（宽松许可白名单）；
 * 3. `--write` 时输出 docs/dependencies.md（依赖清单随仓库提交）。
 *
 * 用法：pnpm check:deps ｜ pnpm deps:report
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const BANNED_PACKAGE_PATTERNS = [/^@tauri-apps\//, /^@fontsource\//, /^@fontsource-variable\//, /^tauri$/];
const BANNED_PACKAGE_TEXT = ['@tauri-apps/', '@fontsource/', '@fontsource-variable/'];

/** 允许的宽松 / 与 AGPL 兼容的常见许可标识。 */
const ALLOWED_LICENSE_TOKENS = new Set([
  'MIT', 'MIT-0', 'ISC', 'Apache-2.0', 'Apache-2.0-only', 'Apache-2.0-or-later',
  'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'Zlib', 'Unlicense', 'CC0-1.0',
  'BlueOak-1.0.0', 'Python-2.0', 'WTFPL', 'CC-BY-4.0', 'CC-BY-SA-4.0',
  'AGPL-3.0-only', 'AGPL-3.0-or-later', 'LGPL-2.1-or-later', 'LGPL-3.0-or-later',
]);
const DENIED_LICENSE_RE = /\b(?:SSPL|BUSL|BSL|Commons-Clause|Elastic|UNLICENSED|Proprietary)\b|(?:^|[^LA])\bGPL-[23]/i;

function normalizeLicense(raw) {
  if (!raw) return '未知';
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw === 'object' && typeof raw.type === 'string') return raw.type.trim();
  return '未知';
}

function evaluateLicense(expr) {
  if (DENIED_LICENSE_RE.test(expr)) return { ok: false, reason: '包含不兼容许可条款' };
  const tokens = expr
    .replace(/[()]/g, ' ')
    .split(/\s+(?:OR|AND)\s+|\s+/)
    .map((token) => token.replace(/^SEE LICENSE IN\s*/i, '').trim())
    .filter(Boolean);
  const unknown = tokens.filter((token) => !ALLOWED_LICENSE_TOKENS.has(token));
  if (unknown.length > 0) return { ok: false, reason: `未在白名单：${unknown.join(', ')}` };
  return { ok: true, reason: '' };
}

function readInstalled(pkgName) {
  const pkgPath = path.join(root, 'node_modules', ...pkgName.split('/'), 'package.json');
  if (!fs.existsSync(pkgPath)) return null;
  return JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
}

function renderReport({ deps, devDeps, problems, summary }) {
  const row = (item) =>
    `| \`${item.name}\` | ${item.spec} | ${item.installed ?? '—'} | ${item.license} | ${item.ok ? '✅' : '❌' + (item.reason ? ' ' + item.reason : '')} |`;
  const lines = [
    '# 依赖清单与许可（L-07 / G-04）',
    '',
    '> 本文件由 `pnpm deps:report`（`scripts/check-deps.mjs --write`）生成，随仓库提交；',
    '> 升级依赖后请重新生成并一并提交。星岛工坊 Offline 整体以 **AGPL-3.0-only** 发布（见根目录 `LICENSE`）。',
    '',
    '## 体检结论',
    '',
    '| 项目 | 结果 |',
    '|---|---|',
    `| 运行时依赖 | ${deps.length} 个 |`,
    `| 开发依赖 | ${devDeps.length} 个 |`,
    `| 已移除的桌面 / 字体依赖（\`@tauri-apps/*\`、\`@fontsource*\` 等） | ${summary.bannedHits} 处命中（期望 0） |`,
    `| 许可兼容性 | ${summary.incompatibleCount === 0 ? '全部兼容 ✅' : `${summary.incompatibleCount} 项需复核 ❌`} |`,
    `| 体检脚本退出状态 | ${problems.length === 0 ? '通过' : '失败'} |`,
    '',
    '## 运行时依赖（dependencies）',
    '',
    '| 包 | 声明版本 | 安装版本 | 许可 | 状态 |',
    '|---|---|---|---|---|',
    ...deps.map(row),
    '',
    '## 开发依赖（devDependencies）',
    '',
    '| 包 | 声明版本 | 安装版本 | 许可 | 状态 |',
    '|---|---|---|---|---|',
    ...devDeps.map(row),
    '',
    '## 说明',
    '',
    '- 本清单只列直接依赖；传递依赖的许可见 `pnpm-lock.yaml` 及各包目录。',
    '- 已移除：`@tauri-apps/*`（桌面壳 / 自动化通道）、`@fontsource-variable/*`（改系统字体栈）、',
    '  MaaPetit 桌面端其余模块依赖（闭包分析见 `docs/migration-closure.md`）。',
    '- 构建与发布流水线在部署前运行 `pnpm check:deps`（同 `pnpm check:offline`、`pnpm test`、`pnpm build`）。',
    '- 本清单不构成法律意见；新增依赖前请先确认许可与 AGPL-3.0-only 兼容。',
    '',
  ];
  if (problems.length > 0) {
    lines.push('## 体检问题', '', ...problems.map((p) => `- ${p}`), '');
  }
  return lines.join('\n');
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
  const lockPath = path.join(root, 'pnpm-lock.yaml');
  const lockText = fs.existsSync(lockPath) ? fs.readFileSync(lockPath, 'utf-8') : '';
  const problems = [];
  let bannedHits = 0;

  if (pkg.license !== 'AGPL-3.0-only') {
    problems.push(`package.json license 应为 AGPL-3.0-only，实际为 ${pkg.license}`);
  }

  const collect = (section, entries) =>
    Object.entries(entries ?? {}).map(([name, spec]) => {
      const installed = readInstalled(name);
      const license = normalizeLicense(installed?.license);
      const verdict = evaluateLicense(license);
      const banned = BANNED_PACKAGE_PATTERNS.some((re) => re.test(name));
      if (banned) bannedHits += 1;
      if (banned) problems.push(`${section} 含已移除依赖：${name}`);
      if (!installed) problems.push(`${section} ${name} 未安装（请先 pnpm install）`);
      if (!verdict.ok) problems.push(`${section} ${name} 许可 ${license}：${verdict.reason}`);
      return {
        name,
        spec,
        installed: installed?.version ?? null,
        license,
        ok: !banned && Boolean(installed) && verdict.ok,
        reason: banned ? '已移除依赖' : verdict.reason,
      };
    });

  const deps = collect('dependencies', pkg.dependencies);
  const devDeps = collect('devDependencies', pkg.devDependencies);

  for (const banned of BANNED_PACKAGE_TEXT) {
    if (lockText.includes(banned)) {
      bannedHits += 1;
      problems.push(`pnpm-lock.yaml 含已移除依赖痕迹：${banned}`);
    }
  }
  if (!lockText) problems.push('缺少 pnpm-lock.yaml（lock 文件须入库）');
  if (!pkg.packageManager) problems.push('package.json 缺少 packageManager 字段（pnpm 版本应固定）');

  const incompatibleCount = [...deps, ...devDeps].filter((item) => !item.ok && !item.reason.includes('已移除')).length;
  const summary = { bannedHits, incompatibleCount };

  if (process.argv.includes('--write')) {
    const out = path.join(root, 'docs', 'dependencies.md');
    fs.writeFileSync(out, renderReport({ deps, devDeps, problems, summary }), 'utf-8');
    console.log(`依赖清单已写入 ${path.relative(root, out)}`);
  }

  console.log(`check:deps ${problems.length === 0 ? '通过' : '未通过'}`);
  console.log(`  运行时依赖 ${deps.length} 个 · 开发依赖 ${devDeps.length} 个 · 移除依赖命中 ${bannedHits}`);
  console.log(`  许可兼容：${incompatibleCount === 0 ? '全部兼容' : `${incompatibleCount} 项需复核`}`);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
}

main();
