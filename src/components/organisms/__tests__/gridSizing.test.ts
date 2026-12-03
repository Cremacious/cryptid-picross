import {
  computeGridLayout,
  CHROME,
  CHROME_TEXT,
  CHROME_PADDING,
} from '@/components/organisms/gridSizing';
import { CAP_HEIGHT } from '@/components/atoms/ToolKey';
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
    expect(l.cellSize).toBeGreaterThanOrEqual(9); // never untappably tiny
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
    expect(l.cellSize).toBeGreaterThanOrEqual(9);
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
