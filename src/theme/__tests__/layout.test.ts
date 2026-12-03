import { layout } from '@/theme';
import { computeGridLayout } from '@/components/organisms/gridSizing';

describe('layout tokens describe what the app actually does', () => {
  it('has one definition of the minimum cell size', () => {
    const l = computeGridLayout({
      windowWidth: 320, windowHeight: 568, rows: 25, cols: 25, maxRowClue: 8, maxColClue: 8,
    });
    expect(l.cellSize).toBeGreaterThanOrEqual(layout.gridCellMin);
    expect(layout.gridCellMin).toBe(9);
  });

  it('no longer carries a toolbar height nothing reads', () => {
    expect((layout as Record<string, unknown>).toolbarHeight).toBeUndefined();
  });
});
