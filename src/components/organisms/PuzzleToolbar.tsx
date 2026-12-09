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
  /** Out of hints, but a rewarded ad can grant another: keep the key live. */
  hintAdAvailable?: boolean;
  /** Show the zoom key (the board is too dense to tap comfortably at fit size). */
  zoomAvailable?: boolean;
  zoomed?: boolean;
  onToggleZoom?: () => void;
  testID?: string;
}

/**
 * The tool bar: a Fill/Mark segmented control plus square keys for Zoom (big
 * boards only), Undo and Hint (and Check in Classic), in one flat row so the
 * bar's height never changes with the mode or the board.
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
  hintAdAvailable = false,
  zoomAvailable = false,
  zoomed = false,
  onToggleZoom,
  testID,
}: PuzzleToolbarProps) {
  const noHints = hintCount <= 0;
  const offerAd = noHints && hintAdAvailable;
  const showCheck = mode === 'classic' && onCheckWork != null;

  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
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
      {zoomAvailable && onToggleZoom ? (
        <ToolKey
          icon={zoomed ? 'zoomOut' : 'zoomIn'}
          label={zoomed ? 'Fit' : 'Zoom'}
          active={zoomed}
          accessibilityLabel={zoomed ? 'Zoom out to fit the whole board' : 'Zoom in on the board'}
          onPress={onToggleZoom}
          testID="tool-zoom"
        />
      ) : null}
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
        disabled={noHints && !offerAd}
        badgeCount={hintCount}
        badgeLabel={offerAd ? 'AD' : undefined}
        accessibilityLabel={offerAd ? 'Hint, watch an ad for one more' : `Hint, ${hintCount} remaining`}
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
