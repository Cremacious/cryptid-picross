import { layout } from '@/theme';

/**
 * Layout for the play grid, sized so the WHOLE puzzle (clue gutters + every cell) fits on
 * screen without scrolling — the nonogram.com approach: small cells, but the full board is
 * always visible. The clue gutters grow with the longest clue so dense Expert boards still
 * fit, and cells shrink to fill whatever space is left.
 */
export interface GridLayout {
  cellSize: number;
  /** Width of the left row-clue gutter. */
  rowGutter: number;
  /** Height of the top column-clue gutter. */
  colGutter: number;
  /** Clue number font size (scaled down with the cell so digits fit the pills). */
  clueFont: number;
  clueLine: number;
}

/**
 * Height reserved from the window for everything that is not the board, built from the
 * real Case File chrome parts: change `PARTS.tray` and `CHROME.total` (derived from
 * `PARTS`, not re-typed) moves with it — no silent 300px guess to drift out of sync.
 *
 * This does NOT include safe-area insets — see `computeGridLayout`'s `safeArea` param.
 */
const PARTS = {
  tab: 34,       // DividerTab
  header: 58,    // back button (IconButton, fixed layout.touchTarget=44) + stacked title/subtitle + padding
  status: 40,    // the typed LIVES / ELAPSED line (13px text + padding + margin)
  tray: 88,      // ToolKey caps (>= touchTarget) + typed labels + tray padding
  padding: 72,   // screen padding, card padding, tray's outer margin, gaps between the above
};

export const CHROME = {
  ...PARTS,
  total: PARTS.tab + PARTS.header + PARTS.status + PARTS.tray + PARTS.padding,
} as const;

/** Reserved px per clue number: width in the row gutter, height in the column gutter. */
const CLUE_UNIT = 13;
/** Cells never go below this — below it a nonogram is genuinely untappable.
 *  layout.gridCellMin says 14 and is not read by anything; Task 15 reconciles them. */
const CELL_MIN = 9;

export function computeGridLayout(p: {
  windowWidth: number;
  windowHeight: number;
  rows: number;
  cols: number;
  /** Most clue numbers in any single row / column (from deriveClues). */
  maxRowClue: number;
  maxColClue: number;
  /**
   * Device safe-area insets to reserve on top of `CHROME.total`, typically
   * `insets.top + insets.bottom` from `useSafeAreaInsets()`. `useWindowDimensions()`
   * reports the FULL screen height on iOS — notch and home-indicator included — so
   * any caller that renders inside the safe area (every real screen) MUST pass this
   * or the board overflows under the notch/home indicator on every notched iPhone
   * (81–93px, dwarfing every other named chrome part). Defaults to 0 only so
   * existing callers not yet wired to safe-area insets keep compiling.
   */
  safeArea?: number;
}): GridLayout {
  const safeArea = p.safeArea ?? 0;
  const rowGutter = Math.max(30, p.maxRowClue * CLUE_UNIT + 10);
  const colGutter = Math.max(30, p.maxColClue * CLUE_UNIT + 8);
  const availW = p.windowWidth - layout.screenPadding * 2 - rowGutter;
  const availH = p.windowHeight - CHROME.total - safeArea - colGutter;
  const byW = p.cols > 0 ? availW / p.cols : layout.gridCellMax;
  const byH = p.rows > 0 ? availH / p.rows : layout.gridCellMax;
  const cellSize = Math.max(CELL_MIN, Math.min(layout.gridCellMax, Math.floor(Math.min(byW, byH))));
  const clueFont = Math.max(8, Math.min(13, Math.round(cellSize * 0.82)));
  return { cellSize, rowGutter, colGutter, clueFont, clueLine: clueFont + 2 };
}
