import { describe, expect, it } from 'vitest';
import { applyCustomGardenEdit, type CustomGardenEditOptions, type CustomGardenEditState } from '@/utils/flowerCellEdit';
import type { FlowerPlantCell } from '@/utils/flowerHybrid';

const rosy: FlowerPlantCell = { family: 'moon_rose', color: 'pink' };
const blue: FlowerPlantCell = { family: 'moon_rose', color: 'blue' };

const state = (overrides: Partial<CustomGardenEditState> = {}): CustomGardenEditState => ({
  customObstacles: [false, false, false, false],
  manualCells: null,
  ...overrides,
});

const options = (overrides: Partial<CustomGardenEditOptions> = {}): CustomGardenEditOptions => ({
  tool: 'obstacle',
  brush: rosy,
  solvedCells: [rosy, null, blue, null],
  ...overrides,
});

describe('排阵画布格子编辑', () => {
  it('涂抹障碍：点击空位标记，再次点击同一格取消', () => {
    const first = applyCustomGardenEdit(state(), 1, options())!;
    expect(first.customObstacles).toEqual([false, true, false, false]);
    expect(first.manualCells).toBeNull();

    const second = applyCustomGardenEdit(first, 1, options())!;
    expect(second.customObstacles).toEqual([false, false, false, false]);
    expect(second.manualCells).toBeNull();
    expect(second.customObstacles).not.toBe(first.customObstacles);
  });

  it('涂抹障碍：已处于目标状态时不产生更新', () => {
    const marked = state({ customObstacles: [true, false, false, false] });
    expect(applyCustomGardenEdit(marked, 0, options({ obstacleTarget: true }))).toBeNull();
    expect(applyCustomGardenEdit(marked, 1, options({ obstacleTarget: false }))).toBeNull();
  });

  it('拖动涂抹：按起始格决定整段统一标记或取消', () => {
    const start = applyCustomGardenEdit(state(), 0, options({ obstacleTarget: true }))!;
    const next = applyCustomGardenEdit(start, 2, options({ obstacleTarget: true }))!;
    expect(next.customObstacles).toEqual([true, false, true, false]);

    const clearing = applyCustomGardenEdit(next, 0, options({ obstacleTarget: false }))!;
    expect(clearing.customObstacles).toEqual([false, false, true, false]);
    const afterClear = applyCustomGardenEdit(clearing, 2, options({ obstacleTarget: false }))!;
    expect(afterClear.customObstacles).toEqual([false, false, false, false]);
  });

  it('涂抹障碍会清掉手动微调，回到自动求解结果', () => {
    const manual = state({ manualCells: [rosy, null, rosy, null] });
    const result = applyCustomGardenEdit(manual, 1, options())!;
    expect(result.customObstacles[1]).toBe(true);
    expect(result.manualCells).toBeNull();
  });

  it('手动摆花：落花、同色重复点击无变化、橡皮与右键擦除', () => {
    const base = state();
    const planted = applyCustomGardenEdit(base, 1, options({ tool: 'plant' }))!;
    expect(planted.manualCells).toEqual([rosy, rosy, blue, null]);
    expect(applyCustomGardenEdit(planted, 1, options({ tool: 'plant' }))).toBeNull();

    const other = applyCustomGardenEdit(planted, 1, options({ tool: 'plant', brush: blue }))!;
    expect(other.manualCells?.[1]).toEqual(blue);

    const erased = applyCustomGardenEdit(other, 1, options({ tool: 'plant', erase: true }))!;
    expect(erased.manualCells).toEqual([rosy, null, blue, null]);

    const brushErased = applyCustomGardenEdit(other, 1, options({ tool: 'plant', brush: null }))!;
    expect(brushErased.manualCells).toEqual([rosy, null, blue, null]);

    const emptyErase = applyCustomGardenEdit(base, 3, options({ tool: 'plant', brush: null }));
    expect(emptyErase).toBeNull();
  });

  it('手动摆花：点击障碍不覆盖也不种花，右键擦除可取消障碍', () => {
    const blocked = state({ customObstacles: [false, true, false, false], manualCells: [rosy, null, null, null] });
    expect(applyCustomGardenEdit(blocked, 1, options({ tool: 'plant' }))).toBeNull();

    const cleared = applyCustomGardenEdit(blocked, 1, options({ tool: 'plant', erase: true }))!;
    expect(cleared.customObstacles).toEqual([false, false, false, false]);
    expect(cleared.manualCells).toEqual([rosy, null, null, null]);
  });
});
