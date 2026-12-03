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
/*
 * Re-measured in Task 11 against the assembled screen (web build, 375x812,
 * both display faces loaded, `getBoundingClientRect` on each part). Task 9
 * sourced these from the atoms in isolation plus the mockup, and four of the
 * five came out high — 292 reserved against 232 actually used, i.e. 60pt of
 * board thrown away on the one screen whose brief is "the grid itself needs
 * to be large and the focus as much as possible".
 *
 * Each value below is the measured height plus, where a part contains a
 * `Text` whose `lineHeight` this codebase does not pin, a stated allowance
 * for iOS resolving the font's own line metrics differently from the browser.
 * Where every line height is pinned, there is no allowance.
 */
const PARTS = {
  // DividerTab: measured 31 (sticker = 4 padding + 12pt region name + 2 +
  // 8pt file caption + 4 padding, on a kraft body with no extra padding).
  // +5: neither of the sticker's two Texts pins a lineHeight.
  tab: 36,
  // Header row: measured 44, set by the back IconButton's fixed
  // layout.touchTarget floor — the title/subtitle column beside it measures
  // 36 (23 pinned title + 13 subtitle), so it never drives the row height.
  // Font-independent as a result; +2 is rounding only.
  header: 46,
  // The typed LIVES / ELAPSED line: measured 24.9 = 18.9 (pinned 14pt line)
  // + 4 vertical padding + 2 hairline border. Every line height in it is
  // pinned, so no allowance.
  status: 26,
  // Tool tray: measured 68 natural = 38 cap + 2 gap + 12 caption (one
  // ToolKey, whose own 44pt minHeight is already cleared) + 16 tray padding.
  // +8: ToolKey's caption does not pin a lineHeight. PuzzleToolbar derives
  // the key row's minHeight from this value, so the tray is this tall by
  // construction rather than by coincidence.
  tray: 76,
  // Measured 44 of real gaps: 4 screen top + 4 + 4 + 4 between tab/header/
  // status/board + 16 the board sheet's own padding + 8 board-to-tray + 4
  // screen bottom. +16 for the two things that stick out of the board card's
  // box rather than sitting above or below it: its -0.4deg tilt (~3pt of
  // extra bounding height at this width) and the stamp's overhang past the
  // bottom-right corner. Without that the stamp lands under the tray, which
  // paints after it.
  padding: 60,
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
