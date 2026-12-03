import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { colors, typography, spacing, radius, border, motion } from '@/theme';

export interface StampProps {
  /** Explicit label. Ignored when `state` is supplied — `state` owns the text then. */
  text?: string;
  /** Drives the stamp as game state: faint "UNVERIFIED" while unsolved, slams to "SIGHTING CONFIRMED" on the win. */
  state?: 'unverified' | 'confirmed';
  color?: 'red' | 'candle' | 'ink';
  rotation?: number;
  size?: 'sm' | 'md' | 'lg';
  animateIn?: boolean;
  testID?: string;
}

const COLOR: Record<NonNullable<StampProps['color']>, string> = {
  red: colors.accent.stampRed,
  candle: colors.accent.candleGlow,
  ink: colors.ink.primary,
};

const FONT_SIZE: Record<NonNullable<StampProps['size']>, number> = {
  sm: typography.size.md,
  md: typography.size.lg,
  lg: typography.size['2xl'],
};

const STATE_TEXT = {
  unverified: 'UNVERIFIED',
  confirmed: 'SIGHTING CONFIRMED',
} as const;

/** Faint — reads as set dressing while the puzzle is still unsolved. */
const UNVERIFIED_OPACITY = 0.66;

export function Stamp({
  text,
  state,
  color = 'red',
  rotation = -4,
  size = 'md',
  animateIn = false,
  testID,
}: StampProps) {
  const c = COLOR[color];
  const reduced = useReducedMotion();
  const scale = useSharedValue(animateIn && !reduced ? 3 : 1);
  // Seeded with the initial `state` so mounting already-`confirmed` (e.g.
  // reopening a solved puzzle) is a bystander, not a transition — it reads
  // as "already confirmed," not "just won." The slam is reserved for the
  // live unverified -> confirmed flip.
  const prevState = useRef(state);

  useEffect(() => {
    if (animateIn && !reduced) {
      const half = motion.duration.slow / 2;
      scale.value = withSequence(
        withTiming(0.9, { duration: half }),
        withTiming(1, { duration: half }),
      );
    } else {
      scale.value = 1;
    }
  }, [animateIn, reduced, scale]);

  useEffect(() => {
    const justConfirmed = state === 'confirmed' && prevState.current !== 'confirmed';
    prevState.current = state;
    if (!justConfirmed) return;

    if (reduced) {
      scale.value = 1;
      return;
    }
    const half = motion.duration.slow / 2;
    scale.value = withSequence(
      withTiming(0.9, { duration: half }),
      withTiming(1, { duration: half }),
    );
  }, [state, reduced, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation}deg` }, { scale: scale.value }],
  }));

  const label = state ? STATE_TEXT[state] : text ?? '';
  const opacity = state === 'unverified' ? UNVERIFIED_OPACITY : 1;

  return (
    <Animated.View
      testID={testID}
      style={[styles.box, { borderColor: c, opacity }, animStyle]}
    >
      <Text
        allowFontScaling={false}
        style={{
          fontFamily: typography.fontFamily.display,
          fontSize: FONT_SIZE[size],
          letterSpacing: typography.letterSpacing.widest,
          color: c,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: 'flex-start',
    borderWidth: border.thick,
    borderRadius: radius.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
});

export default Stamp;
