import React from 'react';
import { Pressable, Text, View, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, typography, material, elevation, spacing, radius, layout } from '@/theme';
import { IconName, ICON_GLYPH } from './icons';

export interface ToolKeyProps {
  icon: IconName;
  label: string; // typed caption under the key, e.g. "FILL"
  onPress: () => void;
  active?: boolean; // pressed into the tray
  disabled?: boolean; // flat, lipless, legible — not just faded
  badgeCount?: number; // hidden entirely when 0 or undefined
  accessibilityLabel: string;
  testID?: string;
}

// The cap's resting lip thickness. Raised keys get the full lip and a cast
// shadow; an active key has already travelled all the way down into the
// tray (lip 0, no shadow) rather than resting halfway, because "active" here
// is a state, not a momentary finger-press. A disabled key never had a lip
// to promise a press with, so it is flat too — but its face stays a legible
// paper tone, not a near-invisible grey, so "can't use this" still reads as
// an object, not as a hole in the tray.
const LIP = 3;

const CAP_WIDTH = 50;
const CAP_HEIGHT = 38;

export function ToolKey({
  icon,
  label,
  onPress,
  active = false,
  disabled = false,
  badgeCount,
  accessibilityLabel,
  testID,
}: ToolKeyProps) {
  // Lip collapses both when the key is pressed into the tray (active) and
  // when it's disabled — but for different reasons, so the two states must
  // not land on the same vertical position (see padding below).
  const lipWidth = active || disabled ? 0 : LIP;
  const showBadge = badgeCount != null && badgeCount > 0;

  const press = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  // Outer pressable: this is the actual touch target. The cap beneath can
  // stay visually short (the mockup's 50x38) without starving the hit area,
  // because the floor is enforced here, not on the cap.
  const outer: ViewStyle = {
    minWidth: Math.max(CAP_WIDTH, layout.touchTarget),
    minHeight: Math.max(CAP_HEIGHT, layout.touchTarget),
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  };

  // The cap's gradient face + lip colour per state. Active drops to the dark
  // board material (the tray's own colour) so the key visually sinks into
  // what it's set in, rather than just going dark in isolation.
  const gradient = active ? material.board.gradient : material.sheet.gradient;
  const lipColor = active ? colors.board.dark : disabled ? colors.paper.stained : colors.paper.shadow;

  const cap: ViewStyle = {
    width: CAP_WIDTH,
    height: CAP_HEIGHT,
    borderRadius: radius.sm,
    backgroundColor: lipColor, // the well the face sits in — never a transparent gap
    borderBottomWidth: lipWidth,
    borderBottomColor: lipColor,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    // The face travels down into the lip when `active` collapses it — that's
    // the "pressed into the tray" read. `disabled` also collapses the lip,
    // but it isn't pressed, just inert, so its padding goes to the bottom
    // instead: the glyph lands at the exact same vertical spot as the raised
    // state (0 + 0), not the active state's sunken one (0 + LIP). Mirrors the
    // disabled/loading-vs-pressed split in Button.tsx's geometry.
    paddingTop: disabled ? 0 : LIP - lipWidth,
    paddingBottom: disabled ? LIP : 0,
    ...(disabled ? null : active ? elevation.pressed : elevation.raised),
  };

  const face: ViewStyle = {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const glyphColor = active ? colors.paper.cream : disabled ? colors.ink.faded : colors.ink.primary;

  const labelStyle: TextStyle = {
    fontFamily: typography.fontFamily.display,
    fontSize: typography.size.xs,
    letterSpacing: typography.letterSpacing.wide,
    color: disabled ? colors.ink.faded : colors.ink.soft,
    textTransform: 'uppercase',
  };

  const badge: ViewStyle = {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.accent.candleGlow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  };

  const badgeText: TextStyle = {
    fontFamily: typography.fontFamily.display,
    fontSize: typography.size.xs,
    color: colors.ink.primary,
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={press}
      style={outer}
    >
      <View testID={testID ? `${testID}-cap` : undefined} style={cap}>
        {disabled ? (
          <View style={face}>
            <Feather name={ICON_GLYPH[icon]} size={22} color={glyphColor} />
          </View>
        ) : (
          <LinearGradient colors={gradient} style={face}>
            <Feather name={ICON_GLYPH[icon]} size={22} color={glyphColor} />
          </LinearGradient>
        )}
        {showBadge ? (
          <View testID={testID ? `${testID}-badge` : undefined} style={badge}>
            <Text allowFontScaling={false} style={badgeText}>
              {badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
      <Text allowFontScaling style={labelStyle}>
        {label}
      </Text>
    </Pressable>
  );
}

export default ToolKey;
