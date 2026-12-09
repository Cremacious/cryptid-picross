import { BANNER_HEIGHT } from '@/ads/config';
import {
  computeBoardLayout,
  clueMetricsFor,
  rowGutterFor,
  cellAt,
  axisFor,
  strokeSteps,
  clampPan,
  CELL_MAX,
  CELL_MIN,
  ZOOM_CELL,
  ZOOM_THRESHOLD,
} from '@/components/organisms/gridSizing';
import { sampleRegions } from '@/content/sampleRegions';
import { deriveClues } from '@/engine';
import type { Grid } from '@/engine';

const clues = (n: number, k: number) => Array.from({ length: n }, () => Array.from({ length: k }, () => 1));

describe('computeBoardLayout', () => {
  it('caps a small board at CELL_MAX', () => {
    const l = computeBoardLayout({ width: 374, height: 560, rowClues: clues(5, 2), colClues: clues(5, 2) });
    expect(l.cellSize).toBe(CELL_MAX);
    expect(l.zoomAvailable).toBe(false);
  });

  it('fits a big board inside the box on both axes', () => {
    const l = computeBoardLayout({ width: 374, height: 560, rowClues: clues(25, 5), colClues: clues(25, 5) });
    expect(l.rowGutter + l.boardWidth).toBeLessThanOrEqual(374);
    expect(l.colGutter + l.boardHeight).toBeLessThanOrEqual(560);
    expect(l.cellSize).toBeGreaterThan(CELL_MIN);
  });

  it('widens the gutters for longer clues', () => {
    const few = computeBoardLayout({ width: 374, height: 560, rowClues: clues(15, 1), colClues: clues(15, 1) });
    const many = computeBoardLayout({ width: 374, height: 560, rowClues: clues(15, 6), colClues: clues(15, 6) });
    expect(many.rowGutter).toBeGreaterThan(few.rowGutter);
    expect(many.colGutter).toBeGreaterThan(few.colGutter);
  });

  it('counts digits, so a two-digit clue gets the room it needs', () => {
    const font = 12;
    expect(rowGutterFor([[12, 10]], font)).toBeGreaterThan(rowGutterFor([[1, 1]], font));
  });

  it('scales the clue font with the cell, within 9–15pt', () => {
    expect(clueMetricsFor(48).clueFont).toBe(15);
    expect(clueMetricsFor(10).clueFont).toBe(9);
  });

  it('offers zoom only when fit cells drop below the threshold', () => {
    const dense = computeBoardLayout({ width: 359, height: 480, rowClues: clues(25, 4), colClues: clues(25, 4) });
    expect(dense.fitCellSize).toBeLessThan(ZOOM_THRESHOLD);
    expect(dense.zoomAvailable).toBe(true);
    const easy = computeBoardLayout({ width: 359, height: 480, rowClues: clues(8, 2), colClues: clues(8, 2) });
    expect(easy.zoomAvailable).toBe(false);
  });

  it('zooms to ZOOM_CELL, and ignores a zoom request on a board that does not need it', () => {
    const dense = computeBoardLayout({ width: 359, height: 480, rowClues: clues(25, 4), colClues: clues(25, 4), zoomed: true });
    expect(dense.zoomed).toBe(true);
    expect(dense.cellSize).toBe(ZOOM_CELL);
    const easy = computeBoardLayout({ width: 359, height: 480, rowClues: clues(8, 2), colClues: clues(8, 2), zoomed: true });
    expect(easy.zoomed).toBe(false);
  });

  it('falls back to the floor when the box is not measured yet', () => {
    const l = computeBoardLayout({ width: 0, height: 0, rowClues: clues(5, 1), colClues: clues(5, 1) });
    expect(l.cellSize).toBe(CELL_MIN);
  });
});

