import { layout } from '@/theme';
import { computeBoardLayout, CELL_MIN } from '@/components/organisms/gridSizing';

describe('layout tokens describe what the app actually does', () => {
  it('has one definition of the minimum cell size', () => {
    const clues = Array.from({ length: 25 }, () => [1, 1, 1, 1, 1, 1, 1, 1]);
    const l = computeBoardLayout({ width: 304, height: 380, rowClues: clues, colClues: clues });
    expect(l.cellSize).toBeGreaterThanOrEqual(layout.gridCellMin);
    expect(CELL_MIN).toBe(layout.gridCellMin);
    expect(layout.gridCellMin).toBe(9);
  });

  it('no longer carries a toolbar height nothing reads', () => {
    expect((layout as Record<string, unknown>).toolbarHeight).toBeUndefined();
  });
});
