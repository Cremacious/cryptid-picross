import { ViewStyle } from 'react-native';
import { colors } from './colors';
import { elevation } from './elevation';

/**
 * The four-material language. Every surface in the app is exactly one of these.
 * "Ink" is the fourth material but it is a colour, not a surface, so it lives in
 * colors.ts and has no entry here.
 */
export interface Material {
  gradient: readonly [string, string];
  elevation: ViewStyle;
}

export const material = {
  /** The folder the case lives in. Screen ground, tab bodies, header area. */
  kraft: {
    gradient: [colors.paper.stained, colors.paper.shadow],
    elevation: elevation.raised,
  },
  /** Cream paper, cut to its content. Board card, field entries, modals. */
  sheet: {
    gradient: [colors.paper.highlight, colors.paper.aged],
    elevation: elevation.sheet,
  },
  /** Dark pressed fibreboard. The tool tray. */
  board: {
    gradient: [colors.board.light, colors.board.dark],
    elevation: elevation.tray,
  },
} as const satisfies Record<string, Material>;

export const MATERIAL_NAMES = ['kraft', 'sheet', 'board'] as const;
export type MaterialName = (typeof MATERIAL_NAMES)[number];
