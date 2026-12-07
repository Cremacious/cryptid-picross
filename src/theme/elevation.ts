import { ViewStyle } from 'react-native';
import { colors } from './colors';

/**
 * Named elevation recipes. The rule from the design: nothing floats — every
 * surface either sits on another (a warm cast shadow) or is pressed into one
 * (an inset treatment). Shadows are always warm; a cold grey shadow is a defect.
 *
 * React Native has no inset box-shadow, so `pressed` is expressed as a dark
 * top border plus the absence of a cast shadow. Components that need a true
 * inset look layer a dark LinearGradient instead.
 */
const warm = colors.shadow.color;

export const elevation = {
  /** Small controls at rest: a barely-there warm lift. */
  raised: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 1,
  } as ViewStyle,

  /** Cards on the ground: soft and diffuse, never a hard drop. */
  sheet: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 3,
  } as ViewStyle,

  /** The tool bar — reads as one floating control. */
  tray: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 4,
  } as ViewStyle,

  /** Flat on its parent: no cast shadow at all. */
  pressed: {
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } as ViewStyle,
} as const;

export type Elevation = typeof elevation;
