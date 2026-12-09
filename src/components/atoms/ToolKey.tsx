import React, { useState } from 'react';
import { Pressable, Text, View, ViewStyle, TextStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius, layout, border } from '@/theme';
import { IconName, ICON_GLYPH } from './icons';

export interface ToolKeyProps {
  icon: IconName;
  /** Caption. Shown inline on `segment` keys; on square keys it is spoken only
   *  (via `accessibilityLabel`) so the bar stays one compact row. */
  label: string;
  onPress: () => void;
  active?: boolean; // the selected tool
  disabled?: boolean; // flat, legible — not just faded
  badgeCount?: number; // hidden entirely when 0 or undefined
  /** Text badge shown instead of a count (e.g. "AD" on the hint key). */
  badgeLabel?: string;
  /** A half of the Fill/Mark segmented control rather than a square key. */
  segment?: boolean;
  /** Glyph tint override for the idle state (e.g. the Mark ×, the hint bulb). */
  accent?: string;
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Modern Case File tool key (Dec 2026). A flat, rounded key: square for the
 * one-shot actions (Undo, Hint, Check) and a half-width segment for the two
 * modal tools (Fill, Mark). Active reads by fill (ink face, cream glyph), not
 * colour alone, so it survives greyscale.
 *
 * The cap's fixed box is exported so `CHROME.tray`'s reservation can be
 * asserted against the real geometry instead of a copied-out number.
 */
export const CAP_WIDTH = 52;
export const CAP_HEIGHT = 52;

export function ToolKey({
  icon,
  label,
  onPress,
  active = false,
  disabled = false,
  badgeCount,
  badgeLabel,
  segment = false,
  accent,
  accessibilityLabel,
  testID,
}: ToolKeyProps) {
  const [pressing, setPressing] = useState(false);
  const showBadge = badgeLabel != null || (badgeCount != null && badgeCount > 0);

  const press = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const idleFace = segment ? 'transparent' : colors.surface.card;
  const face = active
    ? colors.ink.primary
    : disabled
      ? colors.surface.sunken
      : pressing
        ? colors.surface.sunken
        : idleFace;

  const glyphColor = active
    ? colors.paper.highlight
    : disabled
      ? colors.ink.faded
      : accent ?? colors.ink.primary;

  const outer: ViewStyle = segment
    ? { flex: 1, minHeight: layout.touchTarget }
    : { minWidth: Math.max(CAP_WIDTH, layout.touchTarget), minHeight: Math.max(CAP_HEIGHT, layout.touchTarget) };

  const cap: ViewStyle = {
    width: segment ? undefined : CAP_WIDTH,
    height: segment ? CAP_HEIGHT - spacing.xs * 2 : CAP_HEIGHT,
    borderRadius: segment ? radius.md - spacing.xs : radius.md,
    backgroundColor: face,
    borderWidth: segment ? 0 : border.hairline,
    borderColor: colors.surface.hairline,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  };

  const labelStyle: TextStyle = {
    ...typography.role.button,
    fontSize: 15,
    color: active ? colors.paper.highlight : disabled ? colors.ink.faded : colors.ink.soft,
  };

  const badge: ViewStyle = {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.accent.stampRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  };

  const badgeText: TextStyle = {
    fontFamily: typography.fontFamily.ui,
    fontWeight: typography.weight.bold,
    fontSize: 11,
    color: colors.paper.highlight,
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={press}
      onPressIn={() => setPressing(true)}
      onPressOut={() => setPressing(false)}
      style={outer}
    >
      <View>
        <View testID={testID ? `${testID}-cap` : undefined} style={cap}>
          <Feather name={ICON_GLYPH[icon]} size={segment ? 18 : 22} color={glyphColor} />
          {segment ? (
            // Fixed-height chrome (CHROME.tray): capped, not frozen.
            <Text allowFontScaling maxFontSizeMultiplier={typography.maxChromeScale} style={labelStyle}>
              {label}
            </Text>
          ) : null}
        </View>
        {showBadge ? (
          <View testID={testID ? `${testID}-badge` : undefined} style={badge}>
            <Text allowFontScaling={false} style={badgeText}>
              {badgeLabel ?? badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export default ToolKey;
