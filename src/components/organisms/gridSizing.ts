import { layout, typography } from '@/theme';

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
 * Every value below is its measured height at default Dynamic Type plus the
 * room its own text needs at `typography.maxChromeScale`, the cap each
 * scaling `Text` inside these parts carries. That cap is what makes these
 * numbers safe: `computeGridLayout` consumes the budget *exactly* on a
 * height-bound board (an SE at 375x667 with an 18x11 board lands on 666 of
 * 667 available points), so a part that can outgrow its reservation has
 * nowhere to grow into, and because the tray paints after the board the
 * overflow hides the bottom row of cells rather than clipping visibly.
 * `CHROME_TEXT` below carries the measured line boxes, and
 * gridSizing.test.ts asserts each part against them at the cap — these are
 * regressions a test can see now, not hand measurements in a comment.
 */

/**
 * Measured line boxes (px) for the `Text` nodes inside the fixed-height
 * chrome, at default Dynamic Type. Both display faces resolve their natural
 * line box tightly — Special Elite to 1.00em, Courier Prime to 1.13em —
 * measured in the web build with both faces confirmed loaded. Multiply by
 * `typography.maxChromeScale` for the worst case these parts must hold.
 */
export const CHROME_TEXT = {
  /** DividerTab region name — Special Elite at typography.size.xs. */
  tabName: 12,
  /** DividerTab "FILE 028 / 060" caption — Courier Prime at 8pt. */
  tabFile: 9,
  /** ToolKey caption ("FILL") — Special Elite at typography.size.xs. */
  toolCaption: 12,
  /** Header title — pinned lineHeight, so this is exact, not measured. */
  headerTitle: typography.size.lg * typography.lineHeight.tight,
  /** Header subtitle — pinned lineHeight. */
  headerSubtitle: typography.size.xs * typography.lineHeight.normal,
} as const;

/**
 * `padding`, split so the part of it that is *not* inter-row gaps can be
 * asserted on its own. `cardBleed` exists because the board card is not a
 * plain box: it is tilted, and the stamp hangs off its bottom-right corner.
 * Both stick out past the height `computeGridLayout` reserves for the board,
 * and the stamp is `position: absolute`, so nothing in the layout pass can
 * see it — an under-reserved bleed puts it under the tray silently.
 */
export const CHROME_PADDING = {
  /** 4 screen top + 4 + 4 + 4 between tab/header/status/board + 16 the board
   *  sheet's own padding + 8 board-to-tray + 4 screen bottom. Measured 44. */
  gaps: 44,
  /** The card's -0.4deg tilt plus the stamp's overhang past the corner.
   *  Measured 15.6 together; 18 is the conservative bound the test uses,
   *  which treats the tilt and the overhang as fully additive. */
  cardBleed: 18,
} as const;

const PARTS = {
  // DividerTab: measured 31 = 8 sticker padding + 2 + the two text lines
  // (12 + 9). At the chrome cap the text is 25.2, so the part needs 35.2.
  tab: 36,
  // Header row: measured 44, set by the back IconButton's fixed
  // layout.touchTarget floor — at default type the title/subtitle column
  // beside it is 41 (23 pinned + 18 pinned), under the floor. It takes the
  // row over at ~1.08x and needs 49.2 at the chrome cap, which is what this
  // reserves rather than the 44 the row measures today.
  header: 50,
  // The typed LIVES / ELAPSED line: measured 24.9 at default type = 18.9
  // (the heart/timer line, pinned 14pt * lineHeight.snug 1.35) + 4 vertical
  // padding (2 * spacing.xxs) + 2 hairline border (2 * border.hairline).
  // Task 15 moved every Text in this row off allowFontScaling={false} onto
  // the same typography.maxChromeScale cap every other CHROME part already
  // carries — lives remaining and elapsed time are live state a player reads
  // constantly, so freezing them at 14pt was a real accessibility cost the
  // other parts didn't pay. At the cap the line is 18.9 * 1.2 = 22.68, so the
  // part needs 22.68 + 6 = 28.68; 32 is what this reserves.
  status: 32,
  // Tool tray: measured 68 natural = 38 ToolKey cap + 2 gap + 12 caption
  // + 16 tray padding (the key's own 44pt touch floor is already cleared by
  // its 52pt content). At the chrome cap the caption is 14.4, so the part
  // needs 70.4. PuzzleToolbar derives the key row's minHeight from this
  // value, so the tray is this tall by construction — note that a minHeight
  // is a floor and cannot cap the caption; the cap does that.
  tray: 76,
  padding: CHROME_PADDING.gaps + CHROME_PADDING.cardBleed,
};

export const CHROME = {
  ...PARTS,
  total: PARTS.tab + PARTS.header + PARTS.status + PARTS.tray + PARTS.padding,
} as const;

/** Reserved px per clue number: width in the row gutter, height in the column gutter. */
const CLUE_UNIT = 13;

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
  const cellSize = Math.max(layout.gridCellMin, Math.min(layout.gridCellMax, Math.floor(Math.min(byW, byH))));
  const clueFont = Math.max(8, Math.min(13, Math.round(cellSize * 0.82)));
  return { cellSize, rowGutter, colGutter, clueFont, clueLine: clueFont + 2 };
}
