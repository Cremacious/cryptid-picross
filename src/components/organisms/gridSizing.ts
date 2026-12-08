import { layout } from '@/theme';

/**
 * Board layout (Overhaul 2, Dec 2026).
 *
 * The old version guessed the board's room from the window size minus a
 * hand-summed budget of every other row on the screen, and broke whenever a
 * row changed. Now the play screen measures the space the board actually has
 * (`onLayout`) and passes it in, so the maths below only has to split that
 * box between the clue gutters and the cells.
 *
 * Two modes:
 *  - fit: the whole board is visible. Cells shrink to whatever fits.
 *  - zoom: offered only when fit cells would be smaller than
 *    `ZOOM_THRESHOLD`. Cells become `ZOOM_CELL`, the board pans under pinned
 *    clue strips, and the player moves around with two fingers.
 */

/** Below this fit size (pt) a cell is hard to hit reliably, so zoom is offered. */
export const ZOOM_THRESHOLD = 24;
/** Cell size (pt) in zoom mode: comfortably above Apple's ~28pt minimum for dense grids. */
export const ZOOM_CELL = 30;
/** Largest cell, so a 5x5 does not turn into five dinner plates. */
export const CELL_MAX = 48;
/** Smallest cell the fit maths will return. */
export const CELL_MIN = layout.gridCellMin;

export interface ClueMetrics {
  clueFont: number;
  clueLine: number;
}

export interface BoardLayout extends ClueMetrics {
  cellSize: number;
  /** Width of the left row-clue gutter. */
  rowGutter: number;
  /** Height of the top column-clue gutter. */
  colGutter: number;
  /** Cells only (no gutters). */
  boardWidth: number;
  boardHeight: number;
  /** The fit-mode cell size, whichever mode is active. */
  fitCellSize: number;
  /** Fit cells are below ZOOM_THRESHOLD, so the zoom control should show. */
  zoomAvailable: boolean;
  zoomed: boolean;
}

/** Clue type scales with the cell so digits stay legible but never crowd. */
export function clueMetricsFor(cellSize: number): ClueMetrics {
  const clueFont = Math.max(9, Math.min(15, Math.round(cellSize * 0.62)));
  return { clueFont, clueLine: clueFont + 3 };
}

/** Approximate advance width of one tabular digit, as a fraction of font size. */
const DIGIT_EM = 0.62;
const ROW_CLUE_GAP = 4;
const ROW_GUTTER_PAD = 10;
const COL_GUTTER_PAD = 6;

const digits = (n: number) => String(n).length;

/** Widest row-clue run, measured in digits and gaps rather than clue count. */
export function rowGutterFor(rowClues: number[][], clueFont: number): number {
  let widest = 0;
  for (const clue of rowClues) {
    const ds = clue.reduce((sum, n) => sum + digits(n), 0);
    const w = ds * clueFont * DIGIT_EM + Math.max(0, clue.length - 1) * ROW_CLUE_GAP;
    if (w > widest) widest = w;
  }
  return Math.ceil(Math.max(clueFont * 1.6, widest + ROW_GUTTER_PAD));
}

export function colGutterFor(colClues: number[][], clueLine: number): number {
  const most = colClues.reduce((m, c) => Math.max(m, c.length), 1);
  return Math.ceil(most * clueLine + COL_GUTTER_PAD);
}

export function computeBoardLayout(p: {
  /** The box the board may use, gutters included. */
  width: number;
  height: number;
  rowClues: number[][];
  colClues: number[][];
  zoomed?: boolean;
}): BoardLayout {
  const rows = p.rowClues.length;
  const cols = p.colClues.length;

  const gutters = (cell: number) => {
    const m = clueMetricsFor(cell);
    return { ...m, rowGutter: rowGutterFor(p.rowClues, m.clueFont), colGutter: colGutterFor(p.colClues, m.clueLine) };
  };

  // Gutters depend on the clue font, which depends on the cell, which depends
  // on the gutters. Three rounds settle it (the font only moves in 1pt steps).
  let fit = CELL_MAX;
  for (let i = 0; i < 3; i += 1) {
    const g = gutters(fit);
    const byW = cols > 0 ? (p.width - g.rowGutter) / cols : CELL_MAX;
    const byH = rows > 0 ? (p.height - g.colGutter) / rows : CELL_MAX;
    fit = Math.max(CELL_MIN, Math.min(CELL_MAX, Math.floor(Math.min(byW, byH))));
  }

  // Unmeasured (first render): never offer zoom off a placeholder size.
  const zoomAvailable = p.width > 0 && p.height > 0 && fit < ZOOM_THRESHOLD;
  const zoomed = zoomAvailable && p.zoomed === true;
  const cellSize = zoomed ? ZOOM_CELL : fit;
  const g = gutters(cellSize);

  return {
    cellSize,
    rowGutter: g.rowGutter,
    colGutter: g.colGutter,
    clueFont: g.clueFont,
    clueLine: g.clueLine,
    boardWidth: cols * cellSize,
    boardHeight: rows * cellSize,
    fitCellSize: fit,
    zoomAvailable,
    zoomed,
  };
}

/** Which cell a point (relative to the cell area's top-left) is over, or null. */
export function cellAt(
  x: number,
  y: number,
  cellSize: number,
  rows: number,
  cols: number,
): { r: number; c: number } | null {
  if (cellSize <= 0) return null;
  const c = Math.floor(x / cellSize);
  const r = Math.floor(y / cellSize);
  if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
  return { r, c };
}

/**
 * The cells a locked drag should paint when the finger moves from `last` to
 * `to`. A stroke locks to the row or column it first moves along, and fast
 * swipes that skip cells between two touch samples still paint every cell in
 * between. Returns [] while the finger is still on the start cell.
 */
export function strokeSteps(
  start: { r: number; c: number },
  last: { r: number; c: number },
  to: { r: number; c: number },
  axis: 'row' | 'col',
): { r: number; c: number }[] {
  const out: { r: number; c: number }[] = [];
  if (axis === 'row') {
    const step = to.c > last.c ? 1 : -1;
    for (let c = last.c + step; step > 0 ? c <= to.c : c >= to.c; c += step) out.push({ r: start.r, c });
  } else {
    const step = to.r > last.r ? 1 : -1;
    for (let r = last.r + step; step > 0 ? r <= to.r : r >= to.r; r += step) out.push({ r, c: start.c });
  }
  return out;
}

/** Decide a stroke's axis from its first move off the start cell. */
export function axisFor(start: { r: number; c: number }, to: { r: number; c: number }): 'row' | 'col' | null {
  const dr = Math.abs(to.r - start.r);
  const dc = Math.abs(to.c - start.c);
  if (dr === 0 && dc === 0) return null;
  return dc >= dr ? 'row' : 'col';
}

/** Keep a zoomed board inside its viewport. */
export function clampPan(offset: number, content: number, viewport: number): number {
  const min = Math.min(0, viewport - content);
  return Math.max(min, Math.min(0, offset));
}
