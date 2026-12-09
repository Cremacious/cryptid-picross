import React from 'react';
import { View } from 'react-native';
import { ToolKey } from '@/components/atoms';
import { CAP_HEIGHT } from '@/components/atoms/ToolKey';
import { colors, spacing, radius } from '@/theme';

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
 * The tool bar (Modern Case File, Dec 2026): a Fill/Mark segmented control
 * plus square Undo and Hint keys (and Check in Classic), in one flat row.
 *
 * "Check My Work" stays a key in the same row rather than a stacked button:
 * the bar's height is `CHROME.tray`, a fixed term in the budget that
 * guarantees the board fits with no scroll fallback, so it must not depend on
 * the mode.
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
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm + spacing.xs,
        minHeight: CAP_HEIGHT,
      }}
    >
      <View
        testID={testID ? `${testID}-segments` : undefined}
        accessibilityRole="radiogroup"
        style={{
          flex: 1,
          flexDirection: 'row',
          height: CAP_HEIGHT,
          padding: spacing.xs,
          gap: spacing.xs,
          borderRadius: radius.md + spacing.xs,
          backgroundColor: colors.surface.sunken,
        }}
      >
        <ToolKey
          segment
          icon="fill"
          label="Fill"
          active={activeTool === 'fill'}
          accessibilityLabel="Fill tool"
          onPress={() => onToolChange('fill')}
          testID="tool-fill"
        />
        <ToolKey
          segment
          icon="mark"
          label="Mark"
          accent={colors.accent.stampRed}
          active={activeTool === 'mark'}
          accessibilityLabel="Mark tool"
          onPress={() => onToolChange('mark')}
          testID="tool-mark"
        />
      </View>
      <ToolKey
        icon="undo"
        label="Undo"
        disabled={!canUndo}
        accessibilityLabel="Undo"
        onPress={onUndo}
        testID="tool-undo"
      />
      <ToolKey
        icon="hint"
        label="Hint"
        accent={colors.accent.candleGlow}
        disabled={noHints}
        badgeCount={hintCount}
        accessibilityLabel={`Hint, ${hintCount} remaining`}
        onPress={onHint}
        testID="tool-hint"
      />
      {showCheck ? (
        <ToolKey
          icon="check"
          label="Check"
          accessibilityLabel="Check my work"
          onPress={onCheckWork}
          testID="tool-check"
        />
      ) : null}
    </View>
  );
}

export default PuzzleToolbar;
