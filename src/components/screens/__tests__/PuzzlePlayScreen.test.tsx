import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { PuzzlePlayScreen } from '@/components/screens';
import { buildPuzzle } from '@/content/buildPuzzle';
import { useUiStore, useProgressStore } from '@/state';
import type { FieldEntry, PuzzleMetadata } from '@/engine';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

const entry: FieldEntry = { title: 'X', body: 'Y', voiceStyle: 'notebook' };
const metadata: PuzzleMetadata = { regionId: 'pnw', order: 7, isCapstone: false };
const PUZZLE = buildPuzzle({ id: 'p-test', name: 'Test', subtitle: 'sub', grid: [[1, 0], [0, 1]], entry, metadata });

const REGION = { name: 'The Pacific Northwest', tint: '#5D6B4E', index: 7, total: 60 };

const renderScreen = (over: Partial<React.ComponentProps<typeof PuzzlePlayScreen>> = {}) =>
  render(
    <PuzzlePlayScreen
      puzzle={PUZZLE}
      mode="cozy"
      onExit={() => {}}
      regionName={REGION.name}
      regionTint={REGION.tint}
      indexInRegion={REGION.index}
      regionTotal={REGION.total}
      {...over}
    />,
  );

beforeEach(() => {
  useUiStore.setState({ target: null, cellState: [], history: [], tool: 'fill', errors: 0, status: 'idle', startedAt: null, elapsedMs: null });
  useProgressStore.getState().hydrate({ solved: {}, onboardingCompleted: false, firstLaunchAt: 0 });
});

describe('PuzzlePlayScreen', () => {
  it('renders the grid, toolbar, tier badge, and timer', () => {
    renderScreen();
    expect(screen.getByTestId('cell-0-0')).toBeTruthy();
    expect(screen.getByTestId('tool-fill')).toBeTruthy();
    expect(screen.getByText(PUZZLE.difficulty.tier)).toBeTruthy();
    expect(screen.getByText(/00:00/)).toBeTruthy();
  });

  it('switches the active tool via the toolbar', () => {
    renderScreen();
    fireEvent.press(screen.getByTestId('tool-mark'));
    expect(useUiStore.getState().tool).toBe('mark');
  });

  it('reveals a correct cell when Hint is tapped', () => {
    renderScreen();
    fireEvent.press(screen.getByTestId('tool-hint'));
    // first target-filled unfilled cell is (0,0)
    expect(useUiStore.getState().cellState[0][0]).toBe(1);
    expect(useUiStore.getState().errors).toBe(0); // hint is never a mistake
  });

  it('marks the puzzle solved in progressStore on win', () => {
    const onSolved = jest.fn();
    renderScreen({ onSolved });
    fireEvent.press(screen.getByTestId('cell-0-0'));
    fireEvent.press(screen.getByTestId('cell-1-1'));
    expect(useProgressStore.getState().isSolved('p-test')).toBe(true);
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it('calls onExit from the back control', () => {
    const onExit = jest.fn();
    renderScreen({ onExit });
    fireEvent.press(screen.getByTestId('play-back'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});

describe('PuzzlePlayScreen layout', () => {
  it('shows the region divider tab above the board', () => {
    renderScreen();
    expect(screen.getByTestId('play-tab')).toBeTruthy();
  });

  it('puts the title on the folder, outside the board card', () => {
    renderScreen();
    const header = screen.getByTestId('play-header');
    const card = screen.getByTestId('play-card');
    // The brief's own check was `queryByTestId('play-card-header')` being
    // null, which is vacuous — no such testID has ever existed, so it passes
    // against the old screen too. What actually has to be true is that the
    // header is not INSIDE the board card: the card is now cut to the board
    // and nothing else. Walk the header's ancestors and assert the card is
    // not among them.
    const ancestors: unknown[] = [];
    for (let n = header.parent; n; n = n.parent) ancestors.push(n);
    expect(ancestors).not.toContain(card);
    expect(card).toBeTruthy(); // the card exists, so the check above is live
  });

  it('shows lives and elapsed time on one status line', () => {
    renderScreen();
    const line = screen.getByTestId('play-status');
    expect(line).toBeTruthy();
    expect(screen.getByTestId('play-lives')).toBeTruthy();
    expect(screen.getByTestId('play-timer')).toBeTruthy();
  });

  it('stamps the board UNVERIFIED while unsolved', () => {
    renderScreen();
    expect(screen.getByText('UNVERIFIED')).toBeTruthy();
  });

  // `CHROME_PADDING.gaps = 44` in gridSizing.ts is a hand-summed mirror of the
  // seven margins between these five rows (4 screen top + 4 + 4 + 4 between
  // tab/header/status/board + 16 the board sheet's own padding + 8
  // board-to-tray + 4 screen bottom). Nothing derives it from the screen, so a
  // sixth row would add a margin the board budget never reserved — and because
  // the tray paints after the board, the board's bottom cells would slide
  // under it rather than clip anywhere visible. This is the cheap tripwire:
  // add a row and this fails, which is the prompt to re-sum `gaps`.
  it('has exactly five chrome rows, so a sixth cannot slip past CHROME_PADDING.gaps', () => {
    renderScreen();
    expect(screen.getByTestId('play-rows').children).toHaveLength(5);
  });

  it('keeps the fail overlay out of the chrome row count', () => {
    // The overlay is absolutely positioned and a sibling of `play-rows`, not a
    // sixth row, so it costs the board budget nothing — and the count above
    // stays honest when the puzzle is lost.
    renderScreen();
    act(() => useUiStore.setState({ status: 'lost' }));
    expect(screen.getByTestId('play-failed')).toBeTruthy();
    expect(screen.getByTestId('play-rows').children).toHaveLength(5);
  });
});
