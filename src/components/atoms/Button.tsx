import React, { useState } from 'react';
import { Text, Pressable, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius, motion, border, layout } from '@/theme';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `quiet` is an outline button for the dark reveal ground. */
  variant?: 'primary' | 'secondary' | 'danger' | 'quiet';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  /** testID for the inner label `Text`, so a specific button's rendered text
   * node can be asserted on directly (e.g. its `numberOfLines`). Optional —
   * most callers only need `testID` on the pressable itself. */
  labelTestID?: string;
  /**
   * `maxFontSizeMultiplier` for the label. Left unset, the label scales with
   * Dynamic Type without a ceiling, which is right for a button: it is not
   * fixed-height chrome (`minHeight` is a floor, and the row grows), so there
   * is no reserved box for the label to overflow.
   *
   * Pass `typography.maxChromeScale` only on a button whose label is already
   * close to the edge of its width at default type — in this app that is the
   * paywall's "UNLOCK EVERYTHING — $1.99", where the cap keeps
   * `adjustsFontSizeToFit` inside its 0.8 `minimumFontScale` instead of
   * asking it to claw back a user's accessibility size as well as the
   * label's own length.
   */
  maxLabelFontScale?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Button heights. Modern Case File: md is a comfortable 52pt, lg 56.
const HEIGHT: Record<NonNullable<ButtonProps['size']>, number> = { sm: 36, md: 52, lg: 56 };

function palette(variant: NonNullable<ButtonProps['variant']>): {
  face: string;
  pressedFace: string;
  frame: string;
  text: string;
} {
  switch (variant) {
    case 'secondary':
      return {
        face: colors.surface.card,
        pressedFace: colors.surface.sunken,
        frame: colors.surface.hairline,
        text: colors.ink.primary,
      };
    case 'quiet':
      return {
        face: 'transparent',
        pressedFace: colors.surface.nightCard,
        frame: colors.surface.nightHairline,
        text: colors.surface.nightText,
      };
    case 'danger':
      return {
        face: colors.surface.card,
        pressedFace: colors.surface.sunken,
        frame: colors.accent.stampRed,
        text: colors.accent.stampRed,
      };
    case 'primary':
    default:
      // Oxblood is the one call-to-action colour (paper.highlight on it: 7.6:1).
      return {
        face: colors.accent.stampRed,
        pressedFace: colors.accent.stampRedDeep,
        frame: colors.accent.stampRed,
        text: colors.paper.highlight,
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
  labelTestID,
  maxLabelFontScale,
}: ButtonProps) {
  const p = palette(variant);
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const inactive = disabled || loading;
  const [pressed, setPressed] = useState(false);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const press = () => {
    if (inactive) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const container: ViewStyle = {
    minHeight: Math.max(HEIGHT[size], layout.touchTarget), // never below the touch target floor
    backgroundColor: pressed && !inactive ? p.pressedFace : p.face,
    borderColor: p.frame,
    borderWidth: border.hairline,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.4 : 1,
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
  };
  const text: TextStyle = {
    ...typography.role.button,
    color: p.text,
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
      <>
        {loading ? (
          <ActivityIndicator testID={`${testID}-spinner`} color={p.text} />
        ) : (
          <Text
            testID={labelTestID}
            allowFontScaling
            // A button label should never wrap — it reads as a layout
            // break, not a design choice. `adjustsFontSizeToFit` lets a
            // label that is a touch too wide (a longer localized price, a
            // longer locale string) shrink down to fit rather than wrap or
            // clip; `minimumFontScale` keeps that shrink from going so far
            // the price becomes hard to read. This is iOS/Android-only —
            // react-native-web does not implement `adjustsFontSizeToFit` or
            // `minimumFontScale` at all (neither prop is forwarded to the
            // DOM), so on web a label must already fit at its un-shrunk
            // size; `numberOfLines={1}` there falls back to CSS ellipsis
            // truncation instead of a shrink, which is why the `wide`
            // letter-spacing fix above (not just these props) is what
            // actually keeps the paywall label on one line in the browser
            // preview this app is checked in.
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            // Opt-in, per button (see `maxLabelFontScale`). Capping every
            // button at 1.2x was an app-wide Dynamic Type ceiling paid by all
            // 11 production buttons to buy headroom for one paywall label;
            // `typography.maxChromeScale` is documented as the ceiling for
            // *fixed-height chrome*, and a Button is not that.
            maxFontSizeMultiplier={maxLabelFontScale}
            style={text}
          >
            {label}
          </Text>
        )}
      </>
    </AnimatedPressable>
  );
}

export default Button;