describe('stroke geometry', () => {
  it('finds the cell under a point by pitch, and nothing outside the board', () => {
    expect(cellAt(0, 0, 20, 5, 5)).toEqual({ r: 0, c: 0 });
    expect(cellAt(59, 21, 20, 5, 5)).toEqual({ r: 1, c: 2 });
    expect(cellAt(100, 10, 20, 5, 5)).toBeNull();
    expect(cellAt(-1, 10, 20, 5, 5)).toBeNull();
  });

  it('locks to the axis of the first move', () => {
    expect(axisFor({ r: 2, c: 2 }, { r: 2, c: 2 })).toBeNull();
    expect(axisFor({ r: 2, c: 2 }, { r: 2, c: 4 })).toBe('row');
    expect(axisFor({ r: 2, c: 2 }, { r: 5, c: 3 })).toBe('col');
    // A perfect diagonal reads as a row (the more common drag).
    expect(axisFor({ r: 2, c: 2 }, { r: 3, c: 3 })).toBe('row');
  });

  it('paints every cell a fast swipe skipped, in order', () => {
    expect(strokeSteps({ r: 1, c: 0 }, { r: 1, c: 0 }, { r: 1, c: 3 }, 'row')).toEqual([
      { r: 1, c: 1 },
      { r: 1, c: 2 },
      { r: 1, c: 3 },
    ]);
    expect(strokeSteps({ r: 4, c: 2 }, { r: 4, c: 2 }, { r: 2, c: 2 }, 'col')).toEqual([
      { r: 3, c: 2 },
      { r: 2, c: 2 },
    ]);
  });

  it('keeps a zoomed board inside its viewport', () => {
    expect(clampPan(20, 600, 300)).toBe(0);
    expect(clampPan(-500, 600, 300)).toBe(-300);
    expect(clampPan(-100, 600, 300)).toBe(-100);
    expect(clampPan(-50, 200, 300)).toBe(0); // content smaller than the viewport never pans
  });
});

/*
 * Every puzzle in the catalogue on the smallest iPhone the app supports
 * (SE, 375x667). The board box is what PuzzlePlayScreen leaves after the
 * header, status line and tool bar — measured in the web build at about
 * 359x500; 480 here keeps a margin for larger Dynamic Type in the header.
 */
const SE_BOX_H = 480;
// Free players also get a 50pt banner under the tool bar, plus 8pt more gap
// between the tool bar and the ad. SE has no home-indicator inset.
const SE_BOX_H_WITH_BANNER = SE_BOX_H - BANNER_HEIGHT - 8;

describe.each([
  ['no ads (unlock owned)', SE_BOX_H],
  ['with the ad banner', SE_BOX_H_WITH_BANNER],
])('every catalogue puzzle works on an iPhone SE — %s', (_label, BOX_H) => {
  const BOX_W = 359;
  const puzzles = sampleRegions.flatMap((r) => r.puzzles);

  const layoutFor = (grid: number[][], zoomed = false) => {
    const { row, col } = deriveClues(grid as Grid);
    return computeBoardLayout({ width: BOX_W, height: BOX_H, rowClues: row, colClues: col, zoomed });
  };

  it('has the whole 300-puzzle catalogue loaded (so the sweep below is not empty)', () => {
    expect(puzzles).toHaveLength(300);
  });

  it('fits every puzzle whole on BOTH axes at fit size', () => {
    const bad: string[] = [];
    for (const p of puzzles) {
      const l = layoutFor(p.grid as number[][]);
      if (l.rowGutter + l.boardWidth > BOX_W || l.colGutter + l.boardHeight > BOX_H) bad.push(p.id);
    }
    expect(bad).toEqual([]);
  });

  it('gives every puzzle a comfortable cell: big enough at fit, or a zoom to 30pt', () => {
    const bad: string[] = [];
    for (const p of puzzles) {
      const fit = layoutFor(p.grid as number[][]);
      if (fit.cellSize >= ZOOM_THRESHOLD) continue;
      const zoom = layoutFor(p.grid as number[][], true);
      if (!zoom.zoomed || zoom.cellSize < ZOOM_CELL) bad.push(p.id);
    }
    expect(bad).toEqual([]);
  });
});
