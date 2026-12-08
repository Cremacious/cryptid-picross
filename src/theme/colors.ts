/**
 * colors.ts — the single source of truth for every color in the app.
 *
 * Rule (from COMPONENT_LIBRARY.md): never inline a color value anywhere.
 * If a color you need doesn't exist here, add it here first.
 *
 * Aesthetic: "aged notebook, quietly atmospheric." Warm paper backgrounds,
 * dark warm ink, muted oxblood accents. Saturated color is rationed, not
 * banned: besides the per-region tints (which live in src/content/regions/*.json,
 * not here), it enters through the `accent`, `field`, `tier`, `control` and
 * `feedback` groups below — Task 1 gave tiers and controls their own tokens so
 * they stopped borrowing a region's identity. Every one of those is a muted,
 * warm hue used on small areas and always paired with a label or a glyph.
 * See design/DESIGN_TOKENS.md for rationale + contrast data.
 */

/** Paper — background surfaces, light → dark tonal ramp. */
const paper = {
  highlight: '#FBF4E2', // lifted surfaces, page edges, top of a gradient
  cream: '#F1E8D3', // app background (the base note)
  aged: '#E4D7BA', // cards, secondary surfaces
  stained: '#D2C09B', // pressed/inset states, tea-stain areas
  shadow: '#B7A47C', // borders, deep grain, dashed dividers
} as const;

/** Ink — text and filled cells. Contrast ratios are vs paper.cream. */
const ink = {
  primary: '#2B241B', // body text, filled cells — 11.2:1 (AAA)
  soft: '#4A3D2C', // secondary text — 7.4:1 (AAA)
  faded: '#7A6849', // tertiary/captions — 3.9:1 (large text only, ≥14pt bold / ≥18pt)
  deep: '#171209', // near-black ink; the button lip undercoat beneath ink.primary
} as const;

/** Accents — used sparingly. Restraint here is what reads as "professional." */
const accent = {
  stampRed: '#9B3B2E', // stamps, Expert tier, destructive actions (muted oxblood)
  stampRedDeep: '#69281F', // darkened stampRed; the danger button's lip undercoat
  candleGlow: '#C98A3C', // "new best", unlock glow, subtle highlights
} as const;

/**
 * Field accents. These hues came from the original region palette, but region
 * identity now lives in src/content/regions/*.json — nothing here is named after
 * a region, because the theme must not drift from the content again.
 */
const field = {
  moss: '#5D6B4E', // solved marks, "on" controls, Easy tier
  rust: '#8A5A3B', // Hard tier. Matches appalachia.json exactly.
} as const;

/** Difficulty tiers. Always paired with a text label, never colour alone. */
const tier = {
  Easy: field.moss,
  Medium: paper.shadow,
  Hard: field.rust,
  Expert: accent.stampRed,
} as const;

/** Control accents — switch tracks and other on/off chrome. */
const control = { on: field.moss } as const;

/** Feedback / semantic. */
const feedback = {
  wrong: accent.stampRed, // wrong cell (Cozy mode). Always paired with shake + sound.
  success: field.moss, // solved tint on cards
  warning: accent.stampRed,
} as const;

/** Puzzle cell surfaces. */
const cell = {
  empty: '#FFFBF2', // surface.card — Modern Case File: flat white-cream cells
  emptyBorder: '#DCD0B4', // soft hairline grid; the 5-cell rules stay ink.faded
  filled: ink.primary,
  filledHi: '#6B665F', // ink.primary lightened ~30% — the raised cell's lit top-left edge
  // No filledLo: ink.primary already sits at ~13% lightness, so a hue-faithful darkening
  // measures ~1.17-1.20:1 against `filled` — below what a 1px border can show even at the
  // largest cell size (56px). See PuzzleCell.tsx `edgeColorsFor` for the one-sided-bevel
  // decision this led to.
  marked: '#F4EEE1', // surface.ground — a marked cell recedes slightly
  markGlyph: accent.stampRed,
  wrong: accent.stampRed,
  rule: '#9C8A68', // the every-fifth-line rule and the board's outer edge
  crosshair: '#F8EBE3', // row + column under the finger (Overhaul 2)
  cursor: accent.stampRed, // ring on the touched cell
  cursorOnFilled: '#E8A38F', // the same ring where it sits on ink
} as const;

/** Clue chips (Overhaul 2). */
const clue = {
  text: ink.primary,
  done: '#C3B391', // a finished line's clue fades back
  activeBg: accent.stampRed, // the clue for the line under the finger
  activeText: '#FFFBF2',
  focusBg: '#F6E3DA', // a clue the tutorial / intro is pointing at
} as const;

/** Warm shadow — never a cold gray drop-shadow. Big part of the "cozy but polished" feel. */
const shadow = {
  color: '#8A7443',
  // The offset/opacity/radius recipes that use this colour live in
  // elevation.ts (`raised`, `sheet`, `tray`, `pressed`) — one definition each,
  // never re-typed at a call site.
} as const;

/** Dark pressed fibreboard — the tool tray. */
const board = { light: '#4E3E28', dark: '#2C2215' } as const;

/**
 * Modern Case File surfaces (Dec 2026 redesign). Flat fills replace the
 * paper gradients + grain: one ground, one card, one sunken well, and a
 * hairline. The palette is unchanged — these are the same warm creams,
 * just used as solid planes so the UI reads as a modern app, not a prop.
 */
const surface = {
  ground: '#F4EEE1', // app background
  card: '#FFFBF2', // cards, sheets, the board
  sunken: '#E9DFC9', // segmented-control wells, progress tracks
  track: '#ECE3CF', // progress-bar tracks
  hairline: 'rgba(43,36,27,0.10)', // 1px card / control borders
  scrim: 'rgba(43,36,27,0.6)', // modal backdrop
  minimap: 'rgba(255,251,242,0.94)', // zoomed board's overview card
  dot: '#DCCFB4', // inactive page dots
  night: '#211B14', // the reveal screen's dark ground
  nightCard: 'rgba(244,238,225,0.06)', // cards on the night ground
  nightHairline: 'rgba(244,238,225,0.14)',
  nightText: '#E8DFC8', // body text on night (12.9:1)
  nightMuted: '#A99A7C', // captions on night (6.4:1)
} as const;

export const colors = {
  clue,
  paper,
  ink,
  accent,
  field,
  control,
  tier,
  feedback,
  cell,
  shadow,
  board,
  surface,

  // Flat convenience aliases used widely across the specs:
  paperCream: paper.cream,
  paperAged: paper.aged,
  paperShadow: paper.shadow,
  inkPrimary: ink.primary,
  inkSoft: ink.soft,
  inkFaded: ink.faded,
  warningRed: accent.stampRed,
  candle: accent.candleGlow,
} as const;

export type Colors = typeof colors;
