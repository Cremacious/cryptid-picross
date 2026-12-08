import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { colors, typography, radius } from '@/theme';
import { Puzzle, deriveClues, PlayCell, isLineComplete } from '@/engine';
import { useUiStore, useSettingsStore, PuzzleStatus } from '@/state';
import { PuzzleCell } from '@/components/molecules';
import type { CellHighlight } from '@/components/molecules/PuzzleCell';
import { computeBoardLayout, cellAt, strokeSteps, axisFor, clampPan, BoardLayout } from './gridSizing';

export interface PuzzleGridProps {
  puzzle: Puzzle;
  mode: 'cozy' | 'classic';
  onWin: (time: number, mistakes: number) => void;
  onProgressChange?: (progress: number) => void;
  /**
   * The box the board may fill, gutters included — the host measures it with
   * `onLayout`. 0 (first render, tests) lays the board out at the minimum
   * cell size until a real measurement arrives.
   */
  width?: number;
  height?: number;
  /** Zoom mode (only honoured when the board is big enough to need it). */
  zoomed?: boolean;
  /** Told whenever the board starts or stops needing a zoom control. */
  onZoomAvailableChange?: (available: boolean) => void;
  /** Point at one row (the tutorial): its clue and empty cells are tinted. */
  focusRow?: number;
  testID?: string;
}

type Cell = { r: number; c: number };

/**
 * The play grid (Overhaul 2, Dec 2026).
 *
 * One gesture owns the whole cell area, so a finger can press and slide to
 * fill (or clear, or mark) a run of cells in one stroke. The stroke locks to
 * the row or column it first moves along and paints every cell it crosses,
 * even on a fast swipe. While a finger is down the row and column under it
 * are shaded, their clues light up, and a bubble counts the cells painted.
 *
 * On big boards where fit-size cells drop below `ZOOM_THRESHOLD`, the host
 * can switch on zoom: cells grow to `ZOOM_CELL`, the clue strips stay pinned
 * to the top and left edges and slide with the board, two fingers pan, and a
 * mini-map shows which part of the board is in view.
 */
