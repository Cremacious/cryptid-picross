import { computeGridLayout, CHROME } from '@/components/organisms/gridSizing';
import { layout } from '@/theme';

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
