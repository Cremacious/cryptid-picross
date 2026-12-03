import React from 'react';
import { View, Image, StyleProp, ViewStyle, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, material, MaterialName } from '@/theme';

export interface PaperSurfaceProps {
  children?: React.ReactNode;
  variant?: 'cream' | 'aged' | 'stained';
  /** Wins over `variant` when both are passed. Resolves to `'sheet'` when neither
   * `variant` nor `material` is given. */
  material?: MaterialName;
  elevated?: boolean;
  padding?: keyof typeof spacing;
  regionTint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const BASE: Record<NonNullable<PaperSurfaceProps['variant']>, string> = {
  cream: colors.paper.cream,
  aged: colors.paper.aged,
  stained: colors.paper.stained,
};

// The single warm-shadow recipe (DESIGN_TOKENS §1.7). Never a cold gray shadow.
const ELEVATION: ViewStyle = {
  shadowColor: colors.shadow.color,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.15,
  shadowRadius: 6,
  elevation: 3,
};

const GRAIN = require('../../../assets/images/grain.png');

export function PaperSurface({
  children,
  variant,
  material: materialProp,
  elevated = false,
  padding = 'md',
  regionTint,
  style,
  testID,
}: PaperSurfaceProps) {
  // `material` is additive and wins over the legacy `variant`/`elevated` props
  // when both are passed — it is the richer, Task-2-sourced description of the
  // same surface. When neither is passed, the surface defaults to the `sheet`
  // material (not the old `cream` variant default) — no current caller relies
  // on the fully-bare call, so this only changes behaviour for new call sites.
  // Passing `variant` on its own still reproduces its exact pre-Task-3 colours.
  const grad = materialProp
    ? material[materialProp].gradient
    : variant
      ? ([colors.paper.highlight, BASE[variant]] as const)
      : material.sheet.gradient;
  const lift = materialProp ? material[materialProp].elevation : elevated ? ELEVATION : undefined;

  return (
    <View testID={testID} style={[{ borderRadius: radius.md, overflow: 'hidden' }, lift, style]}>
      {/*
        `-gradient` is a thin, non-rendering-affecting wrapper around the real
        LinearGradient below. It exists so tests can read the exact colour
        array this component resolved: expo-linear-gradient's own `colors`
        prop is run through RN's processColor before reaching its native
        view, so querying the LinearGradient's host node directly yields
        processed integers, not the hex strings PaperSurface was given.
      */}
      <View
        testID={testID ? `${testID}-gradient` : undefined}
        {...({ colors: grad } as Record<string, unknown>)}
      >
        <LinearGradient colors={grad} style={{ padding: spacing[padding] }}>
          <View
            testID={testID ? `${testID}-grain` : undefined}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          >
            <Image source={GRAIN} resizeMode="repeat" style={StyleSheet.absoluteFill} />
          </View>
          {regionTint ? (
            <View
              testID="tint-overlay"
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: regionTint,
                opacity: 0.1,
              }}
            />
          ) : null}
          {children}
        </LinearGradient>
      </View>
    </View>
  );
}

export default PaperSurface;
