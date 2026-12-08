import { useUiStore } from '@/state/uiStore';
import type { Grid } from '@/engine';

const TARGET: Grid = [
  [1, 0],
  [0, 1],
];

beforeEach(() => {
  useUiStore.getState().init(TARGET);
});

describe('uiStore', () => {
  it('init creates a zero cellState of the target size and starts playing', () => {
    const s = useUiStore.getState();
    expect(s.cellState).toEqual([[0, 0], [0, 0]]);
    expect(s.tool).toBe('fill');
    expect(s.errors).toBe(0);
    expect(s.status).toBe('playing');
    expect(s.history).toHaveLength(0);
  });

  it('fill tap toggles a cell 0 -> 1 -> 0', () => {
    useUiStore.getState().tap(0, 0);
    expect(useUiStore.getState().cellState[0][0]).toBe(1);
    useUiStore.getState().tap(0, 0);
    expect(useUiStore.getState().cellState[0][0]).toBe(0);
  });

  it('mark tap toggles a cell 0 -> 2 -> 0', () => {
    useUiStore.getState().setTool('mark');
    useUiStore.getState().tap(0, 1);
    expect(useUiStore.getState().cellState[0][1]).toBe(2);
    useUiStore.getState().tap(0, 1);
    expect(useUiStore.getState().cellState[0][1]).toBe(0);
  });

  it('honors a per-tap tool override (long-press)', () => {
    // tool is 'fill'; override to 'mark' for this one tap
    useUiStore.getState().tap(0, 1, 'mark');
    expect(useUiStore.getState().cellState[0][1]).toBe(2);
  });

  it('undo reverts the last tap and shrinks history', () => {
    useUiStore.getState().tap(0, 0);
    useUiStore.getState().tap(1, 1);
    expect(useUiStore.getState().history).toHaveLength(2);
    useUiStore.getState().undo();
    expect(useUiStore.getState().cellState[1][1]).toBe(0);
    expect(useUiStore.getState().history).toHaveLength(1);
  });

  it('counts a wrong fill as a mistake and un-counts it on undo', () => {
    useUiStore.getState().tap(0, 1); // (0,1) target is 0 -> wrong fill
    expect(useUiStore.getState().errors).toBe(1);
    useUiStore.getState().undo();
    expect(useUiStore.getState().errors).toBe(0);
  });

  it('does not count a correct fill as a mistake', () => {
    useUiStore.getState().tap(0, 0); // target 1 -> correct
    expect(useUiStore.getState().errors).toBe(0);
  });

  it('detects a win when the filled cells exactly match the target', () => {
    useUiStore.getState().tap(0, 0);
    useUiStore.getState().tap(1, 1);
    const s = useUiStore.getState();
    expect(s.status).toBe('won');
    expect(s.isWon()).toBe(true);
    expect(typeof s.elapsedMs).toBe('number');
    expect(s.elapsedMs as number).toBeGreaterThanOrEqual(0);
  });

  it('ignores taps after a win', () => {
    useUiStore.getState().tap(0, 0);
    useUiStore.getState().tap(1, 1); // win
    useUiStore.getState().tap(0, 1); // should be ignored
    expect(useUiStore.getState().cellState[0][1]).toBe(0);
    expect(useUiStore.getState().status).toBe('won');
  });

  it('reset clears cellState, errors, and history and keeps playing', () => {
    useUiStore.getState().tap(0, 1);
    useUiStore.getState().reset();
    const s = useUiStore.getState();
    expect(s.cellState).toEqual([[0, 0], [0, 0]]);
    expect(s.errors).toBe(0);
    expect(s.history).toHaveLength(0);
    expect(s.status).toBe('playing');
  });

  it('marks never count as fills for winning', () => {
    // Mark the two solution cells instead of filling them -> not a win.
    useUiStore.getState().tap(0, 0, 'mark');
    useUiStore.getState().tap(1, 1, 'mark');
    expect(useUiStore.getState().status).toBe('playing');
  });

  it('fails after 3 wrong fills, ignores further taps, and reset recovers', () => {
    useUiStore.getState().init([[1, 0, 0, 0]]); // three empty cells to wrong-fill
    useUiStore.getState().tap(0, 1); // wrong 1
    useUiStore.getState().tap(0, 2); // wrong 2
    expect(useUiStore.getState().status).toBe('playing');
    useUiStore.getState().tap(0, 3); // wrong 3 -> lost
    expect(useUiStore.getState().status).toBe('lost');
    expect(useUiStore.getState().errors).toBe(3);
    // Further taps are ignored once lost.
    useUiStore.getState().tap(0, 0);
    expect(useUiStore.getState().cellState[0][0]).toBe(0);
    // Reset clears the loss.
    useUiStore.getState().reset();
    expect(useUiStore.getState().status).toBe('playing');
    expect(useUiStore.getState().errors).toBe(0);
  });
});

