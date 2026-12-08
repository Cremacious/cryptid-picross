import { create } from 'zustand';
import { Grid, PlayCell, PlayGrid, isSolved } from '@/engine';

export type Tool = 'fill' | 'mark';

/**
 * What one drag stroke does. It is decided by the first cell the finger lands
 * on (and the active tool) and then held for the whole stroke, so sliding over
 * a mix of cells never toggles them back and forth:
 *  - fill:   empty -> filled (marked cells are skipped)
 *  - clear:  filled -> empty
 *  - mark:   empty -> marked
 *  - unmark: marked -> empty
 */
export type StrokeAction = 'fill' | 'clear' | 'mark' | 'unmark';
export type PuzzleStatus = 'idle' | 'playing' | 'won' | 'lost';

/** Wrong fills allowed before the puzzle fails (nonogram-style 3-strikes). */
export const MISTAKE_LIMIT = 3;

interface TapAction {
  r: number;
  c: number;
  prev: PlayCell;
  next: PlayCell;
  countedError: boolean;
  /** Every change made by one drag (or one tap) shares a stroke id, so undo
   *  rolls the whole stroke back at once. */
  stroke: number;
}

interface UiState {
  target: Grid | null;
  cellState: PlayGrid;
  history: TapAction[];
  tool: Tool;
  errors: number;
  status: PuzzleStatus;
  startedAt: number | null;
  elapsedMs: number | null;
  /** The live stroke, if a finger is down on the board. */
  activeStroke: { id: number; action: StrokeAction; stopped: boolean; count: number } | null;
}

interface UiStore extends UiState {
  init: (target: Grid) => void;
  setTool: (tool: Tool) => void;
  tap: (r: number, c: number, toolOverride?: Tool) => void;
  /** Start a drag stroke on (r, c): picks the stroke's action and paints that cell. */
  beginStroke: (r: number, c: number) => void;
  /** Paint (r, c) with the live stroke's action. No-op without a live stroke. */
  extendStroke: (r: number, c: number) => void;
  endStroke: () => void;
  undo: () => void;
  reset: () => void;
  isWon: () => boolean;
}

const emptyGrid = (rows: number, cols: number): PlayGrid =>
  Array.from({ length: rows }, () => new Array<PlayCell>(cols).fill(0));

const dims = (target: Grid): { rows: number; cols: number } => {
  const rows = target.length;
  return { rows, cols: rows > 0 ? target[0].length : 0 };
};

const setCell = (grid: PlayGrid, r: number, c: number, value: PlayCell): PlayGrid =>
  grid.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row));

const INITIAL: UiState = {
  target: null,
  cellState: [],
  history: [],
  tool: 'fill',
  errors: 0,
  status: 'idle',
  startedAt: null,
  elapsedMs: null,
  activeStroke: null,
};

let strokeSeq = 0;

/** The action a stroke takes, from the tool and the first cell's state. */
export function strokeActionFor(tool: Tool, cell: PlayCell): StrokeAction | null {
  if (cell === 3) return null; // locked mistake
  if (tool === 'fill') return cell === 1 ? 'clear' : 'fill';
  return cell === 2 ? 'unmark' : cell === 0 ? 'mark' : null;
}

