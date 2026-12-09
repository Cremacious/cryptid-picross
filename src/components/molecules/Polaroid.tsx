import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  useReducedMotion,
  runOnJS,
} from 'react-native-reanimated';
import { colors, typography, spacing, radius, layout, motion, elevation } from '@/theme';
import { Grid } from '@/engine';

export interface PolaroidProps {
  grid: Grid;
  caption: string;
  animateIn?: boolean;
  onAnimationComplete?: () => void;
  size?: 'sm' | 'md' | 'lg';
  testID?: string;
}

const PIXEL: Record<NonNullable<PolaroidProps['size']>, number> = { sm: 6, md: 10, lg: 14 };

export function Polaroid({
  grid,
  caption,
  animateIn = true,
  onAnimationComplete,
  size = 'md',
  testID,
}: PolaroidProps) {
  const pixel = PIXEL[size];
  // The grid's own column count, not the caption, is what the picture window
  // should be sized from. Left unconstrained, the frame (which has no
  // explicit width of its own) shrink-wraps to whichever child is naturally
  // widest. For a long caption that's the caption's unwrapped single-line
  // width, not the grid's — and giving the caption `width: '100%'` does NOT
  // fix that on its own: a percentage resolving against a still-indefinite
  // parent width falls back to `auto` per the flexbox spec, which (combined
  // with `numberOfLines`'s implied `white-space: nowrap`) is the caption's
  // *full* unwrapped width again, not a smaller one. The frame then grows to
  // match the caption, and the grid — left-aligned by default inside that
  // now-oversized frame — hugs the frame's left edge while bare matting
  // opens up on the right (the reported "overflow"). So the frame needs an
  // *explicit* width computed from the grid, not an auto one: that gives the
  // caption's percentage something definite to resolve against, which is
  // what actually makes it take its width from the frame instead of the
  // other way around.
  const cols = grid[0]?.length ?? 0;
  const artWidth = cols * pixel;
  // Frame's total width: the art box's content width plus its own padding,
  // plus the frame's own padding around that.
  const frameWidth = artWidth + spacing.xs * 2 + spacing.sm * 2;
  const reduced = useReducedMotion();
  const active = animateIn && !reduced;

  const translateY = useSharedValue(active ? -300 : 0);
  const rotate = useSharedValue(active ? -15 : -2);
  const scale = useSharedValue(active ? 1.4 : 1);
  const opacity = useSharedValue(active ? 0 : 1);

  useEffect(() => {
    if (active) {
      opacity.value = withTiming(1, { duration: motion.duration.fast });
      translateY.value = withSpring(0, motion.spring.polaroid);
      rotate.value = withSpring(-2, motion.spring.polaroid);
      scale.value = withSpring(1, motion.spring.polaroid, (finished) => {
        if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
      });
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    // Outer/inner split (same reasoning as ToolKey.tsx's cap/face, and the
    // one PaperSurface now makes internally): RN maps `overflow: 'hidden'` to
    // iOS `clipsToBounds`, which clips a layer's own cast shadow. The polaroid
    // needs both — a clip (to guard against a caption that can't wrap, e.g.
    // one long unbreakable token) and a cast shadow (it's paper resting on
    // the dark reveal backdrop) — so the shadow lives on this unclipped
    // outer node and the clip lives on the inner one. The polaroid is a flat
    // `paper.highlight` lip rather than one of the three materials, so it
    // builds its own box instead of delegating to PaperSurface.
    <Animated.View
      style={[
        {
          borderRadius: radius.xs,
          backgroundColor: colors.paper.highlight,
          alignSelf: 'center',
        },
        elevation.sheet,
        animStyle,
      ]}
    >
      <View
        testID={testID}
        style={{
          backgroundColor: colors.paper.highlight,
          padding: spacing.sm,
          paddingBottom: layout.polaroidBorderBottom,
          borderRadius: radius.xs,
          overflow: 'hidden',
          width: frameWidth,
          alignItems: 'center',
        }}
      >
        {/* Sized so the art box's CONTENT width is the grid's own width
            (cols * pixel) — see the `frameWidth` comment above, which already
            assumes exactly this. Yoga is border-box, so `width: artWidth`
            with `padding: spacing.xs` would give the content box
            `cols * pixel - 8` and the grid rows would bleed 4px past the
            cream matte on each side; the padding has to be added back into
            the width. Same border-box class of bug Task 12 fixed on the
            frame. `alignItems: 'center'` is belt-and-suspenders: with an
            explicit width this box is already exactly the art's size, but it
            keeps the grid centred rather than flex-start-hugging the left
            edge if that ever changes. */}
        <View
          testID={testID ? `${testID}-art` : undefined}
          style={{
            backgroundColor: colors.surface.ground,
            padding: spacing.xs,
            width: artWidth + spacing.xs * 2,
            alignItems: 'center',
          }}
        >
          {grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((cell, c) => (
                <View
                  key={c}
                  style={{ width: pixel, height: pixel, backgroundColor: cell === 1 ? colors.ink.primary : 'transparent' }}
                />
              ))}
            </View>
          ))}
        </View>
        <Text
          testID={testID ? `${testID}-caption` : undefined}
          numberOfLines={1}
          ellipsizeMode="tail"
          style={{
            // `width: '100%'` is the other half of the fix: a percentage
            // width is resolved from the frame's already-determined size
            // rather than contributing to it, so a long caption truncates
            // instead of forcing the frame (and the art box riding along
            // with it) wider than the grid. Caption sits on `paper.highlight`
            // (the frame's own background, the polaroid's white lip) —
            // ink.soft against it measures ~9.6:1, comfortably AAA.
            width: '100%',
            fontFamily: typography.fontFamily.ui,
            fontWeight: typography.weight.medium,
            fontSize: typography.size.sm,
            color: colors.ink.soft,
            textAlign: 'center',
            marginTop: spacing.sm,
          }}
        >
          {caption}
        </Text>
      </View>
    </Animated.View>
  );
}

export default Polaroid;
