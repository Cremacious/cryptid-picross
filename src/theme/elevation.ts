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
  /** Buttons and tool keys at rest: a real lip plus a soft cast shadow. */
  raised: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  } as ViewStyle,

  /** Paper sitting on the folder. */
  sheet: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 7,
  } as ViewStyle,

  /** The tool tray — heaviest object on screen. */
  tray: {
    shadowColor: warm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 9,
  } as ViewStyle,

  /** Pressed into its parent: no cast shadow at all. */
  pressed: {
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } as ViewStyle,
} as const;

export type Elevation = typeof elevation;
