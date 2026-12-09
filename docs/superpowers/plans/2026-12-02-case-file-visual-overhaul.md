# Case File Visual Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Picross: Cryptozoology the production values of a well-made object — dimensional surfaces, layered materials, state carried by depth — without changing its 1974 field-guide palette, typefaces, or tone.

**Architecture:** Two new pure-data theme modules (`elevation.ts`, `material.ts`) feed a set of rebuilt shared atoms (`PaperSurface`, `Button`, `ToolKey`, `DividerTab`, `Stamp`). The puzzle screen is then recomposed so the board card *is* the content and all chrome moves onto the kraft folder around it. Screens that are not hand-tuned inherit the lift automatically through the atoms.

**Tech Stack:** Expo SDK 57, React Native 0.86, TypeScript, `expo-linear-gradient`, `react-native-reanimated` 4, Zustand, Jest + `@testing-library/react-native`.

**Spec:** `docs/superpowers/specs/2026-12-02-case-file-visual-overhaul-design.md`
**Mockup:** `design/mockups/visual-direction/index.html` (revision 2 column is the target)

## Global Constraints

- **Never inline a colour.** Every colour comes from `src/theme/colors.ts`. If a value is missing, add it there first. This is an existing project rule from `setup_design/COMPONENT_LIBRARY.md`.
- **No new hues.** The palette is fixed. The only colour values that change in this plan are the two region tints in Task 8.
- **Warm shadows only.** `colors.shadow.color` is `#8A7443`. A cold grey drop shadow is a defect.
- **Radii stay small.** `radius.xs` 2 / `sm` 4 / `md` 8. This is paper, not glass. Do not reach for `radius.lg` or `full` on new surfaces.
- **Touch targets ≥ 44pt** (`layout.touchTarget`). Asserted in tests, not eyeballed.
- **Reduce motion is honoured.** Every animation checks `useReducedMotion()` from `react-native-reanimated` and collapses to an instant state change. Follow the existing pattern in `src/components/atoms/Stamp.tsx`.
- **`allowFontScaling={false}`** on display-font labels that live in fixed-size chrome (badges, stamps, tool labels); `allowFontScaling` left on for body prose.
- **The baseline is green and must stay green:** `npx tsc --noEmit` clean, `npm test` at 286 passing / 59 suites. Any task that reduces the passing count has broken something.
- **Region identity lives in `src/content/regions/*.json`**, not in `colors.ts`. Nothing in `src/theme` may name a region after Task 1.
- **Commit after every task.** Branch is `design/case-file-visual-overhaul`.

---

### Task 1: Untangle `colors.region` from tiers and controls

`colors.region` is stale — `british` and `outback` match no shipped region, and `appalachia` (`#9C5A3C`) has drifted from the content value (`#8A5A3B`). Three components read it for things that are not region identity. Give those their own tokens first, then delete the block.

