import { render, screen, fireEvent } from '@testing-library/react-native';
import { PuzzleGrid } from '@/components/organisms';
import { useUiStore } from '@/state';
import type { Puzzle } from '@/engine';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

// Minimal puzzle: only `grid` is used by the organism (clues are derived).
const makePuzzle = (grid: number[][]): Puzzle =>
  ({ id: 'test', name: 'Test', subtitle: '', grid } as unknown as Puzzle);

const TARGET = makePuzzle([
  [1, 0],
  [0, 1],
]);

// Cells answer accessibility activation; sighted touches go through the
// board-wide drag gesture, which jest cannot drive.
const tapCell = (id: string) => fireEvent(screen.getByTestId(id), 'accessibilityTap');

const flat = (s: unknown) =>
  Array.isArray(s) ? Object.assign({}, ...(s as unknown[]).flat().filter(Boolean)) : (s as Record<string, unknown>);

beforeEach(() => {
  useUiStore.setState({
    target: null, cellState: [], history: [], tool: 'fill',
    errors: 0, status: 'idle', startedAt: null, elapsedMs: null,
  });
});

describe('PuzzleGrid', () => {
  it('sizes the board to the box it is given', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} width={300} height={300} testID="grid" />);
    const s = flat(screen.getByTestId('grid').props.style);
    expect(s.width).toBeLessThanOrEqual(300);
    expect(s.height).toBeLessThanOrEqual(300);
    // A 2x2 board in a 300pt box hits the cell cap, not the floor.
    expect(flat(screen.getByTestId('cell-0-0').props.style).width).toBe(48);
  });

  it('tells the host when a dense board needs the zoom control', () => {
    const big = makePuzzle(Array.from({ length: 25 }, (_, r) => Array.from({ length: 25 }, (_, c) => ((r + c) % 3 === 0 ? 1 : 0))));
    const onZoom = jest.fn();
    render(<PuzzleGrid puzzle={big} mode="cozy" onWin={() => {}} width={359} height={480} onZoomAvailableChange={onZoom} />);
    expect(onZoom).toHaveBeenLastCalledWith(true);
  });

  it('shows the mini-map only when zoomed', () => {
    const big = makePuzzle(Array.from({ length: 25 }, (_, r) => Array.from({ length: 25 }, (_, c) => ((r + c) % 3 === 0 ? 1 : 0))));
    const { rerender } = render(<PuzzleGrid puzzle={big} mode="cozy" onWin={() => {}} width={359} height={480} />);
    expect(screen.queryByTestId('board-minimap', { includeHiddenElements: true })).toBeNull();
    rerender(<PuzzleGrid puzzle={big} mode="cozy" onWin={() => {}} width={359} height={480} zoomed />);
    expect(screen.getByTestId('board-minimap', { includeHiddenElements: true })).toBeTruthy();
    expect(flat(screen.getByTestId('cell-0-0').props.style).width).toBe(30);
  });

  it('renders a cell for every grid position', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    expect(screen.getByTestId('cell-0-0')).toBeTruthy();
    expect(screen.getByTestId('cell-0-1')).toBeTruthy();
    expect(screen.getByTestId('cell-1-0')).toBeTruthy();
    expect(screen.getByTestId('cell-1-1')).toBeTruthy();
  });

  it('renders clue numbers derived from the grid', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    // rows [1],[1] and cols [1],[1] -> at least four "1" clue labels
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(4);
  });

  it('a tap updates the uiStore cell state', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    tapCell('cell-0-0');
    expect(useUiStore.getState().cellState[0][0]).toBe(1);
  });

  it('fires onWin once when the puzzle is solved', () => {
    const onWin = jest.fn();
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={onWin} />);
    tapCell('cell-0-0'); // target 1
    tapCell('cell-1-1'); // target 1 -> solved
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onWin).toHaveBeenCalledWith(expect.any(Number), 0);
  });

  it('does NOT fire onWin on mount when the store was left won by a prior puzzle', () => {
    useUiStore.setState({ status: 'won', elapsedMs: 1234, errors: 3 });
    const onWin = jest.fn();
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={onWin} />);
    expect(onWin).not.toHaveBeenCalled();
  });

  it('auto-marks a wrong fill as a locked cell (state 3) and counts a mistake', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    tapCell('cell-0-1'); // target 0 -> wrong fill
    expect(useUiStore.getState().errors).toBe(1);
    expect(useUiStore.getState().cellState[0][1]).toBe(3); // auto-X'd, not a red fill
    // It renders as an empty cell with a red ×, not a red-filled background.
    expect(flat(screen.getByTestId('cell-0-1').props.style).backgroundColor).not.toBe('#9B3B2E');
  });

  it('a wrong cell is locked — further taps do nothing and add no mistakes', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    tapCell('cell-0-1'); // wrong -> state 3, errors 1
    tapCell('cell-0-1'); // locked -> ignored
    expect(useUiStore.getState().errors).toBe(1);
    expect(useUiStore.getState().cellState[0][1]).toBe(3);
  });

  // Modern Case File: a completed line's clue fades back to paper.shadow
  // instead of being struck through.
  const DONE = '#C3B391'; // colors.clue.done
  it('fades a clue once its line is completed correctly', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} />);
    // Row 0 target is [1,0] -> clue [1]. Before playing, it is not faded.
    expect(flat(screen.getByTestId('rowclue-0-0').props.style).color).not.toBe(DONE);
    // Fill (0,0): row 0 now matches the target exactly -> its clue fades.
    tapCell('cell-0-0');
    expect(flat(screen.getByTestId('rowclue-0-0').props.style).color).toBe(DONE);
    // Column 0 target is [1,0] -> also complete after that same fill.
    expect(flat(screen.getByTestId('colclue-0-0').props.style).color).toBe(DONE);
    // Row 1 (target [0,1]) is still unfinished.
    expect(flat(screen.getByTestId('rowclue-1-0').props.style).color).not.toBe(DONE);
  });

  it('does NOT fade a clue when the right count is filled in the wrong place', () => {
    render(<PuzzleGrid puzzle={TARGET} mode="classic" onWin={() => {}} />);
    // Row 0 target [1,0], clue [1]. Fill the wrong cell (0,1): count matches but pattern doesn't.
    tapCell('cell-0-1');
    expect(flat(screen.getByTestId('rowclue-0-0').props.style).color).not.toBe(DONE);
  });

  it('reports progress toward the solution when onProgressChange is given', () => {
    const onProgressChange = jest.fn();
    render(<PuzzleGrid puzzle={TARGET} mode="cozy" onWin={() => {}} onProgressChange={onProgressChange} />);
    onProgressChange.mockClear();
    tapCell('cell-0-0'); // 1 of 2 target cells correct
    expect(onProgressChange).toHaveBeenLastCalledWith(0.5);
  });
});
