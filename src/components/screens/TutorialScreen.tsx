import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';
import type { Grid, Puzzle, PlayGrid } from '@/engine';
import { useUiStore } from '@/state';
import { Button, ToolKey } from '@/components/atoms';
import { CAP_HEIGHT } from '@/components/atoms/ToolKey';
import { PuzzleGrid } from '@/components/organisms';

export interface TutorialScreenProps {
  /** Finished the last step. */
  onFinish: () => void;
  /** "Skip tutorial". */
  onSkip: () => void;
  testID?: string;
}

/** A tiny critter: two 5s to start on, a 1 1 to practise marks. */
export const TUTORIAL_GRID: Grid = [
  [1, 0, 1, 0, 1],
  [1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1],
  [0, 1, 1, 1, 0],
  [0, 1, 0, 1, 0],
];

const TUTORIAL_PUZZLE = {
  id: 'tutorial',
  name: 'A curious critter',
  subtitle: '',
  grid: TUTORIAL_GRID,
} as unknown as Puzzle;

interface Step {
  label: string;
  title: string;
  body: string;
  focusRow?: number;
  done: (g: PlayGrid, won: boolean) => boolean;
}

const rowFilled = (g: PlayGrid, r: number) => g[r]?.every((v) => v === 1) ?? false;

export const TUTORIAL_STEPS: Step[] = [
  {
    label: 'STEP 1 OF 4',
    title: 'A 5 fills the whole row',
    body: 'This row is five squares wide and its clue is 5, so every square is filled. Press and drag across the row.',
    focusRow: 1,
    done: (g) => rowFilled(g, 1),
  },
  {
    label: 'STEP 2 OF 4',
    title: 'Same again',
    body: 'The next row is also a 5. Slide your finger to fill all five in one go. The bubble counts squares as you drag.',
    focusRow: 2,
    done: (g) => rowFilled(g, 2),
  },
  {
    label: 'STEP 3 OF 4',
    title: 'Mark squares you know are empty',
    body: 'In the bottom row only squares 2 and 4 are filled. Switch to Mark and cross out squares 1, 3 and 5. Marks never cost a life.',
    focusRow: 4,
    done: (g) => [0, 2, 4].every((c) => (g[4]?.[c] ?? 0) >= 2),
  },
  {
    label: 'STEP 4 OF 4',
    title: 'Finish the case',
    body: 'Use the clues to fill the rest. A wrong fill costs a life, so mark when you are unsure. Undo is in the game’s tool bar.',
    done: (_g, won) => won,
  },
  {
    label: 'CASE CLOSED',
    title: 'A curious critter!',
    body: 'That is the whole game. Clues fade as you finish each line, and bigger cases hide bigger creatures.',
    done: () => true,
  },
];

/**
 * The interactive tutorial (Overhaul 2): the real board and the real drag
 * gesture on a 5x5 case, with a coach card that moves the player through one
 * idea per step. Replayable from Settings and from the puzzle menu.
 */