**Files:**
- Modify: `src/theme/colors.ts`
- Modify: `src/components/molecules/TierBadge.tsx:13-18`
- Modify: `src/components/molecules/PuzzleCard.tsx:43,62`
- Modify: `src/components/molecules/ToggleRow.tsx:26`
- Test: `src/theme/__tests__/colors.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `colors.field.moss: string`, `colors.field.rust: string`, `colors.control.on: string`, `colors.feedback.success: string`, `colors.tier: Record<Tier, string>`. `colors.region`, `colors.pnwMoss` and `colors.appalachiaRust` no longer exist.

- [ ] **Step 1: Write the failing test**

Add to `src/theme/__tests__/colors.test.ts`:

```ts
describe('region identity does not live in the theme', () => {
  it('no longer exposes a region block or its aliases', () => {
    expect((colors as Record<string, unknown>).region).toBeUndefined();
    expect((colors as Record<string, unknown>).pnwMoss).toBeUndefined();
    expect((colors as Record<string, unknown>).appalachiaRust).toBeUndefined();
  });

  it('exposes field accents that tiers and controls build on', () => {
    expect(colors.field.moss).toBe('#5D6B4E');
    expect(colors.field.rust).toBe('#8A5A3B'); // matches appalachia.json, not the old drift
    expect(colors.control.on).toBe(colors.field.moss);
    expect(colors.feedback.success).toBe(colors.field.moss);
  });

  it('maps every difficulty tier to a token', () => {
    expect(colors.tier.Easy).toBe(colors.field.moss);
    expect(colors.tier.Medium).toBe(colors.paper.shadow);
    expect(colors.tier.Hard).toBe(colors.field.rust);
    expect(colors.tier.Expert).toBe(colors.accent.stampRed);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/theme/__tests__/colors.test.ts`
Expected: FAIL — `colors.field` is undefined, and `colors.region` is still defined.

- [ ] **Step 3: Rewrite the colour groups**

In `src/theme/colors.ts`, **delete** the `region` const and the `pnwMoss` / `appalachiaRust` aliases from the exported object, and replace with:

```ts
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
```

Update `feedback` to `success: field.moss`, and add `field` and `control` to the exported `colors` object.

- [ ] **Step 4: Update the three consumers**

`TierBadge.tsx` — replace the local `TIER_BG` map with the token:

```ts
const TIER_BG: Record<Tier, string> = colors.tier;
```

`PuzzleCard.tsx` — both `colors.region.pnw` references become `colors.feedback.success` (this is the solved state, not a region).

`ToggleRow.tsx` — `trackColor={{ true: colors.control.on, false: colors.paper.shadow }}`.

- [ ] **Step 5: Run the full suite**

Run: `npx tsc --noEmit && npm test`
Expected: tsc clean; 59 suites pass. `TierBadge` and `PuzzleCard` tests must still pass unchanged — the rendered colours are identical except Hard, which moves from `#9C5A3C` to `#8A5A3B`. If a test asserts the old hex, update it and note why in the commit.

- [ ] **Step 6: Commit**

```bash
git add src/theme/colors.ts src/components/molecules src/theme/__tests__/colors.test.ts
git commit -m "refactor(theme): give tiers and controls their own tokens, drop colors.region

british and outback matched no shipped region, and appalachia had drifted
from the content value. Region identity belongs to the region JSON."
```

---

### Task 2: Elevation and material tokens

Pure data. No rendering, so these are the cheapest things in the plan to get right and the most expensive to get wrong later.

**Files:**
- Create: `src/theme/elevation.ts`
- Create: `src/theme/material.ts`
- Modify: `src/theme/index.ts`
- Test: `src/theme/__tests__/elevation.test.ts`, `src/theme/__tests__/material.test.ts`

**Interfaces:**
- Consumes: `colors` from Task 1.
- Produces:
  - `elevation.raised: ViewStyle`, `elevation.sheet: ViewStyle`, `elevation.tray: ViewStyle`, `elevation.pressed: ViewStyle`
  - `material.kraft`, `material.sheet`, `material.board`: each `{ gradient: readonly [string, string]; elevation: ViewStyle }`
  - `MaterialName = 'kraft' | 'sheet' | 'board'`

- [ ] **Step 1: Write the failing tests**

`src/theme/__tests__/elevation.test.ts`:

```ts
import { elevation } from '@/theme';

describe('elevation', () => {
  it('uses the warm shadow colour everywhere, never a cold grey', () => {
    for (const [name, style] of Object.entries(elevation)) {
      if (style.shadowColor === undefined) continue;
      expect([name, style.shadowColor]).toEqual([name, '#8A7443']);
    }
  });

  it('gives raised surfaces a downward offset and real radius', () => {
    expect(elevation.raised.shadowOffset).toEqual({ width: 0, height: 3 });
    expect(elevation.raised.shadowRadius).toBeGreaterThan(0);
  });

  it('distinguishes sheet from tray by shadow depth', () => {
    expect(elevation.tray.shadowRadius).toBeGreaterThan(elevation.sheet.shadowRadius as number);
  });
});
```

`src/theme/__tests__/material.test.ts`:

```ts
import { material, MATERIAL_NAMES } from '@/theme';

describe('material', () => {
  // The spec names four materials; ink is the fourth but it is a colour, not a
  // surface, so it lives in colors.ts and has no entry here.
  it('defines the three surface materials', () => {
    expect(MATERIAL_NAMES).toEqual(['kraft', 'sheet', 'board']);
  });

  it('gives every material a two-stop gradient and an elevation', () => {
    for (const name of MATERIAL_NAMES) {
      expect(material[name].gradient).toHaveLength(2);
      expect(material[name].elevation).toBeDefined();
    }
  });

  it('keeps board dark enough to carry cream keys', () => {
    const [top] = material.board.gradient;
    const lum = parseInt(top.slice(1, 3), 16) + parseInt(top.slice(3, 5), 16) + parseInt(top.slice(5, 7), 16);
    expect(lum).toBeLessThan(300); // 3 x 100 — comfortably dark
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/theme/__tests__/elevation.test.ts src/theme/__tests__/material.test.ts`
Expected: FAIL — module not found / `elevation` is not exported.

- [ ] **Step 3: Write `src/theme/elevation.ts`**

```ts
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
```

- [ ] **Step 4: Write `src/theme/material.ts`**

```ts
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
    gradient: ['#4E3E28', '#2C2215'],
    elevation: elevation.tray,
  },
} as const satisfies Record<string, Material>;

export const MATERIAL_NAMES = ['kraft', 'sheet', 'board'] as const;
export type MaterialName = (typeof MATERIAL_NAMES)[number];
```

Note: the two board hexes are the only literals outside `colors.ts` in this plan. Add them to `colors.ts` as `colors.board.light` / `colors.board.dark` and reference them here instead, to keep the project rule intact.

- [ ] **Step 5: Export from the barrel**

In `src/theme/index.ts`:

```ts
export { elevation } from './elevation';
export type { Elevation } from './elevation';
export { material, MATERIAL_NAMES } from './material';
export type { Material, MaterialName } from './material';
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx jest src/theme/__tests__/ && npx tsc --noEmit`
Expected: PASS, tsc clean.

- [ ] **Step 7: Commit**

```bash
git add src/theme
git commit -m "feat(theme): elevation recipes and the four-material language"
```

---

### Task 3: `PaperSurface` renders materials

`PaperSurface` currently takes a `variant` of three paper tones and one boolean `elevated`. Give it a `material` prop so it can also render kraft and board, and make it the single owner of grain.

**Files:**
- Modify: `src/components/atoms/PaperSurface.tsx`
- Test: `src/components/atoms/__tests__/PaperSurface.test.tsx`

**Interfaces:**
- Consumes: `material`, `MaterialName`, `elevation` from Task 2.
- Produces: `PaperSurfaceProps` gains `material?: MaterialName` (default `'sheet'`). The existing `variant`, `elevated`, `padding`, `regionTint`, `style`, `testID` props keep working unchanged.

- [ ] **Step 1: Write the failing test**

Append to `src/components/atoms/__tests__/PaperSurface.test.tsx`:

```ts
import { material } from '@/theme';

describe('PaperSurface materials', () => {
  it('defaults to the sheet material', () => {
    render(<PaperSurface testID="s" />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual([...material.sheet.gradient]);
  });

  it('renders the board material when asked', () => {
    render(<PaperSurface testID="s" material="board" />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual([...material.board.gradient]);
  });

  it('carries the material elevation without needing the elevated flag', () => {
    render(<PaperSurface testID="s" material="board" />);
    const style = screen.getByTestId('s').props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.flat()) : style;
    expect(flat.shadowColor).toBe('#8A7443');
    expect(flat.shadowRadius).toBe(material.board.elevation.shadowRadius);
  });

  it('still honours the legacy variant prop', () => {
    render(<PaperSurface testID="s" variant="aged" />);
    expect(screen.getByTestId('s-gradient')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/atoms/__tests__/PaperSurface.test.tsx`
Expected: FAIL — no testID `s-gradient`, and `material` is not a prop.

- [ ] **Step 3: Implement**

In `PaperSurface.tsx`: add `material?: MaterialName` to the props, give the `LinearGradient` a `testID={`${testID}-gradient`}`, and resolve colours as:

```ts
const grad = materialProp
  ? material[materialProp].gradient
  : ([colors.paper.highlight, BASE[variant]] as const);
const lift = materialProp ? material[materialProp].elevation : (elevated ? ELEVATION : undefined);
```

Apply `lift` on the outer `View` in place of the current `elevated && ELEVATION`. When both `material` and `variant` are passed, `material` wins — document that in a comment.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx jest src/components/atoms/__tests__/PaperSurface.test.tsx && npm test`
Expected: PASS, and the full suite still green.

- [ ] **Step 5: Generate the grain asset**

The spec makes `PaperSurface` the only component that knows what grain is, but no grain asset
exists yet — `PaperSurface.tsx` carries the comment "grain PNG is a later asset". This is
that later. `pngjs` is already a devDependency, so no new install.

Create `scripts/make-grain.ts`:

```ts
import { PNG } from 'pngjs';
import { createWriteStream } from 'node:fs';

/**
 * A 128x128 tiling monochrome noise tile. Deterministic (seeded LCG) so the
 * asset is reproducible and a rebuild produces no spurious diff.
 */
const SIZE = 128;
let seed = 0x5f3a9b21;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 0xffffffff);

const png = new PNG({ width: SIZE, height: SIZE });
for (let i = 0; i < SIZE * SIZE; i += 1) {
  const v = Math.round(rand() * 255);
  const o = i * 4;
  png.data[o] = png.data[o + 1] = png.data[o + 2] = v;
  png.data[o + 3] = 26; // ~10% — grain should be felt, not seen
}
png.pack().pipe(createWriteStream('assets/images/grain.png'));
```

Run it once: `npx tsx scripts/make-grain.ts`
Add `"make-grain": "tsx scripts/make-grain.ts"` to `package.json` scripts so it is reproducible.

- [ ] **Step 6: Render grain inside PaperSurface**

Inside the `LinearGradient`, above `children`, add an absolutely positioned `Image` with
`source={require('../../../assets/images/grain.png')}`, `resizeMode="repeat"`,
`pointerEvents="none"`, `testID={`${testID}-grain`}`. Nothing outside `PaperSurface` imports
that asset — that is the boundary the spec asks for.

Add a test:

```ts
it('lays grain over every material, and only PaperSurface owns it', () => {
  render(<PaperSurface testID="s" material="kraft" />);
  expect(screen.getByTestId('s-grain')).toBeTruthy();
});
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx jest src/components/atoms/__tests__/PaperSurface.test.tsx && npm test`
Expected: PASS, full suite green.

- [ ] **Step 8: Commit**

```bash
git add src/components/atoms/PaperSurface.tsx src/components/atoms/__tests__/PaperSurface.test.tsx scripts/make-grain.ts assets/images/grain.png package.json
git commit -m "feat(ui): PaperSurface renders kraft, sheet and board materials, with grain"
```

---

### Task 4: `Button` gets a real lip

Today the button is a flat fill with a 2px border, and press feedback is a scale transform. Give it a face gradient and a bottom lip, and make the press collapse the lip — the thing that makes a button feel like an object.

**Files:**
- Modify: `src/components/atoms/Button.tsx`
- Test: `src/components/atoms/__tests__/Button.test.tsx`

**Interfaces:**
- Consumes: `material`, `elevation`.
- Produces: `ButtonProps` unchanged — `label`, `onPress`, `variant` (`'primary' | 'secondary' | 'danger'`), `size` (`'sm' | 'md' | 'lg'`), `disabled`, `loading`, `fullWidth`, `accessibilityLabel`, `accessibilityHint`, `testID`. No call site changes.

- [ ] **Step 1: Write the failing test**

```ts
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Button } from '@/components/atoms';
import { layout } from '@/theme';

const flat = (node: { props: { style: unknown } }) => {
  const s = node.props.style;
  return Array.isArray(s) ? Object.assign({}, ...(s as object[]).flat()) : (s as Record<string, unknown>);
};

describe('Button depth', () => {
  it('carries a bottom lip at rest', () => {
    render(<Button label="Continue" onPress={() => {}} testID="b" />);
    expect(flat(screen.getByTestId('b')).borderBottomWidth).toBe(4);
  });

  it('collapses the lip while pressed, so the face travels down', () => {
    render(<Button label="Continue" onPress={() => {}} testID="b" />);
    fireEvent(screen.getByTestId('b'), 'pressIn');
    expect(flat(screen.getByTestId('b')).borderBottomWidth).toBe(1);
  });

  it('renders a disabled button flat, with no lip to promise a press', () => {
    render(<Button label="Continue" onPress={() => {}} disabled testID="b" />);
    expect(flat(screen.getByTestId('b')).borderBottomWidth).toBe(0);
  });

  it('never drops below the touch target floor', () => {
    render(<Button label="x" onPress={() => {}} size="sm" testID="b" />);
    expect(flat(screen.getByTestId('b')).minHeight).toBeGreaterThanOrEqual(layout.touchTarget);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/atoms/__tests__/Button.test.tsx -t 'Button depth'`
Expected: FAIL — `borderBottomWidth` is `2` (the uniform `border.thick`), not `4`.

- [ ] **Step 3: Implement**

Replace the flat `container` style. Keep `minHeight: Math.max(HEIGHT[size], layout.touchTarget)`. Add a `pressed` state via `useState`, set from `onPressIn` / `onPressOut`, and derive:

```ts
const LIP = 4;
const lipWidth = disabled || loading ? 0 : pressed ? 1 : LIP;
```

Give the container `borderBottomWidth: lipWidth`, `borderBottomColor: p.lip`, `paddingTop: LIP - lipWidth` (so the face travels down instead of the button changing height), and the `elevation.raised` shadow when `lipWidth === LIP`. Wrap the label in a `LinearGradient` using the variant's face colours. Extend `palette()` with a `lip` entry per variant — primary `colors.ink.primary` face over a `#171209`-class lip added to `colors.ts`; secondary and danger keep their outline treatment with a lip in `colors.paper.shadow` and a darkened stamp red respectively.

Keep the existing scale animation and `useReducedMotion` guard — the lip is additive, not a replacement.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/atoms/__tests__/Button.test.tsx && npm test`
Expected: PASS, full suite green.

- [ ] **Step 5: Verify in the browser**

Start the web server and look at the home screen's three buttons.

```bash
npx expo start --web --port 8081
```

Expected: buttons read as pressable objects with a visible bottom edge; pressing collapses the edge without the button jumping.

- [ ] **Step 6: Commit**

```bash
git add src/components/atoms/Button.tsx src/components/atoms/__tests__/Button.test.tsx src/theme/colors.ts
git commit -m "feat(ui): buttons get a bottom lip that collapses on press"
```

---

### Task 5: `ToolKey` atom

The toolbar's active tool is currently a dark fill — the same treatment a disabled control gets. Replace it with a key that is pressed *into* the tray when active and raised when not, so state reads from depth.

**Files:**
- Create: `src/components/atoms/ToolKey.tsx`
- Modify: `src/components/atoms/index.ts`
- Test: `src/components/atoms/__tests__/ToolKey.test.tsx`

**Interfaces:**
- Consumes: `material`, `elevation`, `colors`, `typography`, `layout`; `IconName` and `ICON_GLYPH` from `src/components/atoms/icons.ts`.
- Produces:

```ts
export interface ToolKeyProps {
  icon: IconName;
  label: string;            // typed caption under the key, e.g. "FILL"
  onPress: () => void;
  active?: boolean;         // pressed into the tray
  disabled?: boolean;       // flat, lipless, legible — not just faded
  badgeCount?: number;      // hidden entirely when 0 or undefined
  accessibilityLabel: string;
  testID?: string;
}
```

- [ ] **Step 1: Write the failing test**

```ts
import { render, screen } from '@testing-library/react-native';
import { ToolKey } from '@/components/atoms';
import { layout } from '@/theme';

const flat = (node: { props: { style: unknown } }) => {
  const s = node.props.style;
  return Array.isArray(s) ? Object.assign({}, ...(s as object[]).flat()) : (s as Record<string, unknown>);
};

describe('ToolKey', () => {
  it('clears the touch target floor', () => {
    render(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} testID="k" />);
    const s = flat(screen.getByTestId('k'));
    expect(s.minWidth).toBeGreaterThanOrEqual(layout.touchTarget);
    expect(s.minHeight).toBeGreaterThanOrEqual(layout.touchTarget);
  });

  it('is raised when inactive and pressed in when active', () => {
    const { rerender } = render(
      <ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} testID="k" />,
    );
    expect(flat(screen.getByTestId('k-cap')).borderBottomWidth).toBeGreaterThan(0);

    rerender(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} active testID="k" />);
    expect(flat(screen.getByTestId('k-cap')).borderBottomWidth).toBe(0);
  });

  it('reports active state to assistive tech, not just visually', () => {
    render(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} active testID="k" />);
    expect(screen.getByTestId('k').props.accessibilityState.selected).toBe(true);
  });

  it('hides the badge entirely at zero rather than showing "0"', () => {
    render(<ToolKey icon="hint" label="HINT" accessibilityLabel="Hint" onPress={() => {}} badgeCount={0} testID="k" />);
    expect(screen.queryByTestId('k-badge')).toBeNull();
  });

  it('shows the badge when there are hints left', () => {
    render(<ToolKey icon="hint" label="HINT" accessibilityLabel="Hint" onPress={() => {}} badgeCount={3} testID="k" />);
    expect(screen.getByTestId('k-badge')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/atoms/__tests__/ToolKey.test.tsx`
Expected: FAIL — `ToolKey` is not exported from `@/components/atoms`.

- [ ] **Step 3: Implement**

Structure: an outer `Pressable` (`testID`) containing a cap `View` (`testID="${testID}-cap"`) and a `Text` label beneath. The cap uses a `LinearGradient` of `material.sheet.gradient` when raised, with `borderBottomWidth: 3` and `elevation.raised`. When `active`, drop to `borderBottomWidth: 0`, `elevation.pressed`, and a dark gradient from `colors.board`, with the glyph in `colors.paper.cream`. When `disabled`, `borderBottomWidth: 0` with a flat `colors.paper.stained` face and `colors.ink.faded` glyph — legible, not a near-invisible grey, per the same reasoning as Puzzle Ops' `lockedBtn`.

Set `accessibilityRole="button"` and `accessibilityState={{ selected: active, disabled }}`. Badge renders only when `badgeCount != null && badgeCount > 0`.

Fire `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` on press, matching `IconButton`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/atoms/__tests__/ToolKey.test.tsx && npx tsc --noEmit`
Expected: PASS, tsc clean.

- [ ] **Step 5: Commit**

```bash
git add src/components/atoms/ToolKey.tsx src/components/atoms/index.ts src/components/atoms/__tests__/ToolKey.test.tsx
git commit -m "feat(ui): ToolKey carries active state in depth, not colour"
```

---

### Task 6: `DividerTab` molecule

**Files:**
- Create: `src/components/molecules/DividerTab.tsx`
- Modify: `src/components/molecules/index.ts`
- Test: `src/components/molecules/__tests__/DividerTab.test.tsx`

**Interfaces:**
- Consumes: `material`, `colors`, `typography`, `spacing`, `radius`.
- Produces:

```ts
export interface DividerTabProps {
  regionName: string;   // "PACIFIC NORTHWEST"
  tint: string;         // the region's own tint, read from region JSON by the caller
  index: number;        // 1-based position of this puzzle in the region
  total: number;        // puzzles in the region
  testID?: string;
}
```

**Deliberate deviation from the spec.** The spec's "Units & boundaries" section says
`DividerTab` "takes a region id and resolves its own tint". It does not: the caller passes
`tint`. Resolving it internally would make a presentational molecule import `@/content`,
which couples a UI atom to the catalogue and makes it untestable without loading 300 puzzles.
The caller already has the `Region` record in hand (Task 11), so passing the tint costs
nothing.

- [ ] **Step 1: Write the failing test**

```ts
import { render, screen } from '@testing-library/react-native';
import { DividerTab } from '@/components/molecules';

describe('DividerTab', () => {
  it('shows the region name and the position within it', () => {
    render(<DividerTab regionName="PACIFIC NORTHWEST" tint="#5D6B4E" index={28} total={60} testID="tab" />);
    expect(screen.getByText('PACIFIC NORTHWEST')).toBeTruthy();
    expect(screen.getByText('FILE 028 / 060')).toBeTruthy();
  });

  it('paints the spine in the region tint', () => {
    render(<DividerTab regionName="APPALACHIA" tint="#8A5A3B" index={1} total={60} testID="tab" />);
    const s = screen.getByTestId('tab-spine').props.style;
    const f = Array.isArray(s) ? Object.assign({}, ...s.flat()) : s;
    expect(f.backgroundColor).toBe('#8A5A3B');
  });

  it('zero-pads both numbers so the label does not reflow between puzzles', () => {
    render(<DividerTab regionName="X" tint="#5D6B4E" index={7} total={60} testID="tab" />);
    expect(screen.getByText('FILE 007 / 060')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/molecules/__tests__/DividerTab.test.tsx`
Expected: FAIL — `DividerTab` is not exported.

- [ ] **Step 3: Implement**

A row `View` with `borderTopLeftRadius`/`borderTopRightRadius` of `radius.sm` and `overflow: 'hidden'`, containing:
1. the spine — a `View` of width 8, `backgroundColor: tint`, `testID="${testID}-spine"`;
2. a sticker — a `PaperSurface` with `material="sheet"` and `padding="xs"`, holding the region name in `typography.fontFamily.display` at `typography.size.xs` with `letterSpacing.wider`, and the counter in body font at 8pt in `colors.ink.faded`.

The tab body itself is `material="kraft"`. Pad numbers with `String(n).padStart(3, '0')`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/molecules/__tests__/DividerTab.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/molecules/DividerTab.tsx src/components/molecules/index.ts src/components/molecules/__tests__/DividerTab.test.tsx
git commit -m "feat(ui): DividerTab — kraft body, region spine, typed sticker"
```

---

### Task 7: The stamp carries the win

**Files:**
- Modify: `src/components/atoms/Stamp.tsx`
- Test: `src/components/atoms/__tests__/Stamp.test.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: `StampProps` gains `state?: 'unverified' | 'confirmed'`. When `state` is supplied, `Stamp` owns its own text and ignores `text`; when it is absent, the existing `text` behaviour is unchanged so current call sites keep working.

- [ ] **Step 1: Write the failing test**

```ts
import { render, screen } from '@testing-library/react-native';
import { Stamp } from '@/components/atoms';

describe('Stamp states', () => {
  it('reads UNVERIFIED while the puzzle is unsolved', () => {
    render(<Stamp state="unverified" testID="s" />);
    expect(screen.getByText('UNVERIFIED')).toBeTruthy();
  });

  it('flips to SIGHTING CONFIRMED when solved', () => {
    const { rerender } = render(<Stamp state="unverified" testID="s" />);
    rerender(<Stamp state="confirmed" testID="s" />);
    expect(screen.getByText('SIGHTING CONFIRMED')).toBeTruthy();
    expect(screen.queryByText('UNVERIFIED')).toBeNull();
  });

  it('still honours an explicit text prop for existing call sites', () => {
    render(<Stamp text="SOLVED" testID="s" />);
    expect(screen.getByText('SOLVED')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/atoms/__tests__/Stamp.test.tsx -t 'Stamp states'`
Expected: FAIL — `state` is not a prop; `text` is currently required.

- [ ] **Step 3: Implement**

Make `text` optional. Add:

```ts
const STATE_TEXT = { unverified: 'UNVERIFIED', confirmed: 'SIGHTING CONFIRMED' } as const;
```

Resolve `const label = state ? STATE_TEXT[state] : (text ?? '');`. When `state` transitions to `'confirmed'`, run the existing `withSequence` slam (scale 3 → 0.9 → 1) regardless of `animateIn`, guarded by `useReducedMotion()`. Drive it from a `useEffect` on `state`. `unverified` renders at reduced opacity (0.66) so it reads as set dressing; `confirmed` renders at full opacity.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/atoms/__tests__/Stamp.test.tsx && npm test`
Expected: PASS, full suite green.

- [ ] **Step 5: Commit**

```bash
git add src/components/atoms/Stamp.tsx src/components/atoms/__tests__/Stamp.test.tsx
git commit -m "feat(ui): the stamp flips to SIGHTING CONFIRMED on the win"
```

---

### Task 8: Retune the two blues, and guard the palette

Great Lakes `#3E5C6B` and Atlantic `#4A5A74` are ~8° of hue apart and will not separate as an 8px tab spine.

**Files:**
- Modify: `src/content/regions/greatlakes.json` (`tint`)
- Modify: `src/content/regions/atlantic.json` (`tint`)
- Test: `src/content/__tests__/regionTints.test.ts` (create)

**Interfaces:**
- Consumes: the region JSON loader already used by `src/content`.
- Produces: no API change. Great Lakes becomes `#3E6E7E`, Atlantic becomes `#3A4766`.

- [ ] **Step 1: Write the failing test**

```ts
import { sampleRegions } from '@/content/sampleRegions';

const REGIONS = sampleRegions;

/** Minimum hue separation, in degrees, for two region spines to be told apart
 *  at 8px. Puzzle Ops settled on 26 for its sector palette after hitting the
 *  same problem; this is that number. */
const MIN_HUE_SEPARATION = 26;

function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function separation(a: number, b: number): number {
  const raw = Math.abs(a - b);
  return Math.min(raw, 360 - raw);
}

describe('region tints', () => {
  it('gives every region its own tint', () => {
    const tints = REGIONS.map((r) => r.tint);
    expect(new Set(tints).size).toBe(tints.length);
  });

  it('separates every pair enough to read at 8px', () => {
    const tooClose: string[] = [];
    for (let i = 0; i < REGIONS.length; i += 1) {
      for (let j = i + 1; j < REGIONS.length; j += 1) {
        const s = separation(hue(REGIONS[i].tint), hue(REGIONS[j].tint));
        if (s < MIN_HUE_SEPARATION) tooClose.push(`${REGIONS[i].id}/${REGIONS[j].id} = ${s.toFixed(1)}deg`);
      }
    }
    expect(tooClose).toEqual([]);
  });
});
```

There is no `src/content/index.ts`; `sampleRegions` from `src/content/sampleRegions.ts` is the
real export, and each `Region` carries `id`, `name`, `tint`, `isFree`, `puzzles` and
`totalPuzzles`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/content/__tests__/regionTints.test.ts`
Expected: FAIL, naming `greatlakes/atlantic` as too close.

- [ ] **Step 3: Retune the two tints**

`src/content/regions/greatlakes.json`: `"tint": "#3E6E7E"` (colder, lake-water steel)
`src/content/regions/atlantic.json`: `"tint": "#3A4766"` (deeper, colder navy)

If the content pipeline regenerates these files from a manifest, change the manifest instead and re-run `npm run build-regions` — check `src/content/pipeline/` before editing JSON by hand, or the change will be overwritten on the next build.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx jest src/content/__tests__/regionTints.test.ts && npm test`
Expected: PASS, full suite green.

- [ ] **Step 5: Verify in the browser**

Open `/regions` on the web build and confirm the five swatches read as five distinct colours, not three plus two near-twins.

- [ ] **Step 6: Commit**

```bash
git add src/content src/content/__tests__/regionTints.test.ts
git commit -m "fix(content): separate the Great Lakes and Atlantic tints

Both were muted blues ~8deg apart and would be indistinguishable as an 8px
tab spine. Test guards the whole palette so a sixth region cannot silently
reintroduce the collision."
```

---

### Task 9: Compose `CHROME_HEIGHT` instead of guessing it

This is the highest-risk task in the plan. `computeGridLayout` subtracts a hardcoded 300px from the window height and gives the remainder to the board. Task 11 changes every piece of chrome that number stands for; if this is not fixed first, the board is silently mis-sized on every device, with no scroll fallback to make the failure visible.

**Files:**
- Modify: `src/components/organisms/gridSizing.ts`
- Test: `src/components/organisms/__tests__/gridSizing.test.ts`

**Interfaces:**
- Consumes: `layout` from `@/theme`.
- Produces: `CHROME` — a named breakdown exported for testing — and `computeGridLayout` keeping its existing signature and `GridLayout` return type so `PuzzleGrid` needs no change in this task.

- [ ] **Step 1: Write the failing test**

```ts
import { computeGridLayout, CHROME } from '../gridSizing';
import { layout } from '@/theme';

describe('chrome accounting', () => {
  it('builds the reserved height from named parts, not a magic number', () => {
    const sum = CHROME.tab + CHROME.header + CHROME.status + CHROME.tray + CHROME.padding;
    expect(CHROME.total).toBe(sum);
  });

  it('reserves enough for a tray that clears the touch target', () => {
    expect(CHROME.tray).toBeGreaterThanOrEqual(layout.touchTarget);
  });

  it('fits a 25x25 board on a small phone without going under the cell floor', () => {
    const l = computeGridLayout({
      windowWidth: 375, windowHeight: 667, rows: 25, cols: 25, maxRowClue: 7, maxColClue: 7,
    });
    const boardH = l.cellSize * 25 + l.colGutter;
    expect(boardH).toBeLessThanOrEqual(667 - CHROME.total);
    expect(l.cellSize).toBeGreaterThanOrEqual(9);
  });

  it('does not blow a 5x5 board up past the cell ceiling', () => {
    const l = computeGridLayout({
      windowWidth: 430, windowHeight: 932, rows: 5, cols: 5, maxRowClue: 2, maxColClue: 2,
    });
    expect(l.cellSize).toBeLessThanOrEqual(layout.gridCellMax);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/organisms/__tests__/gridSizing.test.ts`
Expected: FAIL — `CHROME` is not exported.

- [ ] **Step 3: Implement**

Replace the magic constant:

```ts
/**
 * Height reserved from the window for everything that is not the board. These
 * are the real Case File chrome parts — change a tray height here and the board
 * resizes with it, instead of silently overflowing a 300px guess.
 */
export const CHROME = {
  tab: 34,       // DividerTab
  header: 52,    // back button + title/subtitle + tier badge
  status: 30,    // the typed LIVES / ELAPSED line
  tray: 88,      // ToolKey caps (>= touchTarget) + typed labels + tray padding
  padding: 48,   // screen padding, card padding, gaps between the above
  get total() {
    return this.tab + this.header + this.status + this.tray + this.padding;
  },
} as const;
```

Then use `CHROME.total` in place of `CHROME_HEIGHT`.

Leave the local `CELL_MIN = 9` alone in this task — Task 15 removes it in favour of
`layout.gridCellMin`, which currently disagrees with it. Comment it to say so:

```ts
/** Cells never go below this — below it a nonogram is genuinely untappable.
 *  layout.gridCellMin says 14 and is not read by anything; Task 15 reconciles them. */
const CELL_MIN = 9;
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/organisms/__tests__/gridSizing.test.ts && npm test`
Expected: PASS, full suite green.

- [ ] **Step 5: Commit**

```bash
git add src/components/organisms/gridSizing.ts src/components/organisms/__tests__/gridSizing.test.ts
git commit -m "fix(grid): compose the reserved chrome height from its real parts

computeGridLayout subtracted a hardcoded 300px and gave the rest to the
board. The Case File overhaul changes every part that number stood for, and
there is no scroll fallback to make a mis-size visible."
```

---

### Task 10: Debossed and raised cells

**Files:**
- Modify: `src/components/molecules/PuzzleCell.tsx`
- Test: `src/components/molecules/__tests__/PuzzleCell.test.tsx`

**Interfaces:**
- Consumes: `colors`, `material`.
- Produces: `PuzzleCellProps` unchanged. `PuzzleGrid` needs no change.

**Performance note:** a 25×25 board renders 625 of these and re-renders on every tap. `PuzzleCell` is already `React.memo`'d — keep it that way, and do **not** add a `LinearGradient` per cell. Use flat fills plus border tricks for the deboss; gradients at 625 instances will cost frames.

- [ ] **Step 1: Write the failing test**

```ts
import { render, screen } from '@testing-library/react-native';
import { PuzzleCell } from '@/components/molecules';

const flat = (node: { props: { style: unknown } }) => {
  const s = node.props.style;
  return Array.isArray(s) ? Object.assign({}, ...(s as object[]).flat()) : (s as Record<string, unknown>);
};

describe('PuzzleCell depth', () => {
  it('debosses an empty cell: light top edge, dark bottom edge', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c'));
    expect(s.borderTopColor).toBe('#FBF4E2');       // paper.highlight
    expect(s.borderBottomColor).not.toBe('#FBF4E2');
  });

  it('raises a filled cell: the ink block sits above the page', () => {
    render(<PuzzleCell state={1} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c'));
    expect(s.backgroundColor).toBe('#2B241B');       // cell.filled
    expect(s.borderTopColor).not.toBe('#FBF4E2');
  });

  it('keeps the heavy five-cell separators readable', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} boldRight boldBottom testID="c" />);
    const s = flat(screen.getByTestId('c'));
    expect(s.borderRightWidth).toBe(2);
    expect(s.borderBottomWidth).toBe(2);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/molecules/__tests__/PuzzleCell.test.tsx -t 'PuzzleCell depth'`
Expected: FAIL — all four borders currently share `colors.cell.emptyBorder`.

- [ ] **Step 3: Implement**

For `state === 0`: `borderTopColor` and `borderLeftColor` = `colors.paper.highlight`; `borderBottomColor` and `borderRightColor` = `colors.cell.emptyBorder`. That asymmetry is the deboss.

For `state === 1`: invert it — `borderTopColor`/`borderLeftColor` a lightened ink, `borderBottomColor`/`borderRightColor` a darkened ink, on the `colors.cell.filled` fill. Add both to `colors.ts` as `cell.filledHi` / `cell.filledLo`.

The `boldRight` / `boldBottom` separator logic stays exactly as-is and wins over the above, since it carries grid structure.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/molecules/__tests__/PuzzleCell.test.tsx && npm test`
Expected: PASS, full suite green.

- [ ] **Step 5: Verify performance in the browser**

Open a 25×25 puzzle on the web build and tap-drag across the board. Expected: no visible lag. If there is, the deboss has been implemented with a gradient — revert to flat fills.

- [ ] **Step 6: Commit**

```bash
git add src/components/molecules/PuzzleCell.tsx src/components/molecules/__tests__/PuzzleCell.test.tsx src/theme/colors.ts
git commit -m "feat(ui): deboss empty cells, raise filled ones"
```

---

### Task 11: Recompose the puzzle screen

The load-bearing change. The card stops being a container with a header on it and becomes the board itself.

**Files:**
- Modify: `src/components/screens/PuzzlePlayScreen.tsx`
- Modify: `src/components/organisms/PuzzleToolbar.tsx`
- Modify: `src/app/puzzle/[id].tsx` (must supply the new region props)
- Test: `src/components/screens/__tests__/PuzzlePlayScreen.test.tsx`, `src/components/organisms/__tests__/PuzzleToolbar.test.tsx`

**Interfaces:**
- Consumes: `DividerTab` (Task 6), `ToolKey` (Task 5), `Stamp` with `state` (Task 7), `PaperSurface` with `material` (Task 3), `CHROME` (Task 9), `getSampleRegion` from `@/content/sampleRegions`.
- Produces: `PuzzleToolbarProps` unchanged — `activeTool`, `mode`, `onToolChange`, `onUndo`, `onHint`, `onCheckWork`, `canUndo`, `hintCount`, `testID`.
- Produces: **`PuzzlePlayScreenProps` gains four required props.** The screen today receives only `puzzle`, `mode`, `onExit`, `onSolved` and has no access to region identity, so `DividerTab` cannot be fed without this change:

```ts
export interface PuzzlePlayScreenProps {
  puzzle: Puzzle;
  mode: 'cozy' | 'classic';
  onExit: () => void;
  onSolved?: (time: number, mistakes: number) => void;
  regionName: string;      // Region.name, e.g. "The Pacific Northwest"
  regionTint: string;      // Region.tint
  indexInRegion: number;   // 1-based position of this puzzle
  regionTotal: number;     // Region.totalPuzzles
}
```

- [ ] **Step 1: Write the failing test**

⚠️ **The four new required props break every existing render in this file.** It currently
calls `render(<PuzzlePlayScreen puzzle={PUZZLE} mode="cozy" onExit={() => {}} />)` inline in
six places, with no shared helper. Add one at the top and convert all existing call sites to
it in the same step, or the suite will not compile:

```ts
const REGION = { name: 'The Pacific Northwest', tint: '#5D6B4E', index: 7, total: 60 };

const renderScreen = (over: Partial<React.ComponentProps<typeof PuzzlePlayScreen>> = {}) =>
  render(
    <PuzzlePlayScreen
      puzzle={PUZZLE}
      mode="cozy"
      onExit={() => {}}
      regionName={REGION.name}
      regionTint={REGION.tint}
      indexInRegion={REGION.index}
      regionTotal={REGION.total}
      {...over}
    />,
  );
```

```ts
describe('PuzzlePlayScreen layout', () => {
  it('shows the region divider tab above the board', () => {
    renderScreen();
    expect(screen.getByTestId('play-tab')).toBeTruthy();
  });

  it('puts the title on the folder, outside the board card', () => {
    renderScreen();
    expect(screen.getByTestId('play-header')).toBeTruthy();
    expect(screen.queryByTestId('play-card-header')).toBeNull();
  });

  it('shows lives and elapsed time on one status line', () => {
    renderScreen();
    const line = screen.getByTestId('play-status');
    expect(line).toBeTruthy();
    expect(screen.getByTestId('play-lives')).toBeTruthy();
    expect(screen.getByTestId('play-timer')).toBeTruthy();
  });

  it('stamps the board UNVERIFIED while unsolved', () => {
    renderScreen();
    expect(screen.getByText('UNVERIFIED')).toBeTruthy();
  });
});

describe('PuzzleToolbar', () => {
  it('renders four labelled tool keys', () => {
    render(<PuzzleToolbar {...baseProps} />);
    for (const label of ['FILL', 'MARK', 'UNDO', 'HINT']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it('marks the active tool selected for assistive tech', () => {
    render(<PuzzleToolbar {...baseProps} activeTool="mark" />);
    expect(screen.getByTestId('tool-mark').props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('tool-fill').props.accessibilityState.selected).toBe(false);
  });

  it('disables undo when there is nothing to undo', () => {
    render(<PuzzleToolbar {...baseProps} canUndo={false} />);
    expect(screen.getByTestId('tool-undo').props.accessibilityState.disabled).toBe(true);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/screens/__tests__/PuzzlePlayScreen.test.tsx src/components/organisms/__tests__/PuzzleToolbar.test.tsx`
Expected: FAIL — no `play-tab`, no `play-status`, no tool labels.

- [ ] **Step 3: Rebuild the toolbar as a tray**

In `PuzzleToolbar.tsx`, replace the dashed-top-border `View` with a `PaperSurface material="board"` and swap all four `IconButton`s for `ToolKey`s, keeping the existing `testID`s (`tool-fill`, `tool-mark`, `tool-undo`, `tool-hint`) so other tests keep working. Pass `active={activeTool === 'fill'}` / `'mark'`, `disabled={!canUndo}` on undo, and `badgeCount={hintCount}` on hint — the badge now hides itself at zero, so delete the hand-rolled badge `View`. Replace `layout.toolbarHeight` with `CHROME.tray` so there is one source of truth.

- [ ] **Step 4: Recompose the screen**

In `PuzzlePlayScreen.tsx`, order the children as: `DividerTab` (`testID="play-tab"`) → header row (`testID="play-header"`: back button, title + subtitle, `TierBadge`) → status line (`testID="play-status"` containing `play-lives` and `play-timer`) → a centred `PaperSurface material="sheet"` wrapping `PuzzleGrid`, with the `Stamp` absolutely positioned at its bottom-right corner → `PuzzleToolbar`.

The sheet is sized by its content — do **not** give it `flex: 1`. Put the `flex: 1` on a wrapper that centres it. Apply `transform: [{ rotate: '-0.4deg' }]` to the sheet only; the screen and the grid stay square.

Feed `DividerTab` from the four new props. Note the screen already defines
`const pad3 = (n: number) => String(n).padStart(3, '0')` — `DividerTab` does its own padding,
so do not pad twice.

Drive the stamp from the existing `useUiStore` status: `state={status === 'won' ? 'confirmed' : 'unverified'}`.

- [ ] **Step 5: Supply the new props from the route**

`src/app/puzzle/[id].tsx` currently passes only `puzzle`, `mode`, `onExit`, `onSolved`. It
already imports `getPuzzleById` from `@/content/sampleRegions`; add `getSampleRegion`
alongside it and resolve the region from `puzzle.metadata.regionId`:

```tsx
const region = getSampleRegion(puzzle.metadata.regionId);
const indexInRegion = region ? region.puzzles.findIndex((p) => p.id === puzzle.id) + 1 : 0;
```

Pass `regionName={region?.name ?? ''}`, `regionTint={region?.tint ?? colors.paper.shadow}`,
`indexInRegion={indexInRegion}`, `regionTotal={region?.totalPuzzles ?? 0}`. The fallbacks
matter: `getPuzzleById` searches every region, so a puzzle can in principle resolve while its
region lookup does not, and a crash on the play screen is the worst place to discover that.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test && npx tsc --noEmit`
Expected: PASS, full suite green, tsc clean.

- [ ] **Step 7: Verify against the mockup in the browser**

Open `/puzzle/pnw-028` on the web build at a 375×812 viewport and compare to the revision 2 column of `design/mockups/visual-direction/index.html`. Then open `/puzzle/pnw-001` (5×6) and the largest puzzle in the catalogue. Expected: the board fits without clipping at both extremes, and the tray never overlaps the sheet.

- [ ] **Step 8: Commit**

```bash
git add src/components/screens/PuzzlePlayScreen.tsx src/components/organisms/PuzzleToolbar.tsx src/app/puzzle src/components/screens/__tests__ src/components/organisms/__tests__
git commit -m "feat(ui): board-first puzzle screen with divider tab and tool tray"
```

---

### Task 12: Fix the reveal polaroid overflow

The solved-grid image overflows the polaroid frame on the left and the caption overflows it on the right.

**Files:**
- Modify: `src/components/molecules/Polaroid.tsx`
- Test: `src/components/molecules/__tests__/Polaroid.test.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: no prop changes.

- [ ] **Step 1: Reproduce it in the browser first**

Open `/reveal/pnw-001` on the web build. Confirm the image sits proud of the frame's left edge and the caption runs past its right edge. Screenshot it — this is the before.

- [ ] **Step 2: Write the failing test**

```ts
describe('Polaroid framing', () => {
  it('clips its contents to the frame', () => {
    render(<Polaroid {...baseProps} testID="p" />);
    const s = screen.getByTestId('p').props.style;
    const f = Array.isArray(s) ? Object.assign({}, ...s.flat()) : s;
    expect(f.overflow).toBe('hidden');
  });

  it('keeps a long caption on one line inside the frame', () => {
    render(<Polaroid {...baseProps} caption="The Rain-Soaked Specimen Jar - Mist Basin" testID="p" />);
    const cap = screen.getByTestId('p-caption');
    expect(cap.props.numberOfLines).toBe(1);
    expect(cap.props.ellipsizeMode).toBe('tail');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx jest src/components/molecules/__tests__/Polaroid.test.tsx -t 'Polaroid framing'`
Expected: FAIL.

- [ ] **Step 4: Implement**

Add `overflow: 'hidden'` to the frame. Give the image container explicit `alignItems: 'center'` so the grid centres instead of overflowing left. Give the caption `numberOfLines={1}`, `ellipsizeMode="tail"` and a `testID`, and let it take its width from the frame rather than its content.

- [ ] **Step 5: Run the tests and re-check the browser**

Run: `npx jest src/components/molecules/__tests__/Polaroid.test.tsx && npm test`
Then reload `/reveal/pnw-001`. Expected: PASS, and the image and caption both sit inside the white frame.

- [ ] **Step 6: Commit**

```bash
git add src/components/molecules/Polaroid.tsx src/components/molecules/__tests__/Polaroid.test.tsx
git commit -m "fix(reveal): clip the polaroid so the image and caption stay in frame"
```

---

### Task 13: Fix the paywall button wrap

"UNLOCK EVERYTHING — $1.99" wraps mid-phrase onto two lines.

**Files:**
- Modify: `src/components/screens/PaywallScreen.tsx`
- Test: `src/components/screens/__tests__/PaywallScreen.test.tsx`

**Interfaces:**
- Consumes: `Button` from Task 4.
- Produces: no prop changes. `PaywallScreenProps.unlockPrice` keeps its existing contract — an empty string means "price unknown".

- [ ] **Step 1: Write the failing test**

```ts
describe('paywall unlock button', () => {
  it('keeps the price on the same line as the label', () => {
    render(<PaywallScreen {...baseProps} unlockPrice="$1.99" />);
    const label = screen.getByTestId('paywall-unlock-label');
    expect(label.props.numberOfLines).toBe(1);
    expect(label.props.adjustsFontSizeToFit).toBe(true);
  });

  it('falls back to a priceless label when the store price is unknown', () => {
    render(<PaywallScreen {...baseProps} unlockPrice="" />);
    expect(screen.getByText('UNLOCK EVERYTHING')).toBeTruthy();
    expect(screen.queryByText(/\$/)).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/screens/__tests__/PaywallScreen.test.tsx -t 'paywall unlock button'`
Expected: FAIL.

- [ ] **Step 3: Implement**

Give the button label `numberOfLines={1}` and `adjustsFontSizeToFit` with a sensible `minimumFontScale` (0.8). Build the label as `unlockPrice ? \`UNLOCK EVERYTHING — ${unlockPrice}\` : 'UNLOCK EVERYTHING'`. This may require threading a `labelTestID` through `Button`, or rendering the label as `children`; prefer adding an optional `labelTestID?: string` prop to `Button` over restructuring it.

Do **not** hardcode `$1.99` anywhere — the price comes from RevenueCat's `priceString` via `src/iap/purchases.native.ts`, which is already correct, and an empty string genuinely means unknown.

- [ ] **Step 4: Run the tests and check the browser**

Run: `npx jest src/components/screens/__tests__/PaywallScreen.test.tsx && npm test`
Then open `/paywall/greatlakes` at 375pt wide. Expected: PASS, label on one line.

- [ ] **Step 5: Commit**

```bash
git add src/components/screens/PaywallScreen.tsx src/components/atoms/Button.tsx src/components/screens/__tests__/PaywallScreen.test.tsx
git commit -m "fix(paywall): keep the unlock label and price on one line"
```

---

### Task 14: Fill the home-screen gap

`layout.book` (260×340, "Home-screen field book") is defined but never rendered, leaving a large dead area between the title and the buttons.

**Files:**
- Modify: `src/components/screens/MainMenuScreen.tsx`
- Modify: `src/app/index.tsx` (must supply the new counts)
- Test: `src/components/screens/__tests__/MainMenuScreen.test.tsx`

**Interfaces:**
- Consumes: `PaperSurface` with `material` (Task 3), `Stamp` (Task 7), `layout.book`.
- Produces: **`MainMenuScreenProps` gains two required props.** The screen is purely
  presentational today — `onBegin`, `onContinue`, `onSettings`, `showContinue`, `testID` —
  and reads no store, so progress must be passed in:

```ts
export interface MainMenuScreenProps {
  onBegin: () => void;
  onContinue: () => void;
  onSettings: () => void;
  showContinue: boolean;
  solvedCount: number;   // puzzles solved across all regions
  totalCount: number;    // 300 today; derive it, never hardcode
  testID?: string;
}
```

`src/app/index.tsx` supplies them: `solvedCount` from the progress store's `solved` record
(`Object.keys(solved).length`), `totalCount` by summing `totalPuzzles` across `sampleRegions`.
Deriving the total matters — the catalogue moved from 100 to 300 in commit `cc025e8`, and a
hardcoded number would now be a lie on the first screen of the app.

- [ ] **Step 1: Write the failing test**

```ts
describe('main menu field book', () => {
  it('renders the field book between the title and the actions', () => {
    render(<MainMenuScreen {...baseProps} />);
    expect(screen.getByTestId('menu-book')).toBeTruthy();
  });

  it('shows how far the investigation has got', () => {
    render(<MainMenuScreen {...baseProps} solvedCount={6} totalCount={300} />);
    expect(screen.getByText('6 / 300 SIGHTINGS')).toBeTruthy();
  });
});
```

`baseProps` must now include `solvedCount` and `totalCount` alongside the existing `onBegin`,
`onContinue`, `onSettings` and `showContinue`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/screens/__tests__/MainMenuScreen.test.tsx -t 'field book'`
Expected: FAIL — no `menu-book`.

- [ ] **Step 3: Implement**

Render a `PaperSurface material="sheet"` at `layout.book` dimensions, rotated `-1.5deg`, holding the solved count and a `Stamp` reading the user's progress. This is the home screen's one hero object — it is what the spec's "nothing floats" rule is for.

If the field book turns out not to be worth building, the alternative is to delete `layout.book` from `layout.ts` and tighten the spacing instead. **Pick one and do it** — leaving a token that describes nothing is what created this gap.

- [ ] **Step 4: Run the tests and check the browser**

Run: `npx jest src/components/screens/__tests__/MainMenuScreen.test.tsx && npm test`
Then open `/`. Expected: PASS, and no dead space.

- [ ] **Step 5: Commit**

```bash
git add src/components/screens/MainMenuScreen.tsx src/app/index.tsx src/components/screens/__tests__/MainMenuScreen.test.tsx
git commit -m "feat(ui): render the home-screen field book"
```

---

### Task 15: Reconcile the stale layout tokens, and sweep the remaining screens

`layout.gridCellMin` is 14 but `gridSizing.ts` ignores it for a local `CELL_MIN = 9`. Two sources of truth for the same number is the same class of bug as `colors.region`.

**Files:**
- Modify: `src/theme/layout.ts`
- Modify: `src/components/organisms/gridSizing.ts`
- Modify: `src/components/screens/SettingsScreen.tsx`, `src/components/screens/RegionsScreen.tsx`, `src/components/screens/PuzzleListScreen.tsx`, `src/components/screens/OnboardingScreen.tsx`
- Test: `src/theme/__tests__/layout.test.ts` (create)

**Interfaces:**
- Consumes: `material`, `PaperSurface`, `Button` — all already built.
- Produces: `layout.gridCellMin` becomes 9 and is the only definition. `layout.toolbarHeight` is removed (replaced by `CHROME.tray` in Task 11). `layout.book` is either kept and used, or removed, per the decision taken in Task 14.

- [ ] **Step 1: Write the failing test**

```ts
import { layout } from '@/theme';
import { computeGridLayout } from '@/components/organisms/gridSizing';

describe('layout tokens describe what the app actually does', () => {
  it('has one definition of the minimum cell size', () => {
    const l = computeGridLayout({
      windowWidth: 320, windowHeight: 568, rows: 25, cols: 25, maxRowClue: 8, maxColClue: 8,
    });
    expect(l.cellSize).toBeGreaterThanOrEqual(layout.gridCellMin);
    expect(layout.gridCellMin).toBe(9);
  });

  it('no longer carries a toolbar height nothing reads', () => {
    expect((layout as Record<string, unknown>).toolbarHeight).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/theme/__tests__/layout.test.ts`
Expected: FAIL — `gridCellMin` is 14, `toolbarHeight` still defined.

- [ ] **Step 3: Implement**

Set `gridCellMin: 9` with a comment explaining the floor is where a nonogram becomes untappable. In `gridSizing.ts`, delete `CELL_MIN` and use `layout.gridCellMin`. Delete `toolbarHeight`.

- [ ] **Step 4: Sweep the four remaining screens**

These inherit the lift through the atoms, so the work is replacing flat `View` cards with `PaperSurface material=...` and confirming nothing regressed. Walk each in the browser: `/settings`, `/regions`, `/region/pnw`, `/onboarding`. Expected: no shadowless rectangles left, and no screen looks unfinished next to the puzzle screen.

- [ ] **Step 5: Run the whole suite**

Run: `npx tsc --noEmit && npm test`
Expected: tsc clean, all suites pass, count ≥ 286 plus everything added by this plan.

- [ ] **Step 6: Commit**

```bash
git add src/theme src/components/organisms/gridSizing.ts src/components/screens
git commit -m "refactor(theme): one definition per layout token; sweep remaining screens"
```

---

## After this plan

Store screenshots are the next step and are **out of scope here** — they belong to `docs/LAUNCH.md`. Two things from the launch playbook bear on the ordering:

- Screenshots must be captured **after** this overhaul lands. Apple freezes them once a version ships (§1.14), and re-shooting costs a full version bump.
- Capturing them is itself a QA pass and is expected to find more bugs (§1.10) — it already found the three fixed in Tasks 12–14.

Unrelated to this plan but still open before submission: `eas.json` has no `ascAppId`, which blocks `eas submit` (§8.2), and `app.json` names Expo owner `codemack-dev` while Puzzle Ops uses `chrismackall`.
