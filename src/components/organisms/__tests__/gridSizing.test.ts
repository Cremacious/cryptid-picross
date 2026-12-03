import {
  computeGridLayout,
  CHROME,
  CHROME_TEXT,
  CHROME_PADDING,
} from '@/components/organisms/gridSizing';
import { CAP_HEIGHT } from '@/components/atoms/ToolKey';
import { sampleRegions } from '@/content/sampleRegions';
import { deriveClues } from '@/engine';
import type { Grid } from '@/engine';
import { layout, typography, spacing, border } from '@/theme';

const base = { windowWidth: 390, windowHeight: 844, maxRowClue: 3, maxColClue: 3 };

describe('computeGridLayout', () => {
  it('grows a small grid toward the cell cap', () => {
    const l = computeGridLayout({ ...base, rows: 5, cols: 5 });
    expect(l.cellSize).toBe(56);
    expect(l.clueFont).toBeLessThanOrEqual(13);
  });

  it('fits a big grid on screen: cells shrink but the whole board still fits the width', () => {
    const l = computeGridLayout({ windowWidth: 390, windowHeight: 844, rows: 25, cols: 25, maxRowClue: 5, maxColClue: 5 });
    const totalWidth = l.rowGutter + l.cellSize * 25 + 16 * 2; // + screen padding
    expect(totalWidth).toBeLessThanOrEqual(390);
    // NOT `>= gridCellMin` — `Math.max(layout.gridCellMin, ...)` makes that
    // true by construction, including in the one case that matters (the board
    // did not fit and was clamped up to the floor anyway). What is worth
    // asserting is that this board did not need the floor at all: it shrank to
    // a size it genuinely fits at, with the floor still in reserve.
    expect(l.cellSize).toBeGreaterThan(layout.gridCellMin);
  });

  it('widens the clue gutters for longer clues', () => {
    const few = computeGridLayout({ ...base, rows: 15, cols: 15, maxRowClue: 1, maxColClue: 1 });
    const many = computeGridLayout({ ...base, rows: 15, cols: 15, maxRowClue: 6, maxColClue: 6 });
    expect(many.rowGutter).toBeGreaterThan(few.rowGutter);
    expect(many.colGutter).toBeGreaterThan(few.colGutter);
  });

  it('scales the clue font down with the cell so digits fit the pills', () => {
    const big = computeGridLayout({ ...base, rows: 5, cols: 5 });
    const small = computeGridLayout({ ...base, rows: 25, cols: 25, maxRowClue: 5, maxColClue: 5 });
    expect(small.clueFont).toBeLessThan(big.clueFont);
  });

  it('falls back gracefully when dimensions are unknown (jest / first render)', () => {
    const l = computeGridLayout({ windowWidth: 0, windowHeight: 0, rows: 5, cols: 5, maxRowClue: 3, maxColClue: 3 });
    expect(l.cellSize).toBe(9);
  });
});

describe('chrome accounting', () => {
  it('builds the reserved height from named parts, not a magic number', () => {
    const sum = CHROME.tab + CHROME.header + CHROME.status + CHROME.tray + CHROME.padding;
    expect(CHROME.total).toBe(sum);
  });

  it('reserves enough for a tray that clears the touch target', () => {
    expect(CHROME.tray).toBeGreaterThanOrEqual(layout.touchTarget);
  });

  it('fits a 25x25 board on a small phone without going under the cell floor', () => {
    const l = computeGridLayout({
      windowWidth: 375, windowHeight: 667, rows: 25, cols: 25, maxRowClue: 7, maxColClue: 7,
    });
    const boardH = l.cellSize * 25 + l.colGutter;
    expect(boardH).toBeLessThanOrEqual(667 - CHROME.total);
    // This board lands exactly ON the cell floor, so `>= gridCellMin` would be
    // vacuous here in the most dangerous possible way: it is also what a board
    // that does NOT fit looks like after `Math.max` clamps it up. The real
    // assertion is the width, which `computeGridLayout` does not clamp.
    expect(l.cellSize).toBe(layout.gridCellMin);
    expect(l.rowGutter + l.cellSize * 25).toBeLessThanOrEqual(375 - layout.screenPadding * 2);
  });

  it('does not blow a 5x5 board up past the cell ceiling', () => {
    const l = computeGridLayout({
      windowWidth: 430, windowHeight: 932, rows: 5, cols: 5, maxRowClue: 2, maxColClue: 2,
    });
    expect(l.cellSize).toBeLessThanOrEqual(layout.gridCellMax);
  });
});

/*
 * The two assertions above (total === sum, tray >= touchTarget) cannot catch
 * an *under*-reserved part, which is the dangerous direction: computeGridLayout
 * consumes this budget exactly on a height-bound board, so a part that
 * outgrows its reservation has nowhere to grow into, and the tray paints after
 * the board — the overflow hides the bottom row of cells instead of clipping
 * where anyone would see it. These turn the hand measurements behind CHROME
 * into regressions, and they are written at typography.maxChromeScale because
 * that, not the default text size, is the worst case these parts must hold.
 */
