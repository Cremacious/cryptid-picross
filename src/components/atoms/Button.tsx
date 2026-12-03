import React, { useState } from 'react';
import { Text, Pressable, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius, motion, border, layout, elevation } from '@/theme';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Button heights per COMPONENT_LIBRARY.md 1.1.
const HEIGHT: Record<NonNullable<ButtonProps['size']>, number> = { sm: 32, md: 44, lg: 56 };

// The lip's resting thickness. It collapses to 1 under a finger (the face
// travels down into it) and vanishes to 0 on a disabled button — nothing
// left to promise a press.
const LIP = 4;

function palette(variant: NonNullable<ButtonProps['variant']>): {
  face: readonly [string, string];
  frame: string;
  lip: string;
  text: string;
} {
  switch (variant) {
    case 'secondary':
      // Keeps the outline identity (accent-coloured frame and text) but a
      // fully transparent fill has no body for a lip to belong to — a lip
      // reads as an object's bottom edge only when there's a face above it
      // to cast it. So it gets a light paper face instead of `transparent`;
      // both tones already exist in colors.ts, so this adds no new hue.
      return {
        face: [colors.paper.highlight, colors.paper.cream],
        frame: colors.ink.primary,
        lip: colors.paper.shadow,
        text: colors.ink.primary,
      };
    case 'danger':
      return {
        face: [colors.paper.highlight, colors.paper.cream],
        frame: colors.accent.stampRed,
        lip: colors.accent.stampRedDeep,
        text: colors.accent.stampRed,
      };
    case 'primary':
    default:
      return {
        face: [colors.ink.soft, colors.ink.primary],
        frame: colors.ink.primary,
        lip: colors.ink.deep,
        text: colors.paper.cream,
      };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const p = palette(variant);
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const inactive = disabled || loading;
  // Plain React state for the lip: press feedback here needs to be read back
  // out of a style object in tests, which a Reanimated shared value can't be.
  // The scale animation below is a separate, Reanimated-driven effect — both
  // run off the same press, but neither replaces the other.
  const [pressed, setPressed] = useState(false);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const press = () => {
    if (inactive) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const lipWidth = disabled || loading ? 0 : pressed ? 1 : LIP;

  const container: ViewStyle = {
    minHeight: Math.max(HEIGHT[size], layout.touchTarget), // never below the touch target floor
    backgroundColor: p.lip, // the well the face sits in/travels into — never bare page
    borderColor: p.frame,
    borderWidth: border.thick,
    borderBottomWidth: lipWidth,
    borderBottomColor: p.lip,
    borderRadius: radius.md,
    // The face travels down into the lip instead of the button resizing, but
    // an inactive button has no lip to collapse into — its padding goes to
    // the bottom instead, so the content box stays the same height (38) and
    // the label's top offset matches rest (2), not a pressed-looking offset.
    paddingTop: inactive ? 0 : LIP - lipWidth,
    paddingBottom: inactive ? LIP : 0,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.4 : 1,
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
    ...(lipWidth === LIP ? elevation.raised : null),
  };
  const face: ViewStyle = {
    alignSelf: 'stretch',
    flexGrow: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  };
  const text: TextStyle = {
    fontFamily: typography.fontFamily.display,
    fontSize: typography.size.md,
    letterSpacing: typography.letterSpacing.wider,
    color: p.text,
    textTransform: 'uppercase',
  };

  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPressIn={() => {
        setPressed(true);
        if (!inactive && !reduced) scale.value = withTiming(0.97, { duration: motion.duration.instant });
      }}
      onPressOut={() => {
        setPressed(false);
        if (!reduced) scale.value = withTiming(1, { duration: motion.duration.instant });
      }}
      onPress={press}
      style={[container, animStyle]}
    >
      <LinearGradient colors={p.face} style={face}>
        {loading ? (
          <ActivityIndicator testID={`${testID}-spinner`} color={p.text} />
        ) : (
          <Text allowFontScaling style={text}>
            {label}
          </Text>
        )}
      </LinearGradient>
    </AnimatedPressable>
  );
}

export default Button;
