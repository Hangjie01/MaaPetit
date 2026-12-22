import { CropWorkbenchModal } from '@/components/CropWorkbenchModal';
import type { CropRouteTab } from '@/lib/router';

const noop = () => {};

/**
 * 作物 · 堆肥整页容器（FR-03）：直接复用上游页面模式的工作台，
 * 不复制、不改写其内部业务逻辑与算法；页签状态由外层 hash 路由驱动。
 */
export default function CropPage({
  tab,
  onTabChange,
}: {
  tab: CropRouteTab;
  onTabChange: (tab: CropRouteTab) => void;
}) {
  return (
    <CropWorkbenchModal
      open
      variant="page"
      initialTab={tab}
      onTabChange={onTabChange}
      onClose={noop}
    />
  );
}