describe('chrome parts reserve their own content at the Dynamic Type cap', () => {
  const cap = typography.maxChromeScale;

  it('the divider tab reserves its sticker', () => {
    // DividerTab: PaperSurface padding="xs" around a column of two Texts,
    // the second with marginTop spacing.xxs. The kraft body adds no padding.
    const sticker = spacing.xs * 2 + spacing.xxs + (CHROME_TEXT.tabName + CHROME_TEXT.tabFile) * cap;
    expect(CHROME.tab).toBeGreaterThanOrEqual(sticker);
  });

  it('the header reserves the taller of the back button and the title column', () => {
    // The row is `alignItems: 'center'`, so its height is the tallest child:
    // the back IconButton's fixed floor, or the title/subtitle column once
    // Dynamic Type pushes the column past it.
    const column = (CHROME_TEXT.headerTitle + CHROME_TEXT.headerSubtitle) * cap;
    expect(CHROME.header).toBeGreaterThanOrEqual(Math.max(layout.touchTarget, column));
    // ...and the column really does overtake the button, which is why this
    // part cannot be left at the 44 it measures at default type.
    expect(column).toBeGreaterThan(layout.touchTarget);
  });

  it('the status line reserves the LIVES/ELAPSED row at the chrome cap', () => {
    // PuzzlePlayScreen's status row: a 14pt (typography.size.sm) line at
    // lineHeight.snug (1.35), plus 2 * spacing.xxs vertical padding and
    // 2 * border.hairline for the hairline box around it. Task 15 moved this
    // row's Texts off allowFontScaling={false} onto the same cap as every
    // other CHROME part, so it must reserve its content at the cap too.
    const line = typography.size.sm * typography.lineHeight.snug * cap;
    const row = line + spacing.xxs * 2 + border.hairline * 2;
    expect(CHROME.status).toBeGreaterThanOrEqual(row);
  });

  it('the tray reserves a tool key, cap plus caption, inside its own padding', () => {
    // PuzzleToolbar: PaperSurface padding="sm", and each ToolKey is a column
    // of the fixed cap, a spacing.xxs gap, and the scaling caption.
    const key = CAP_HEIGHT + spacing.xxs + CHROME_TEXT.toolCaption * cap;
    expect(CHROME.tray - spacing.sm * 2).toBeGreaterThanOrEqual(key);
    // The key row's minHeight is derived from CHROME.tray, so the tray is
    // never SHORTER than this; a floor cannot cap the caption, though, which
    // is what maxFontSizeMultiplier on it is for.
    expect(CHROME.tray - spacing.sm * 2).toBeGreaterThanOrEqual(layout.touchTarget);
  });

  it('the padding reserves the board card bleed: its tilt plus the stamp overhang', () => {
    const DEG = Math.PI / 180;
    // Stamp.tsx's own box, from the tokens it is built from. Its Text sets
    // allowFontScaling={false}, so unlike the parts above this does not move
    // with Dynamic Type — but it IS rotated -7deg, and PuzzlePlayScreen hangs
    // it spacing.xs past the card's bottom edge.
    const stampBoxH = border.thick * 2 + spacing.xs * 2 + typography.size.md;
    const stampBoxW = 174; // "UNVERIFIED" at typography.size.md display — measured
    const STAMP_DEG = 7;
    const drop =
      (stampBoxW * Math.sin(STAMP_DEG * DEG) + stampBoxH * Math.cos(STAMP_DEG * DEG) - stampBoxH) / 2;
    const stampOverhang = spacing.xs + drop;

    // The card's own -0.4deg tilt, at the widest screen the app runs on.
    const tilt = 375 * Math.sin(0.4 * DEG);

    expect(CHROME_PADDING.cardBleed).toBeGreaterThanOrEqual(stampOverhang + tilt);
    expect(CHROME.padding).toBe(CHROME_PADDING.gaps + CHROME_PADDING.cardBleed);
  });
});

