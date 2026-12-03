import React, { useState } from 'react';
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

// The momentary collapse while a raised (non-active, non-disabled) key is
// actually under a finger — distinct from `active`'s full collapse. Mirrors
// Button.tsx's pressed-but-not-yet-committed feedback: the key dips, then
// either springs back (if `active` never lands) or stays sunk.
const PRESSING_LIP = 1;

/** The cap's fixed box. Exported so `CHROME.tray`'s reservation can be
 *  asserted against the real geometry instead of a copied-out number. */
export const CAP_WIDTH = 50;
export const CAP_HEIGHT = 38;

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
  // Plain React state, not Reanimated — same reasoning as Button.tsx: this
  // needs to be read back out of a style object in tests, and the lip swap
  // is a discrete style change, not a continuous animation to reduce-motion.
  const [pressing, setPressing] = useState(false);

  // Lip collapses for three different reasons, each landing at a different
  // depth: fully (0) when pressed into the tray (`active`) or disabled —
  // but disabled's padding routes differently below, so it doesn't look
  // pressed. Partially (`PRESSING_LIP`) under a momentary finger-press that
  // hasn't committed to `active` yet.
  const lipWidth = disabled || active ? 0 : pressing ? PRESSING_LIP : LIP;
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

  // No `overflow: 'hidden'` here on purpose: RN maps it to `clipsToBounds` /
  // `layer.masksToBounds`, which on iOS clips the view's own cast shadow —
  // exactly the "lip + cast shadow" cue a raised key depends on. `face`
  // below carries its own `borderRadius` instead, the same fix Button.tsx
  // uses for the identical reason, and the same reason PaperSurface keeps its
  // clip one node in from the node that carries the elevation.
  const cap: ViewStyle = {
    width: CAP_WIDTH,
    height: CAP_HEIGHT,
    borderRadius: radius.sm,
    backgroundColor: lipColor, // the well the face sits in — never a transparent gap
    borderBottomWidth: lipWidth,
    borderBottomColor: lipColor,
    alignItems: 'center',
    justifyContent: 'center',
    // The face travels down into the lip when `active` (or a momentary
    // press) collapses it — that's the "pressed into the tray" read.
    // `disabled` also collapses the lip, but it isn't pressed, just inert,
    // so its padding goes to the bottom instead: the glyph lands at the
    // exact same vertical spot as the raised state (0 + 0), not the active
    // state's sunken one (0 + LIP). Mirrors the disabled/loading-vs-pressed
    // split in Button.tsx's geometry.
    paddingTop: disabled ? 0 : LIP - lipWidth,
    paddingBottom: disabled ? LIP : 0,
    ...(disabled ? null : active ? elevation.pressed : lipWidth === LIP ? elevation.raised : elevation.pressed),
  };

  const face: ViewStyle = {
    flex: 1,
    alignSelf: 'stretch',
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  };

  const glyphColor = active ? colors.paper.cream : disabled ? colors.ink.faded : colors.ink.primary;

  // The label sits directly on the tray (`colors.board.dark`/`board.light`),
  // not on the cap — it needs a light tone to read there, not the dark-ink
  // tones that work on paper. `paper.stained` keeps the disabled caption
  // legible rather than vanishing into the board.
  const labelStyle: TextStyle = {
    fontFamily: typography.fontFamily.display,
    fontSize: typography.size.xs,
    letterSpacing: typography.letterSpacing.wide,
    color: disabled ? colors.paper.stained : colors.paper.cream,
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
      onPressIn={() => setPressing(true)}
      onPressOut={() => setPressing(false)}
      style={outer}
    >
      {/* This wrapper exists only so the badge positions off the cap's own
          box, not the whole (taller, label-including) Pressable. It isn't
          `overflow: hidden`, so the badge's overhang is never clipped — the
          defect this replaces: the badge used to be a child of `cap`, which
          clipped its top-right corner. */}
      <View>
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
        </View>
        {showBadge ? (
          <View testID={testID ? `${testID}-badge` : undefined} style={badge}>
            <Text allowFontScaling={false} style={badgeText}>
              {badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
      {/* Scales, but capped. The tray's height is `CHROME.tray`, a fixed term
          in the budget that guarantees the whole board fits with no scroll
          fallback, and this caption is the only thing in the tray that grows
          with Dynamic Type — `cap` is a fixed 38 and the badge is absolute.
          Uncapped it overflows the reservation around 2x and pushes the
          board's bottom row under the tray, which paints after it. */}
      <Text allowFontScaling maxFontSizeMultiplier={typography.maxChromeScale} style={labelStyle}>
        {label}
      </Text>
    </Pressable>
  );
}

export default ToolKey;
