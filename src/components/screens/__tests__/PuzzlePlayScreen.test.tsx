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

const tapCell = (id: string) => fireEvent(screen.getByTestId(id), 'accessibilityTap');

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
  it('renders the grid, toolbar, region · tier subtitle, and timer', () => {
    renderScreen();
    expect(screen.getByTestId('cell-0-0')).toBeTruthy();
    expect(screen.getByTestId('tool-fill')).toBeTruthy();
    expect(screen.getByText(`Pacific Northwest · ${PUZZLE.difficulty.tier}`)).toBeTruthy();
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
    tapCell('cell-0-0');
    tapCell('cell-1-1');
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

describe('PuzzlePlayScreen layout (Overhaul 2)', () => {
  it('has no UNVERIFIED stamp, region tab or tier badge on the board', () => {
    renderScreen();
    expect(screen.queryByText('UNVERIFIED')).toBeNull();
    expect(screen.queryByTestId('play-tab')).toBeNull();
    expect(screen.queryByTestId('play-stamp')).toBeNull();
  });

  it('shows lives and elapsed time on one slim status line', () => {
    renderScreen();
    expect(screen.getByTestId('play-status')).toBeTruthy();
    expect(screen.getByTestId('play-lives')).toBeTruthy();
    expect(screen.getByTestId('play-timer')).toBeTruthy();
  });

  it('is three rows: header, board, tool bar', () => {
    renderScreen();
    expect(screen.getByTestId('play-rows').children).toHaveLength(3);
  });

  it('keeps the fail overlay out of the row count', () => {
    renderScreen();
    act(() => useUiStore.setState({ status: 'lost' }));
    expect(screen.getByTestId('play-failed')).toBeTruthy();
    expect(screen.getByTestId('play-rows').children).toHaveLength(3);
  });

  it('opens the puzzle menu, and restarts from it', () => {
    renderScreen();
    tapCell('cell-0-0');
    expect(useUiStore.getState().cellState[0][0]).toBe(1);
    fireEvent.press(screen.getByTestId('play-menu'));
    fireEvent.press(screen.getByTestId('menu-restart'));
    expect(useUiStore.getState().cellState[0][0]).toBe(0);
    expect(screen.queryByTestId('play-menu-sheet')).toBeNull();
  });

  it('offers How to play in the menu when the host supports it', () => {
    const onHowToPlay = jest.fn();
    renderScreen({ onHowToPlay });
    fireEvent.press(screen.getByTestId('play-menu'));
    fireEvent.press(screen.getByTestId('menu-how-to-play'));
    expect(onHowToPlay).toHaveBeenCalledTimes(1);
  });

  it('hides the zoom key on a small board', () => {
    renderScreen();
    expect(screen.queryByTestId('tool-zoom')).toBeNull();
  });
});
