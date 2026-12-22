import { FlowerWorkbenchModal, type FlowerWorkbenchTab } from '@/components/FlowerWorkbenchModal';
import type { FlowerRouteTab } from '@/lib/router';

const noop = () => {};

/**
 * 花朵杂交整页容器（FR-03）：页面模式的排阵 / 图鉴内部状态仍由原组件管理，
 * 外层只负责把路由页签（recipes / solver）与内部页签（recipes / simulator）对齐。
 */
export default function FlowerPage({
  tab,
  onTabChange,
}: {
  tab: FlowerRouteTab;
  onTabChange: (tab: FlowerRouteTab) => void;
}) {
  const handleTabChange = (next: FlowerWorkbenchTab) => {
    if (next === 'recipes') onTabChange('recipes');
    else if (next === 'simulator') onTabChange('solver');
    // 染发页签没有独立路由：保持当前 hash，避免刷新后落到不存在的页签。
  };

  return (
    <FlowerWorkbenchModal
      open
      variant="page"
      initialTab={tab === 'solver' ? 'simulator' : 'recipes'}
      onTabChange={handleTabChange}
      onClose={noop}
    />
  );
}