export const useUiStore = create<UiStore>((set, get) => ({
  ...INITIAL,

  init: (target) => {
    const { rows, cols } = dims(target);
    set({
      target,
      cellState: emptyGrid(rows, cols),
      history: [],
      tool: 'fill',
      errors: 0,
      status: 'playing',
      startedAt: Date.now(),
      elapsedMs: null,
      activeStroke: null,
    });
  },

  setTool: (tool) => set({ tool }),

  tap: (r, c, toolOverride) => {
    const { target, cellState, status, tool, errors, history, startedAt, elapsedMs } = get();
    if (target === null || status === 'won' || status === 'lost') return;

    const prev = cellState[r][c];
    // A wrong cell (3) is locked — it's a confirmed-empty from a mistake and can't change.
    if (prev === 3) return;

    const useTool = toolOverride ?? tool;
    // Fill on an empty/marked cell: correct -> fill (1); wrong -> auto-mark X + lock (3),
    // like nonogram.com, so the board stays consistent and can always be completed.
    let nextVal: PlayCell;
    let isWrongFill = false;
    if (useTool === 'fill') {
      if (prev === 1) nextVal = 0;
      else if (target[r][c] === 1) nextVal = 1;
      else {
        nextVal = 3;
        isWrongFill = true;
      }
    } else {
      nextVal = prev === 2 ? 0 : 2;
    }
    const nextGrid = setCell(cellState, r, c, nextVal);

    const solved = isSolved(nextGrid, target);
    const newErrors = errors + (isWrongFill ? 1 : 0);
    const lost = !solved && newErrors >= MISTAKE_LIMIT;

    set({
      cellState: nextGrid,
      history: [...history, { r, c, prev, next: nextVal, countedError: isWrongFill, stroke: ++strokeSeq }],
      errors: newErrors,
      status: solved ? 'won' : lost ? 'lost' : 'playing',
      elapsedMs: solved && startedAt !== null ? Date.now() - startedAt : elapsedMs,
    });
  },

  beginStroke: (r, c) => {
    const { target, cellState, status, tool } = get();
    if (target === null || status === 'won' || status === 'lost') return;
    const action = strokeActionFor(tool, cellState[r]?.[c] ?? 0);
    if (action === null) {
      set({ activeStroke: null });
      return;
    }
    set({ activeStroke: { id: ++strokeSeq, action, stopped: false, count: 0 } });
    get().extendStroke(r, c);
  },

  extendStroke: (r, c) => {
    const { target, cellState, status, errors, history, startedAt, elapsedMs, activeStroke } = get();
    if (activeStroke === null || activeStroke.stopped) return;
    if (target === null || status === 'won' || status === 'lost') return;
    const prev = cellState[r]?.[c];
    if (prev === undefined) return;

    let nextVal: PlayCell | null = null;
    let isWrongFill = false;
    switch (activeStroke.action) {
      case 'fill':
        if (prev === 0) {
          if (target[r][c] === 1) nextVal = 1;
          else {
            nextVal = 3;
            isWrongFill = true;
          }
        }
        break;
      case 'clear':
        if (prev === 1) nextVal = 0;
        break;
      case 'mark':
        if (prev === 0) nextVal = 2;
        break;
      case 'unmark':
        if (prev === 2) nextVal = 0;
        break;
    }
    if (nextVal === null) return;

    const nextGrid = setCell(cellState, r, c, nextVal);
    const solved = isSolved(nextGrid, target);
    const newErrors = errors + (isWrongFill ? 1 : 0);
    const lost = !solved && newErrors >= MISTAKE_LIMIT;
    set({
      cellState: nextGrid,
      history: [...history, { r, c, prev, next: nextVal, countedError: isWrongFill, stroke: activeStroke.id }],
      errors: newErrors,
      status: solved ? 'won' : lost ? 'lost' : 'playing',
      elapsedMs: solved && startedAt !== null ? Date.now() - startedAt : elapsedMs,
      // A wrong fill ends the stroke: dragging on would rack up mistakes the
      // player never meant to make.
      activeStroke: { ...activeStroke, stopped: isWrongFill || solved || lost, count: activeStroke.count + 1 },
    });
  },

  endStroke: () => set({ activeStroke: null }),

  undo: () => {
    const { history, cellState, target, errors, elapsedMs } = get();
    if (history.length === 0) return;
    const strokeId = history[history.length - 1].stroke;
    let grid = cellState;
    let errs = errors;
    let i = history.length - 1;
    for (; i >= 0 && history[i].stroke === strokeId; i -= 1) {
      const h = history[i];
      grid = setCell(grid, h.r, h.c, h.prev);
      if (h.countedError) errs -= 1;
    }
    const solved = target !== null && isSolved(grid, target);
    set({
      cellState: grid,
      history: history.slice(0, i + 1),
      errors: errs,
      status: solved ? 'won' : 'playing',
      elapsedMs: solved ? elapsedMs : null,
      activeStroke: null,
    });
  },

  reset: () => {
    const { target } = get();
    if (target === null) return;
    const { rows, cols } = dims(target);
    set({
      cellState: emptyGrid(rows, cols),
      history: [],
      errors: 0,
      status: 'playing',
      startedAt: Date.now(),
      elapsedMs: null,
      activeStroke: null,
    });
  },

  isWon: () => get().status === 'won',
}));