describe('safe-area insets (the part CHROME cannot see on its own)', () => {
  // useWindowDimensions() reports the FULL screen on iOS — notch and home indicator
  // included — so computeGridLayout must subtract safeArea too, not just CHROME.total,
  // or a row-tall board (more rows than columns, so height is the binding dimension)
  // overflows under the notch on every notched iPhone. These use real catalogue grid
  // shapes (14x9, 18x11) and real device safe-area insets, not the generous square
  // grids the other tests use, so the height budget is actually the tight constraint.

  it('fits a 14x9 board on a notched iPhone (insets.top 47 + insets.bottom 34)', () => {
    const safeArea = 47 + 34; // iPhone 14/15/16 standard notch + home indicator
    const l = computeGridLayout({
      windowWidth: 390, windowHeight: 844, rows: 14, cols: 9, maxRowClue: 5, maxColClue: 5, safeArea,
    });
    const boardH = l.cellSize * 14 + l.colGutter;
    expect(boardH).toBeLessThanOrEqual(844 - CHROME.total - safeArea);
  });

  it('fits an 18x11 board on an iPhone SE (insets.top 20 + insets.bottom 0)', () => {
    const safeArea = 20 + 0; // iPhone SE: status bar only, no home indicator
    const l = computeGridLayout({
      windowWidth: 375, windowHeight: 667, rows: 18, cols: 11, maxRowClue: 5, maxColClue: 4, safeArea,
    });
    const boardH = l.cellSize * 18 + l.colGutter;
    expect(boardH).toBeLessThanOrEqual(667 - CHROME.total - safeArea);
  });

  it('defaults safeArea to 0 so existing callers (pre-Task-11) keep compiling and behaving', () => {
    const withoutParam = computeGridLayout({ ...base, rows: 10, cols: 10 });
    const withZero = computeGridLayout({ ...base, rows: 10, cols: 10, safeArea: 0 });
    expect(withoutParam).toEqual(withZero);
  });
});

/*
 * `computeGridLayout`'s last line is
 * `Math.max(layout.gridCellMin, Math.min(layout.gridCellMax, floor(...)))`.
 * The `Math.min` ceiling is harmless, but the `Math.max` floor silently turns
 * "this puzzle does not fit" into "this puzzle overflows": a board whose
 * natural cell size computes below 9 is handed 9 anyway, and because the width
 * is never re-checked afterwards the extra pixels spill past the screen
 * padding. The chrome guards above cover chrome drift; nothing above covers
 * puzzle SHAPE or CLUE DENSITY, which is the other half of the same budget.
 *
 * All 300 catalogue puzzles fit today — the tightest is southwest-060 (25x25,
 * maxRowClue 7) at exactly cellSize 9 with 17px of width to spare. But a new
 * 25x25 with maxRowClue >= 9 pushes the row gutter to 127, computes a natural
 * cell of 8, gets clamped back up to 9, and overflows the width by ~9px with
 * no existing test failing. This guard walks the real catalogue on the
 * smallest device the app supports and asserts BOTH axes, so a new puzzle that
 * does not fit fails here rather than on someone's phone.
 */
describe('every catalogue puzzle fits the smallest supported screen', () => {
  // iPhone SE: 375x667, status bar only, no home indicator.
  const WINDOW_W = 375;
  const WINDOW_H = 667;
  const SAFE_AREA = 20;

  const puzzles = sampleRegions.flatMap((r) => r.puzzles);

  const fitFor = (grid: number[][]) => {
    const { row, col } = deriveClues(grid as Grid);
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const l = computeGridLayout({
      windowWidth: WINDOW_W,
      windowHeight: WINDOW_H,
      rows,
      cols,
      maxRowClue: Math.max(...row.map((c) => c.length)),
      maxColClue: Math.max(...col.map((c) => c.length)),
      safeArea: SAFE_AREA,
    });
    return {
      cellSize: l.cellSize,
      // The board card sits inside PuzzlePlayScreen's spacing.sm board gutter
      // plus the card's own padding="sm" — 16px a side, which is exactly the
      // layout.screenPadding computeGridLayout budgets for.
      width: l.rowGutter + l.cellSize * cols,
      widthBudget: WINDOW_W - layout.screenPadding * 2,
      height: l.colGutter + l.cellSize * rows,
      heightBudget: WINDOW_H - CHROME.total - SAFE_AREA,
    };
  };

  it('has the whole 300-puzzle catalogue loaded (so the sweep below is not empty)', () => {
    expect(puzzles).toHaveLength(300);
  });

  it('fits every puzzle on BOTH axes', () => {
    const tooWide: string[] = [];
    const tooTall: string[] = [];
    for (const p of puzzles) {
      const f = fitFor(p.grid as number[][]);
      if (f.width > f.widthBudget) tooWide.push(`${p.id} (${f.width} > ${f.widthBudget})`);
      if (f.height > f.heightBudget) tooTall.push(`${p.id} (${f.height} > ${f.heightBudget})`);
    }
    expect({ tooWide, tooTall }).toEqual({ tooWide: [], tooTall: [] });
  });

  it('would catch a puzzle the gridCellMin floor papers over', () => {
    // The hypothetical that motivates the guard: a 25x25 whose densest row
    // carries 9 clue numbers. The natural cell is 8, the floor lifts it to 9,
    // and the width quietly overflows — the exact failure the sweep above
    // reports, proved here against a shape the catalogue does not contain yet.
    const l = computeGridLayout({
      windowWidth: WINDOW_W, windowHeight: WINDOW_H, rows: 25, cols: 25,
      maxRowClue: 9, maxColClue: 4, safeArea: SAFE_AREA,
    });
    expect(l.cellSize).toBe(layout.gridCellMin); // clamped, not chosen
    expect(l.rowGutter + l.cellSize * 25).toBeGreaterThan(WINDOW_W - layout.screenPadding * 2);
  });
});