export function TutorialScreen({ onFinish, onSkip, testID = 'tutorial' }: TutorialScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const bottomGap = insets.bottom + (windowHeight >= 800 ? spacing.md : spacing.sm);
  const [step, setStep] = useState(0);
  const [board, setBoard] = useState({ width: 0, height: 0 });

  const tool = useUiStore((s) => s.tool);
  const setTool = useUiStore((s) => s.setTool);
  const cellState = useUiStore((s) => s.cellState);
  const status = useUiStore((s) => s.status);
  const reset = useUiStore((s) => s.reset);

  // The tutorial borrows the board's store. Put back whatever puzzle was in
  // progress (it may have been opened from the puzzle menu) when it closes.
  // Captured during the first render, before the board's own effect re-inits
  // the store with the tutorial grid.
  const [snapshot] = useState(() => {
    const s = useUiStore.getState();
    return {
      target: s.target,
      cellState: s.cellState,
      history: s.history,
      tool: s.tool,
      errors: s.errors,
      status: s.status,
      startedAt: s.startedAt,
      elapsedMs: s.elapsedMs,
    };
  });
  useEffect(() => () => useUiStore.setState({ ...snapshot, activeStroke: null }), [snapshot]);

  // No game over in the tutorial: three slips just reset the board.
  useEffect(() => {
    if (status === 'lost') reset();
  }, [status, reset]);

  const current = TUTORIAL_STEPS[step];
  const won = status === 'won';
  const ok = useMemo(() => current.done(cellState, won), [current, cellState, won]);
  const last = step === TUTORIAL_STEPS.length - 1;

  // The last step is mostly filling: start it on Fill after the Mark step.
  useEffect(() => {
    if (step === 3) setTool('fill');
  }, [step, setTool]);

  const advance = () => {
    if (!ok) return;
    if (last) onFinish();
    else setStep((s) => s + 1);
  };

  const onBoardLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBoard({ width, height });
  }, []);

  const progress = Math.min(step, 4) / 4;

  return (
    <View
      testID={testID}
      style={{ flex: 1, backgroundColor: colors.surface.ground, paddingTop: insets.top, paddingBottom: bottomGap, paddingHorizontal: spacing.md + spacing.xs, gap: spacing.md }}
    >
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Tutorial step ${Math.min(step + 1, 4)} of 4`}
          style={{ flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.surface.track, overflow: 'hidden' }}
        >
          <View style={{ width: `${progress * 100}%`, height: 6, borderRadius: radius.full, backgroundColor: colors.accent.stampRed }} />
        </View>
        {!last ? (
          <Pressable testID={`${testID}-skip`} accessibilityRole="button" onPress={onSkip} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ ...typography.role.label, color: colors.ink.soft }}>Skip tutorial</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Coach card. */}
      <View
        testID={`${testID}-coach`}
        accessibilityLiveRegion="polite"
        style={{ backgroundColor: colors.surface.card, borderRadius: radius.lg + 2, borderWidth: 1, borderColor: colors.surface.hairline, padding: spacing.md + spacing.xs, gap: spacing.sm }}
      >
        <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed }}>{current.label}</Text>
        <Text accessibilityRole="header" style={{ fontFamily: typography.fontFamily.display, fontSize: 22, lineHeight: 28, color: colors.ink.primary }}>
          {current.title}
        </Text>
        <Text style={{ ...typography.role.body, fontSize: 15, lineHeight: 22, color: colors.ink.soft }}>{current.body}</Text>
      </View>

      <View testID={`${testID}-board`} onLayout={onBoardLayout} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <PuzzleGrid
          puzzle={TUTORIAL_PUZZLE}
          mode="cozy"
          onWin={() => {}}
          width={board.width}
          height={board.height}
          focusRow={current.focusRow}
        />
      </View>

      <View style={{ gap: spacing.sm + spacing.xs }}>
        {!last ? (
          <View
            accessibilityRole="radiogroup"
            style={{ flexDirection: 'row', height: CAP_HEIGHT, padding: spacing.xs, gap: spacing.xs, borderRadius: radius.md + spacing.xs, backgroundColor: colors.surface.sunken }}
          >
            <ToolKey segment icon="fill" label="Fill" active={tool === 'fill'} accessibilityLabel="Fill tool" onPress={() => setTool('fill')} testID={`${testID}-fill`} />
            <ToolKey
              segment
              icon="mark"
              label="Mark"
              accent={colors.accent.stampRed}
              active={tool === 'mark'}
              accessibilityLabel="Mark tool"
              onPress={() => setTool('mark')}
              testID={`${testID}-mark`}
            />
          </View>
        ) : null}
        <Button
          label={last ? 'Start investigating' : 'Next'}
          size="lg"
          fullWidth
          disabled={!ok}
          onPress={advance}
          testID={`${testID}-next`}
        />
      </View>
    </View>
  );
}

export default TutorialScreen;
