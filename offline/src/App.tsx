import { useTranslation } from 'react-i18next';
import { CROP_CATALOG } from '@/utils/cropPlantingData';
import { FLOWER_FAMILIES, FLOWER_RECIPES } from '@/utils/flowerHybrid';

/**
 * D1 可编译骨架：只验证工程、i18n 与纯逻辑迁移链路。
 * 正式外壳（两个整页容器、hash 路由、离线与 PWA）在 D2–D4 接入。
 */
export default function App() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-6 px-6 py-12">
      <header className="space-y-2">
        <p className="text-sm font-medium tracking-wide opacity-60">D1 · 可编译骨架</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">星岛工坊 Offline</h1>
        <p className="max-w-xl text-sm leading-relaxed opacity-75">
          脱离游戏与自动化的离线工具站。当前仅迁入纯逻辑、内嵌数据与单元测试，
          界面外壳将在后续阶段接入。
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="作物图鉴条目" value={CROP_CATALOG.length} />
        <Stat label="花朵花系" value={FLOWER_FAMILIES.length} />
        <Stat label="杂交配方" value={FLOWER_RECIPES.length} />
      </section>

      <p className="text-xs opacity-60">
        i18n 已就绪：{t('flowerWorkbench.title')}
      </p>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white/60 p-4 dark:border-white/15 dark:bg-white/5">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-xs opacity-65">{label}</div>
    </div>
  );
}
