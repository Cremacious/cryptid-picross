import React from 'react';
import { View } from 'react-native';
import { PaperSurface, ToolKey } from '@/components/atoms';
import { colors, spacing, radius, border, elevation } from '@/theme';
import { CHROME } from './gridSizing';

export interface PuzzleToolbarProps {
  activeTool: 'fill' | 'mark';
  mode: 'cozy' | 'classic';
  onToolChange: (tool: 'fill' | 'mark') => void;
  onUndo: () => void;
  onHint: () => void;
  onCheckWork?: () => void;
  canUndo: boolean;
  hintCount: number;
  testID?: string;
}

/**
 * The tool tray — the lid of the evidence box. Dark pressed fibreboard with
 * cream keys set into it, a stitched dashed inner edge, and typed captions.
 *
 * Two structural notes:
 *
 * 1. The tray's cast shadow lives on an outer wrapper, not on the
 *    `PaperSurface` itself. `PaperSurface` fuses `overflow: 'hidden'` (needed
 *    to clip its gradient + grain to the corner radius) onto the same node
 *    that carries the material's elevation, and RN maps that to iOS
 *    `clipsToBounds`, which clips a layer's own shadow. So the wrapper is the
 *    opaque, unclipped shadow caster and the surface is handed
 *    `elevation.pressed` to suppress its (clipped, and otherwise doubled)
 *    copy. Same split ToolKey.tsx makes for its cap's lip shadow.
 *
 * 2. "Check My Work" is a fifth key in the same row rather than a full-width
 *    `Button` stacked above the keys. A stacked button made the tray ~48pt
 *    taller in Classic than in Cozy, and the tray's height is a term in
 *    `CHROME.tray` — the budget `computeGridLayout` subtracts from the window
 *    to guarantee the board fits with no scroll fallback. One mode-dependent
 *    tray height means either a board that overflows under the tray in
 *    Classic or one that is needlessly small in Cozy. As a key it is also
 *    simply what it is: a tool you reach for, alongside the others.
 */
export function PuzzleToolbar({
  activeTool,
  mode,
  onToolChange,
  onUndo,
  onHint,
  onCheckWork,
  canUndo,
  hintCount,
  testID,
}: PuzzleToolbarProps) {
  const noHints = hintCount <= 0;
  const showCheck = mode === 'classic' && onCheckWork != null;

  return (
    <View
      testID={testID}
      style={[
        {
          borderRadius: radius.md,
          backgroundColor: colors.board.dark,
        },
        elevation.tray,
      ]}
    >
      <PaperSurface material="board" padding="sm" style={elevation.pressed}>
        {/* Stitched inner edge: the box-lid cue. Decorative only, so it never
            eats a touch. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: spacing.xs,
            left: spacing.xs,
            right: spacing.xs,
            bottom: spacing.xs,
            borderWidth: border.hairline,
            borderColor: colors.paper.stained,
            borderStyle: 'dashed',
            borderRadius: radius.sm,
            opacity: 0.35,
          }}
        />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'flex-start',
            minHeight: CHROME.tray - spacing.sm * 2,
          }}
        >
          <ToolKey
            icon="fill"
            label="FILL"
            active={activeTool === 'fill'}
            accessibilityLabel="Fill tool"
            onPress={() => onToolChange('fill')}
            testID="tool-fill"
          />
          <ToolKey
            icon="mark"
            label="MARK"
            active={activeTool === 'mark'}
            accessibilityLabel="Mark tool"
            onPress={() => onToolChange('mark')}
            testID="tool-mark"
          />
          <ToolKey
            icon="undo"
            label="UNDO"
            disabled={!canUndo}
            accessibilityLabel="Undo"
            onPress={onUndo}
            testID="tool-undo"
          />
          <ToolKey
            icon="hint"
            label="HINT"
            disabled={noHints}
            badgeCount={hintCount}
            accessibilityLabel={`Hint, ${hintCount} remaining`}
            onPress={onHint}
            testID="tool-hint"
          />
          {showCheck ? (
            <ToolKey
              icon="check"
              label="CHECK"
              accessibilityLabel="Check my work"
              onPress={onCheckWork}
              testID="tool-check"
            />
          ) : null}
        </View>
      </PaperSurface>
    </View>
  );
}

export default PuzzleToolbar;
