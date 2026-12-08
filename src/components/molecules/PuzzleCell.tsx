import React, { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { colors, typography } from '@/theme';
import { PlayCell } from '@/engine';

export type CellHighlight = 'none' | 'line' | 'cursor';

export interface PuzzleCellProps {
  state: PlayCell;
  isWrong?: boolean;
  size: number;
  /**
   * Called for a VoiceOver / TalkBack activation. Sighted touches never reach
   * the cell: the board owns one gesture for the whole grid (so a finger can
   * drag across cells) and works out which cell is under it.
   */
  onPress?: () => void;
  /** Heavier rule on the right / bottom edge (every fifth line). */
  boldRight?: boolean;
  boldBottom?: boolean;
  /** Draw the top / left edge too (first row / first column only). */
  edgeTop?: boolean;
  edgeLeft?: boolean;
  /** Row/column-under-the-finger shading, or the ring on the touched cell. */
  highlight?: CellHighlight;
  accessibilityLabel?: string;
  testID?: string;
}

function fillFor(state: PlayCell, highlight: CellHighlight): string {
  if (state === 1) return colors.cell.filled;
  if (highlight !== 'none') return colors.cell.crosshair;
  if (state === 2) return colors.cell.marked;
  return colors.cell.empty; // 0 and 3 (wrong) sit on the empty surface; 3 shows a red ×
}

/**
 * One square of the board (Overhaul 2): flat, with only its right and bottom
 * rules drawn, so neighbouring cells share a single hairline and the cell's
 * box is exactly `size` — the board's hit-testing relies on that pitch.
 */
function PuzzleCellBase({
  state,
  isWrong = false,
  size,
  onPress,
  boldRight = false,
  boldBottom = false,
  edgeTop = false,
  edgeLeft = false,
  highlight = 'none',
  accessibilityLabel,
  testID,
}: PuzzleCellProps) {
  const scale = useSharedValue(1);
  const shake = useSharedValue(0);
  const reduced = useReducedMotion();

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: shake.value }],
  }));

  useEffect(() => {
    if (isWrong && !reduced) {
      shake.value = withSequence(
        withTiming(-3, { duration: 40 }),
        withTiming(3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      );
    }
  }, [isWrong, reduced, shake]);

  useEffect(() => {
    if (state === 1 && !reduced) {
      scale.value = withSequence(withTiming(0.86, { duration: 60 }), withTiming(1, { duration: 90 }));
    }
  }, [state, reduced, scale]);

  const line = colors.cell.emptyBorder;
  const rule = colors.cell.rule;
  const ring = highlight === 'cursor';

  return (
    <Animated.View
      testID={testID}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onAccessibilityTap={onPress}
      style={[
        {
          width: size,
          height: size,
          backgroundColor: fillFor(state, highlight),
          borderTopWidth: edgeTop ? 1 : 0,
          borderLeftWidth: edgeLeft ? 1 : 0,
          borderRightWidth: boldRight ? 2 : 1,
          borderBottomWidth: boldBottom ? 2 : 1,
          borderTopColor: rule,
          borderLeftColor: rule,
          borderRightColor: boldRight ? rule : line,
          borderBottomColor: boldBottom ? rule : line,
          alignItems: 'center',
          justifyContent: 'center',
        },
        animStyle,
      ]}
    >
      {ring ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderWidth: 2,
            borderColor: state === 1 ? colors.cell.cursorOnFilled : colors.cell.cursor,
          }}
        />
      ) : null}
      {state === 2 || state === 3 ? (
        <Text
          allowFontScaling={false}
          style={{
            color: state === 3 ? colors.cell.wrong : colors.cell.markGlyph,
            fontFamily: typography.fontFamily.ui,
            fontWeight: typography.weight.semibold,
            fontSize: Math.max(8, size * 0.62),
            lineHeight: Math.max(9, size * 0.8),
          }}
        >
          ×
        </Text>
      ) : null}
    </Animated.View>
  );
}

// Memoized — a 25x25 grid renders 625 of these, and a drag re-renders the board
// on every new cell; only cells whose props changed repaint.
export const PuzzleCell = React.memo(PuzzleCellBase);

export default PuzzleCell;