describe('uiStore drag strokes', () => {
  const ROW: Grid = [
    [1, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
  ];
  beforeEach(() => useUiStore.getState().init(ROW));

  it('fills every cell a stroke crosses', () => {
    const s = useUiStore.getState();
    s.beginStroke(0, 0);
    s.extendStroke(0, 1);
    s.extendStroke(0, 2);
    s.endStroke();
    expect(useUiStore.getState().cellState[0].slice(0, 3)).toEqual([1, 1, 1]);
  });

  it('keeps the first cell\'s action for the whole stroke (no toggling back)', () => {
    const s = useUiStore.getState();
    s.tap(0, 1); // already filled
    s.beginStroke(0, 0); // empty -> stroke is a fill
    s.extendStroke(0, 1); // filled: a fill stroke leaves it alone
    s.extendStroke(0, 2);
    s.endStroke();
    expect(useUiStore.getState().cellState[0].slice(0, 3)).toEqual([1, 1, 1]);
  });

  it('a stroke starting on a filled cell clears filled cells only', () => {
    const s = useUiStore.getState();
    s.tap(0, 0);
    s.tap(0, 1);
    s.setTool('mark');
    s.tap(0, 2); // marked
    s.setTool('fill');
    s.beginStroke(0, 0);
    s.extendStroke(0, 1);
    s.extendStroke(0, 2);
    s.endStroke();
    expect(useUiStore.getState().cellState[0].slice(0, 3)).toEqual([0, 0, 2]);
  });

  it('marks only empty cells in Mark mode', () => {
    const s = useUiStore.getState();
    s.tap(1, 1, 'fill'); // wrong fill -> locked 3
    s.setTool('mark');
    s.beginStroke(1, 0);
    for (let c = 1; c < 5; c += 1) s.extendStroke(1, c);
    s.endStroke();
    expect(useUiStore.getState().cellState[1]).toEqual([2, 3, 2, 2, 2]);
  });

  it('stops a fill stroke at the first wrong cell, costing one life', () => {
    const s = useUiStore.getState();
    s.beginStroke(0, 2);
    s.extendStroke(0, 3); // wrong
    s.extendStroke(0, 4); // ignored: the stroke stopped
    s.endStroke();
    expect(useUiStore.getState().cellState[0].slice(2)).toEqual([1, 3, 0]);
    expect(useUiStore.getState().errors).toBe(1);
  });

  it('undoes a whole stroke at once', () => {
    const s = useUiStore.getState();
    s.tap(0, 4);
    s.beginStroke(0, 0);
    s.extendStroke(0, 1);
    s.extendStroke(0, 2);
    s.endStroke();
    useUiStore.getState().undo();
    expect(useUiStore.getState().cellState[0]).toEqual([0, 0, 0, 0, 1]);
    useUiStore.getState().undo();
    expect(useUiStore.getState().cellState[0]).toEqual([0, 0, 0, 0, 0]);
  });

  it('counts the cells a stroke painted, for the drag bubble', () => {
    const s = useUiStore.getState();
    s.beginStroke(0, 0);
    s.extendStroke(0, 1);
    expect(useUiStore.getState().activeStroke?.count).toBe(2);
    s.endStroke();
    expect(useUiStore.getState().activeStroke).toBeNull();
  });

  it('ignores extendStroke with no stroke in progress', () => {
    useUiStore.getState().extendStroke(0, 0);
    expect(useUiStore.getState().cellState[0][0]).toBe(0);
  });
});

