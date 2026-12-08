import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { TutorialScreen } from '@/components/screens';
import { TUTORIAL_GRID } from '@/components/screens/TutorialScreen';
import { useUiStore } from '@/state';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

const tapCell = (r: number, c: number) => fireEvent(screen.getByTestId(`cell-${r}-${c}`), 'accessibilityTap');
const next = () => fireEvent.press(screen.getByTestId('tutorial-next'));

beforeEach(() => {
  useUiStore.setState({ target: null, cellState: [], history: [], tool: 'fill', errors: 0, status: 'idle', startedAt: null, elapsedMs: null, activeStroke: null });
});

describe('TutorialScreen', () => {
  it('holds Next until the step is done', () => {
    render(<TutorialScreen onFinish={() => {}} onSkip={() => {}} />);
    expect(screen.getByText('STEP 1 OF 4')).toBeTruthy();
    next();
    expect(screen.getByText('STEP 1 OF 4')).toBeTruthy();
    for (let c = 0; c < 5; c += 1) tapCell(1, c);
    next();
    expect(screen.getByText('STEP 2 OF 4')).toBeTruthy();
  });

  it('runs all the way through to the finish', () => {
    const onFinish = jest.fn();
    render(<TutorialScreen onFinish={onFinish} onSkip={() => {}} />);
    for (let c = 0; c < 5; c += 1) tapCell(1, c);
    next();
    for (let c = 0; c < 5; c += 1) tapCell(2, c);
    next();
    fireEvent.press(screen.getByTestId('tutorial-mark'));
    [0, 2, 4].forEach((c) => tapCell(4, c));
    next();
    expect(screen.getByText('STEP 4 OF 4')).toBeTruthy();
    expect(useUiStore.getState().tool).toBe('fill');
    TUTORIAL_GRID.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v === 1 && useUiStore.getState().cellState[r][c] !== 1) tapCell(r, c);
      }),
    );
    next();
    expect(screen.getByText('CASE CLOSED')).toBeTruthy();
    next();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('never ends in a game over: three slips reset the board', () => {
    render(<TutorialScreen onFinish={() => {}} onSkip={() => {}} />);
    act(() => useUiStore.setState({ status: 'lost' }));
    expect(useUiStore.getState().status).toBe('playing');
  });

  it('puts back the puzzle that was in progress when it closes', () => {
    const inProgress = [[1, 0], [0, 0]] as (0 | 1 | 2 | 3)[][];
    useUiStore.setState({ target: [[1, 0], [0, 1]], cellState: inProgress, status: 'playing', errors: 1 });
    const { unmount } = render(<TutorialScreen onFinish={() => {}} onSkip={() => {}} />);
    expect(useUiStore.getState().cellState).toHaveLength(5);
    unmount();
    expect(useUiStore.getState().cellState).toEqual(inProgress);
    expect(useUiStore.getState().errors).toBe(1);
  });

  it('can be skipped', () => {
    const onSkip = jest.fn();
    render(<TutorialScreen onFinish={() => {}} onSkip={onSkip} />);
    fireEvent.press(screen.getByTestId('tutorial-skip'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});
