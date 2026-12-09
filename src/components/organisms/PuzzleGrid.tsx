import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { colors, typography } from '@/theme';
import { Puzzle, deriveClues, PlayCell, isLineComplete } from '@/engine';
import { useUiStore, PuzzleStatus } from '@/state';
import { PuzzleCell } from '@/components/molecules';
import { computeGridLayout } from './gridSizing';

export interface PuzzleGridProps {
  puzzle: Puzzle;
  mode: 'cozy' | 'classic';
  onWin: (time: number, mistakes: number) => void;
  onProgressChange?: (progress: number) => void;
  /**
   * Vertical safe-area the *screen* has already spent, normally
   * `insets.top + insets.bottom` from `useSafeAreaInsets()`.
   *
   * This cannot be read here: `useWindowDimensions()` below reports the FULL
   * screen height on iOS (notch and home indicator included), while the
   * screen that renders this grid lays out inside the safe area. The grid has
   * no way to know how much of that height its host gave away — only the host
   * does — and the number is large: 20pt on an SE, 81–93pt on every notched
   * iPhone, which dwarfs every named part of `CHROME`. Left unpassed the
   * board is sized for space it does not have, and because there is no scroll
   * fallback and the tray paints after the board, the bottom rows end up
   * underneath the tray where they cannot be tapped.
   *
   * Defaults to 0 so a non-safe-area host (tests, storybook) still compiles.
   */
  safeArea?: number;
}

export function PuzzleGrid({ puzzle, mode, onWin, onProgressChange, safeArea = 0 }: PuzzleGridProps) {
  const target = puzzle.grid;
  const rows = target.length;
  const cols = rows > 0 ? target[0].length : 0;

  const { row: rowClues, col: colClues } = useMemo(() => deriveClues(target), [target]);

  const cellState = useUiStore((s) => s.cellState);
  const status = useUiStore((s) => s.status);
  const errors = useUiStore((s) => s.errors);
  const elapsedMs = useUiStore((s) => s.elapsedMs);
  const tap = useUiStore((s) => s.tap);
  const init = useUiStore((s) => s.init);

  useEffect(() => {
    init(target);
  }, [init, target]);

  // Fire onWin once, on the genuine play -> won transition.
  const prevStatusRef = useRef<PuzzleStatus | null>(null);
  useEffect(() => {
    const prev = prevStatusRef.current;
    if (prev !== null && prev !== 'won' && status === 'won') {
      onWin(elapsedMs != null ? Math.round(elapsedMs / 1000) : 0, errors);
    }
    prevStatusRef.current = status;
  }, [status, elapsedMs, errors, onWin]);

  useEffect(() => {
    if (!onProgressChange) return;
    let targetFilled = 0;
    let correct = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (target[r][c] === 1) {
          targetFilled += 1;
          if (cellState[r]?.[c] === 1) correct += 1;
        }
      }
    }
    onProgressChange(targetFilled > 0 ? correct / targetFilled : 0);
  }, [cellState, onProgressChange, target, rows, cols]);

  const handlers = useMemo(
    () => Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => () => tap(r, c))),
    [rows, cols, tap],
  );

  const { width, height } = useWindowDimensions();
  const maxRowClue = useMemo(() => rowClues.reduce((m, c) => Math.max(m, c.length), 1), [rowClues]);
  const maxColClue = useMemo(() => colClues.reduce((m, c) => Math.max(m, c.length), 1), [colClues]);
  const { cellSize, rowGutter, colGutter, clueFont, clueLine } = computeGridLayout({
    windowWidth: width,
    windowHeight: height,
    rows,
    cols,
    maxRowClue,
    maxColClue,
    safeArea,
  });

  const clueTextStyle = {
    fontFamily: typography.fontFamily.ui,
    fontWeight: typography.weight.semibold,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
    fontSize: clueFont,
    lineHeight: clueLine,
    color: colors.ink.primary,
  } as const;
  // Solved lines fade back rather than strike through — the open clues stay loud.
  const clueDoneStyle = { color: colors.paper.shadow };

  const ready = cellState.length === rows && (rows === 0 || cellState[0]?.length === cols);
  const stateAt = (r: number, c: number): PlayCell => (ready ? cellState[r][c] : 0);

  const rowDone = useMemo(
    () =>
      Array.from(
        { length: rows },
        (_, r) => ready && target[r].some((v) => v === 1) && isLineComplete(cellState[r], target[r]),
      ),
    [ready, cellState, target, rows],
  );
  const colDone = useMemo(
    () =>
      Array.from({ length: cols }, (_, c) => {
        const targetCol = target.map((line) => line[c]);
        if (!ready || !targetCol.some((v) => v === 1)) return false;
        return isLineComplete(
          cellState.map((line) => line[c]),
          targetCol,
        );
      }),
    [ready, cellState, target, cols],
  );

  const describe = (r: number, c: number): string => {
    const s = stateAt(r, c);
    const word = s === 1 ? 'filled' : s === 2 ? 'marked' : 'empty';
    return `row ${r + 1}, column ${c + 1}, ${word}`;
  };

  // --- Pinch-to-zoom + two-finger pan (single-finger taps still fill cells) ---
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(4, Math.max(1, savedScale.value * e.scale));
    })
    .onEnd(() => {
      if (scale.value <= 1.02) {
        scale.value = withTiming(1);
        tx.value = withTiming(0);
        ty.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
      } else {
        savedScale.value = scale.value;
      }
    });

  const pan = Gesture.Pan()
    .minPointers(2)
    .onUpdate((e) => {
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const zoomGesture = Gesture.Simultaneous(pinch, pan);
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={zoomGesture}>
      <Animated.View accessibilityLabel="Puzzle grid" style={[{ alignSelf: 'center' }, zoomStyle]}>
      {/* Column-clue strip: fixed corner + a pill per column */}
      <View style={{ flexDirection: 'row', height: colGutter }}>
        <View style={{ width: rowGutter }} />
        {Array.from({ length: cols }).map((_, c) => (
          <View key={`cc-${c}`} style={{ width: cellSize, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 }}>
            {colClues[c].map((n, i) => (
              <Text key={i} testID={`colclue-${c}-${i}`} allowFontScaling={false} style={[clueTextStyle, colDone[c] && clueDoneStyle]}>
                {n}
              </Text>
            ))}
          </View>
        ))}
      </View>

      {/* Rows: a row-clue pill + the cells */}
      {Array.from({ length: rows }).map((_, r) => (
        <View key={`row-${r}`} style={{ flexDirection: 'row', height: cellSize }}>
          <View
            style={{ width: rowGutter, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, paddingRight: 6 }}
          >
            {rowClues[r].map((n, i) => (
              <Text key={i} testID={`rowclue-${r}-${i}`} allowFontScaling={false} style={[clueTextStyle, rowDone[r] && clueDoneStyle]}>
                {n}
              </Text>
            ))}
          </View>
          {Array.from({ length: cols }).map((_, c) => {
            const s = stateAt(r, c);
            const isWrong = s === 3; // auto-X'd wrong cell — shakes + shows a red ×
            return (
              <PuzzleCell
                key={`cell-${r}-${c}`}
                testID={`cell-${r}-${c}`}
                state={s}
                isWrong={isWrong}
                size={cellSize}
                onPress={handlers[r][c]}
                boldRight={(c + 1) % 5 === 0 && c < cols - 1}
                boldBottom={(r + 1) % 5 === 0 && r < rows - 1}
                accessibilityLabel={describe(r, c)}
              />
            );
          })}
        </View>
      ))}
      </Animated.View>
    </GestureDetector>
  );
}

export default PuzzleGrid;
