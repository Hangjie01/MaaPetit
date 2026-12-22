import type { FlowerPlantCell } from './flowerHybrid';

export type CustomGardenTool = 'obstacle' | 'plant';

export interface CustomGardenEditState {
  customObstacles: boolean[];
  manualCells: Array<FlowerPlantCell | null> | null;
}

export interface CustomGardenEditOptions {
  tool: CustomGardenTool;
  /** 摆花画笔；null 表示空位橡皮。 */
  brush: FlowerPlantCell | null;
  /** 尚未手动改动画布时的基准花位（求解结果）。 */
  solvedCells: readonly (FlowerPlantCell | null)[];
  /** 次要操作（右键）：摆花工具下直接擦除；障碍工具不区分按键。 */
  erase?: boolean;
  /** 拖动障碍工具时由起始格确定的统一目标；单次点击不传，按当前格取反。 */
  obstacleTarget?: boolean;
}

/**
 * 屏幕点击/拖动修改排阵画布的单格：
 * - 涂抹障碍：点击标记障碍，再次点击取消；拖动按起始格决定统一标记或取消。
 * - 手动摆花：画笔落花、橡皮擦除；右键直接擦除（障碍同样取消标记）。
 * 返回 null 表示无需更新。
 */
export function applyCustomGardenEdit(
  state: CustomGardenEditState,
  index: number,
  options: CustomGardenEditOptions,
): CustomGardenEditState | null {
  const isObstacle = Boolean(state.customObstacles[index]);

  if (options.tool === 'obstacle') {
    const mark = options.obstacleTarget ?? !isObstacle;
    if (mark === isObstacle) return null;
    const customObstacles = [...state.customObstacles];
    customObstacles[index] = mark;
    // 地形变化后回到求解结果，与原交互保持一致。
    return { customObstacles, manualCells: null };
  }

  if (isObstacle) {
    if (!options.erase) return null;
    const customObstacles = [...state.customObstacles];
    customObstacles[index] = false;
    return { customObstacles, manualCells: state.manualCells };
  }

  const base = state.manualCells ?? options.solvedCells;
  const next: FlowerPlantCell | null = options.erase || options.brush === null ? null : options.brush;
  const current = base[index] ?? null;
  if (
    (current === null && next === null) ||
    (current !== null && next !== null && current.family === next.family && current.color === next.color)
  ) {
    return null;
  }
  const manualCells = [...base];
  manualCells[index] = next;
  return { customObstacles: state.customObstacles, manualCells };
}
