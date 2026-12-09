import React from 'react';
import { View, StyleProp, ViewStyle, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, material, elevation, MaterialName } from '@/theme';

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

// Modern Case File: surfaces are flat fills. The legacy variants map onto
// the three flat planes (card, ground, sunken) instead of paper gradients.
const BASE: Record<NonNullable<PaperSurfaceProps['variant']>, string> = {
  cream: colors.surface.card,
  aged: colors.surface.ground,
  stained: colors.surface.sunken,
};

/**
 * The corner radii the clip node has to copy off the outer node, so the
 * gradient is clipped to exactly the shape the shadow is cast from. Only the
 * shorthand and the four physical corners are forwarded — nothing in the app
 * uses the logical `start`/`end` variants, and silently dropping one would
 * show up as a single unclipped corner.
 */
function cornersOf(style: ViewStyle | undefined): ViewStyle {
  return {
    borderRadius: style?.borderRadius ?? radius.lg,
    borderTopLeftRadius: style?.borderTopLeftRadius,
    borderTopRightRadius: style?.borderTopRightRadius,
    borderBottomLeftRadius: style?.borderBottomLeftRadius,
    borderBottomRightRadius: style?.borderBottomRightRadius,
  };
}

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
      ? ([BASE[variant], BASE[variant]] as const)
      : material.sheet.gradient;
  const lift = materialProp
    ? material[materialProp].elevation
    : elevated
      ? elevation.raised
      : undefined;

  const flat = StyleSheet.flatten(style) as ViewStyle | undefined;

  return (
    // Outer node: radius, the material's lift, and the caller's style — and no
    // clip. React Native maps `overflow: 'hidden'` to iOS `clipsToBounds`,
    // which clips a layer's OWN cast shadow, so fusing the clip onto the node
    // that carries the elevation renders every shadowed surface shadowless on
    // device. The clip therefore lives one node in. The background is opaque
    // (the gradient's own first stop) because iOS derives the shadow's
    // silhouette from the layer's backing, not from its children.
    <View
      testID={testID}
      style={[
        {
          borderRadius: radius.lg,
          backgroundColor: grad[0],
          // Cards get a hairline edge so they separate from the ground without
          // leaning on the shadow; the full-bleed ground (kraft) does not.
          borderWidth: materialProp === 'kraft' ? 0 : 1,
          borderColor: colors.surface.hairline,
        },
        lift,
        style,
      ]}
    >
      <View
        style={[
          cornersOf(flat),
          {
            overflow: 'hidden',
            // Content-height by default — a card cut to its content. It fills
            // instead when the outer node has a definite height (a caller
            // passing `flex: 1`, or an explicit `height`), which is what lets
            // a full-bleed screen ground host a `flex: 1` child. With no free
            // space to distribute `flexGrow` is a no-op, so the ordinary
            // content-height case is unaffected.
            flexGrow: 1,
          },
        ]}
      >
        <LinearGradient
          testID={testID ? `${testID}-gradient` : undefined}
          colors={grad}
          style={{ padding: spacing[padding], flexGrow: 1 }}
        >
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
