import React, { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, typography } from '@/theme';
import { PlayCell } from '@/engine';

export interface PuzzleCellProps {
  state: PlayCell;
  isWrong?: boolean;
  size: number;
  onPress: () => void;
  boldRight?: boolean;
  boldBottom?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function fillFor(state: PlayCell): string {
  if (state === 1) return colors.cell.filled;
  if (state === 2) return colors.cell.marked;
  return colors.cell.empty; // 0 and 3 (wrong) sit on the empty surface; 3 shows a red ×
}

// Depth: empty cells are debossed into the page (light top/left, dark bottom/right).
// Filled cells invert that — the ink block is raised above the page. A marked cell
// (2) is a player assertion, not committed ink, so it keeps the debossed/sunken
// treatment on its tinted surface. A wrong cell (3) is transient feedback sitting
// on the empty surface, so it also stays debossed — only state 1 ever raises.
//
// The raise is deliberately one-sided: `colors.cell.filled` (ink.primary) sits at
// ~13% lightness already, leaving no room to darken further without inventing a
// new hue, which isn't allowed. A hue-faithful "lo" tone measured ~1.17-1.20:1
// against `filled` — imperceptible at a 1px border even on a 56px cell — so there
// is no `colors.cell.filledLo` token. The bottom/right edge of a filled cell uses
// `filled` itself (i.e. no visible edge there); the lit top-left highlight
// (`filledHi`) alone carries the raised illusion. Don't "fix" this by inventing a
// darker tone — the ceiling is the ink colour itself.
function edgeColorsFor(state: PlayCell): { hi: string; lo: string } {
  // Modern Case File: flat cells, one edge colour all round (no bevel).
  if (state === 1) return { hi: colors.cell.filled, lo: colors.cell.filled };
  return { hi: colors.cell.emptyBorder, lo: colors.cell.emptyBorder };
}

function PuzzleCellBase({
  state,
  isWrong = false,
  size,
  onPress,
  boldRight = false,
  boldBottom = false,
  accessibilityLabel,
  testID,
}: PuzzleCellProps) {
  const scale = useSharedValue(1);
  const shake = useSharedValue(0);
  const reduced = useReducedMotion();

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: shake.value }],
  }));

  const { hi, lo } = edgeColorsFor(state);

  useEffect(() => {
    if (isWrong && !reduced) {
      shake.value = withSequence(
        withTiming(-3, { duration: 40 }),
        withTiming(3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      );
    }
  }, [isWrong, reduced, shake]);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!reduced) {
      scale.value = withSequence(withTiming(0.9, { duration: 50 }), withTiming(1, { duration: 50 }));
    }
    onPress();
  };

  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      style={[
        {
          width: size,
          height: size,
          backgroundColor: fillFor(state),
          borderWidth: 1,
          borderTopColor: hi,
          borderLeftColor: hi,
          borderRightWidth: boldRight ? 2 : 1,
          borderBottomWidth: boldBottom ? 2 : 1,
          borderRightColor: boldRight ? colors.ink.faded : lo,
          borderBottomColor: boldBottom ? colors.ink.faded : lo,
          alignItems: 'center',
          justifyContent: 'center',
        },
        animStyle,
      ]}
    >
      {state === 2 || state === 3 ? (
        <Text
          allowFontScaling={false}
          style={{ color: state === 3 ? colors.cell.wrong : colors.cell.markGlyph, fontFamily: typography.fontFamily.ui, fontWeight: typography.weight.semibold, fontSize: size * 0.6 }}
        >
          ×
        </Text>
      ) : null}
    </AnimatedPressable>
  );
}

// Memoized — a 25x25 grid renders 625 of these and re-renders on every tap.
export const PuzzleCell = React.memo(PuzzleCellBase);

export default PuzzleCell;