export function PuzzleGrid({
  puzzle,
  // `mode` is part of the public props (Classic's Check key lives in the
  // toolbar), but nothing on the board itself differs between modes today.
  mode: _mode,
  onWin,
  onProgressChange,
  width = 0,
  height = 0,
  zoomed = false,
  onZoomAvailableChange,
  focusRow,
  testID,
}: PuzzleGridProps) {
  const target = puzzle.grid;
  const rows = target.length;
  const cols = rows > 0 ? target[0].length : 0;

  const { row: rowClues, col: colClues } = useMemo(() => deriveClues(target), [target]);

  const cellState = useUiStore((s) => s.cellState);
  const status = useUiStore((s) => s.status);
  const errors = useUiStore((s) => s.errors);
  const elapsedMs = useUiStore((s) => s.elapsedMs);
  const strokeCount = useUiStore((s) => s.activeStroke?.count ?? 0);
  const tap = useUiStore((s) => s.tap);
  const init = useUiStore((s) => s.init);
  const highlightLines = useSettingsStore((s) => s.highlightLines ?? true);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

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

  const L: BoardLayout = useMemo(
    () => computeBoardLayout({ width, height, rowClues, colClues, zoomed }),
    [width, height, rowClues, colClues, zoomed],
  );
  const { cellSize, rowGutter, colGutter, clueFont, clueLine } = L;

  useEffect(() => {
    onZoomAvailableChange?.(L.zoomAvailable);
  }, [L.zoomAvailable, onZoomAvailableChange]);

  // Cell viewport: the whole board in fit mode, whatever room is left in zoom.
  const viewW = L.zoomed ? Math.max(0, Math.min(L.boardWidth, width - rowGutter)) : L.boardWidth;
  const viewH = L.zoomed ? Math.max(0, Math.min(L.boardHeight, height - colGutter)) : L.boardHeight;

  // --- Pan (zoom mode) ---
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const [pan, setPan] = useState({ x: 0, y: 0 }); // JS mirror, for hit-testing + mini-map

  const setPanTo = useCallback(
    (x: number, y: number, animate = false) => {
      const cx = clampPan(x, L.boardWidth, viewW);
      const cy = clampPan(y, L.boardHeight, viewH);
      tx.value = animate ? withTiming(cx) : cx;
      ty.value = animate ? withTiming(cy) : cy;
      setPan({ x: cx, y: cy });
    },
    [L.boardWidth, L.boardHeight, viewW, viewH, tx, ty],
  );

  // --- Cursor (crosshair) ---
  const [cursor, setCursor] = useState<Cell | null>(null);
  const cursorRef = useRef<Cell | null>(null);
  cursorRef.current = cursor;

  // Entering zoom centres on the last touched cell; leaving it resets the pan.
  useEffect(() => {
    if (!L.zoomed) {
      setPanTo(0, 0);
      return;
    }
    const at = cursorRef.current ?? { r: Math.floor(rows / 2), c: Math.floor(cols / 2) };
    setPanTo(viewW / 2 - (at.c + 0.5) * cellSize, viewH / 2 - (at.r + 0.5) * cellSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.zoomed, cellSize, viewW, viewH]);

  const buzz = useCallback(() => {
    if (hapticsEnabled) void Haptics.selectionAsync?.().catch?.(() => {});
  }, [hapticsEnabled]);

  // --- The stroke gesture ---
  const g = useRef({
    mode: 'idle' as 'idle' | 'pending' | 'paint' | 'pan',
    start: null as Cell | null,
    last: null as Cell | null,
    axis: null as 'row' | 'col' | null,
    panFrom: { x: 0, y: 0 },
    panAt: { x: 0, y: 0 },
  }).current;

  const beginStroke = useUiStore((s) => s.beginStroke);
  const extendStroke = useUiStore((s) => s.extendStroke);
  const endStroke = useUiStore((s) => s.endStroke);

  const hit = useCallback(
    (x: number, y: number, clamp: boolean): Cell | null => {
      let lx = x - pan.x;
      let ly = y - pan.y;
      if (clamp) {
        lx = Math.max(0, Math.min(L.boardWidth - 1, lx));
        ly = Math.max(0, Math.min(L.boardHeight - 1, ly));
      }
      return cellAt(lx, ly, cellSize, rows, cols);
    },
    [pan.x, pan.y, L.boardWidth, L.boardHeight, cellSize, rows, cols],
  );

  const paintAt = useCallback(
    (cell: Cell) => {
      const before = useUiStore.getState().activeStroke?.count ?? 0;
      extendStroke(cell.r, cell.c);
      if ((useUiStore.getState().activeStroke?.count ?? 0) > before) buzz();
    },
    [extendStroke, buzz],
  );

  const commit = useCallback(
    (cell: Cell) => {
      g.mode = 'paint';
      g.start = cell;
      g.last = cell;
      g.axis = null;
      setCursor(cell);
      const before = useUiStore.getState().history.length;
      beginStroke(cell.r, cell.c);
      if (useUiStore.getState().history.length > before) buzz();
    },
    [g, beginStroke, buzz],
  );

  const moveTo = useCallback(
    (cell: Cell) => {
      if (!g.start || !g.last) return;
      if (g.axis === null) g.axis = axisFor(g.start, cell);
      if (g.axis === null) return;
      const to = g.axis === 'row' ? { r: g.start.r, c: cell.c } : { r: cell.r, c: g.start.c };
      if (to.r === g.last.r && to.c === g.last.c) return;
      for (const step of strokeSteps(g.start, g.last, to, g.axis)) paintAt(step);
      g.last = to;
      setCursor(to);
    },
    [g, paintAt],
  );

  const finish = useCallback(() => {
    g.mode = 'idle';
    g.start = null;
    g.last = null;
    g.axis = null;
    endStroke();
  }, [g, endStroke]);

  const gesture = useMemo(
    () =>
      Gesture.Manual()
        .runOnJS(true)
        .onTouchesDown((e, manager) => {
          manager.activate();
          if (e.numberOfTouches >= 2) {
            if (!L.zoomed) return;
            // A second finger turns the touch into a pan. A stroke that only
            // got as far as "pending" never painted anything.
            if (g.mode === 'paint') endStroke();
            const a = e.allTouches[0];
            const b = e.allTouches[1];
            g.mode = 'pan';
            g.panAt = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            g.panFrom = { x: pan.x, y: pan.y };
            return;
          }
          const t = e.changedTouches[0];
          const cell = hit(t.x, t.y, false);
          if (!cell) return;
          if (L.zoomed) {
            // Wait a beat: if a second finger follows, this was a pan.
            g.mode = 'pending';
            g.start = cell;
            setCursor(cell);
          } else {
            commit(cell);
          }
        })
        .onTouchesMove((e) => {
          if (g.mode === 'pan') {
            if (e.allTouches.length < 2) return;
            const a = e.allTouches[0];
            const b = e.allTouches[1];
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            setPanTo(g.panFrom.x + (mx - g.panAt.x), g.panFrom.y + (my - g.panAt.y));
            return;
          }
          const t = e.allTouches[0];
          if (!t) return;
          const cell = hit(t.x, t.y, true);
          if (!cell) return;
          if (g.mode === 'pending' && g.start) {
            if (cell.r === g.start.r && cell.c === g.start.c) return;
            commit(g.start);
          }
          if (g.mode === 'paint') moveTo(cell);
        })
        .onTouchesUp((e, manager) => {
          if (g.mode === 'pending' && g.start && e.numberOfTouches === 0) commit(g.start);
          if (e.numberOfTouches === 0) {
            finish();
            manager.end();
          }
        })
        .onTouchesCancelled((_e, manager) => {
          finish();
          manager.fail();
        }),
    [L.zoomed, g, pan.x, pan.y, hit, commit, moveTo, finish, endStroke, setPanTo],
  );

  // --- Derived render state ---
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

  const showCross = highlightLines && cursor !== null && status === 'playing';
  const highlightFor = (r: number, c: number): CellHighlight => {
    if (focusRow === r && stateAt(r, c) === 0) return 'line';
    if (!showCross || !cursor) return 'none';
    if (cursor.r === r && cursor.c === c) return 'cursor';
    return cursor.r === r || cursor.c === c ? 'line' : 'none';
  };

  const accessibilityTaps = useMemo(
    () => Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => () => tap(r, c))),
    [rows, cols, tap],
  );

  const describe = (r: number, c: number): string => {
    const s = stateAt(r, c);
    const word = s === 1 ? 'filled' : s === 2 ? 'marked' : s === 3 ? 'empty, mistake' : 'empty';
    return `row ${r + 1}, column ${c + 1}, ${word}`;
  };

  const clueText = (active: boolean, done: boolean) => ({
    fontFamily: typography.fontFamily.ui,
    fontWeight: typography.weight.bold,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
    fontSize: clueFont,
    lineHeight: clueLine,
    color: active ? colors.clue.activeText : done ? colors.clue.done : colors.clue.text,
  });

  const panX = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }));
  const panY = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));
  const panXY = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }] }));

  const bubble =
    strokeCount > 1 && cursor
      ? {
          left: cursor.c * cellSize + cellSize / 2 + pan.x - 18,
          top: Math.max(0, cursor.r * cellSize + pan.y - 38),
        }
      : null;

  return (
    <View
      testID={testID}
      accessibilityLabel="Puzzle grid"
      style={{ width: rowGutter + viewW, height: colGutter + viewH }}
    >
      {/* Column clues: pinned to the top, sliding sideways with the board. */}
      <View style={{ position: 'absolute', left: rowGutter, top: 0, width: viewW, height: colGutter, overflow: 'hidden' }}>
        <Animated.View style={[{ flexDirection: 'row', width: L.boardWidth, height: colGutter }, panX]}>
          {Array.from({ length: cols }).map((_, c) => {
            const active = showCross && cursor?.c === c;
            return (
              <View
                key={`cc-${c}`}
                testID={`colclue-${c}`}
                style={{
                  width: cellSize,
                  height: colGutter,
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingBottom: 3,
                  borderTopLeftRadius: radius.sm,
                  borderTopRightRadius: radius.sm,
                  backgroundColor: active ? colors.clue.activeBg : 'transparent',
                }}
              >
                {colClues[c].map((n, i) => (
                  <Text key={i} testID={`colclue-${c}-${i}`} allowFontScaling={false} style={clueText(active, colDone[c])}>
                    {n}
                  </Text>
                ))}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Row clues: pinned to the left, sliding vertically with the board. */}
      <View style={{ position: 'absolute', left: 0, top: colGutter, width: rowGutter, height: viewH, overflow: 'hidden' }}>
        <Animated.View style={[{ width: rowGutter, height: L.boardHeight }, panY]}>
          {Array.from({ length: rows }).map((_, r) => {
            const focused = focusRow === r;
            const active = !focused && showCross && cursor?.r === r;
            return (
              <View
                key={`rc-${r}`}
                testID={`rowclue-${r}`}
                style={{
                  height: cellSize,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 4,
                  paddingRight: 6,
                  borderTopLeftRadius: radius.sm,
                  borderBottomLeftRadius: radius.sm,
                  backgroundColor: active ? colors.clue.activeBg : focused ? colors.clue.focusBg : 'transparent',
                }}
              >
                {rowClues[r].map((n, i) => (
                  <Text
                    key={i}
                    testID={`rowclue-${r}-${i}`}
                    allowFontScaling={false}
                    style={[clueText(active, rowDone[r]), focused ? { color: colors.accent.stampRed } : null]}
                  >
                    {n}
                  </Text>
                ))}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Cells: one gesture for the whole area. */}
      <GestureDetector gesture={gesture}>
        <View
          collapsable={false}
          style={{ position: 'absolute', left: rowGutter, top: colGutter, width: viewW, height: viewH, overflow: 'hidden' }}
        >
          <Animated.View style={[{ width: L.boardWidth, height: L.boardHeight }, panXY]}>
            {Array.from({ length: rows }).map((_, r) => (
              <View key={`row-${r}`} style={{ flexDirection: 'row', height: cellSize }}>
                {Array.from({ length: cols }).map((_, c) => {
                  const s = stateAt(r, c);
                  return (
                    <PuzzleCell
                      key={`cell-${r}-${c}`}
                      testID={`cell-${r}-${c}`}
                      state={s}
                      isWrong={s === 3}
                      size={cellSize}
                      onPress={accessibilityTaps[r][c]}
                      boldRight={(c + 1) % 5 === 0 || c === cols - 1}
                      boldBottom={(r + 1) % 5 === 0 || r === rows - 1}
                      edgeTop={r === 0}
                      edgeLeft={c === 0}
                      highlight={highlightFor(r, c)}
                      accessibilityLabel={describe(r, c)}
                    />
                  );
                })}
              </View>
            ))}
          </Animated.View>

          {bubble ? (
            <View
              testID="stroke-count"
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: Math.max(0, Math.min(viewW - 36, bubble.left)),
                top: bubble.top,
                minWidth: 36,
                height: 30,
                paddingHorizontal: 8,
                borderRadius: 15,
                backgroundColor: colors.ink.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                allowFontScaling={false}
                style={{ color: colors.clue.activeText, fontFamily: typography.fontFamily.ui, fontWeight: typography.weight.bold, fontSize: 15, fontVariant: ['tabular-nums'] }}
              >
                {strokeCount}
              </Text>
            </View>
          ) : null}

          {L.zoomed ? (
            <MiniMap
              cellState={ready ? cellState : null}
              rows={rows}
              cols={cols}
              view={{
                x: -pan.x / L.boardWidth,
                y: -pan.y / L.boardHeight,
                w: Math.min(1, viewW / L.boardWidth),
                h: Math.min(1, viewH / L.boardHeight),
              }}
            />
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

const MINI = 64;

/** Board overview for zoom mode: filled cells in ink, the visible part ringed. */
const MiniMap = React.memo(function MiniMap({
  cellState,
  rows,
  cols,
  view,
}: {
  cellState: PlayCell[][] | null;
  rows: number;
  cols: number;
  view: { x: number; y: number; w: number; h: number };
}) {
  const inner = MINI - 12;
  const unit = inner / Math.max(rows, cols);
  return (
    <View
      testID="board-minimap"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        right: 8,
        bottom: 8,
        width: MINI,
        height: MINI,
        padding: 6,
        borderRadius: radius.sm + 2,
        backgroundColor: colors.surface.minimap,
        borderWidth: 1,
        borderColor: colors.surface.hairline,
      }}
    >
      <View style={{ width: cols * unit, height: rows * unit, backgroundColor: colors.surface.sunken }}>
        {cellState?.map((row, r) =>
          row.map((v, c) =>
            v === 1 ? (
              <View
                key={`${r}-${c}`}
                style={{ position: 'absolute', left: c * unit, top: r * unit, width: unit, height: unit, backgroundColor: colors.ink.primary }}
              />
            ) : null,
          ),
        )}
        <View
          style={{
            position: 'absolute',
            left: view.x * cols * unit,
            top: view.y * rows * unit,
            width: view.w * cols * unit,
            height: view.h * rows * unit,
            borderWidth: 1.5,
            borderColor: colors.accent.stampRed,
            borderRadius: 2,
          }}
        />
      </View>
    </View>
  );
});

export default PuzzleGrid;
