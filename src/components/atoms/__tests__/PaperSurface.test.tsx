import { render, screen } from '@testing-library/react-native';
import { Text, processColor } from 'react-native';
import { PaperSurface } from '@/components/atoms';
import { colors, material, radius } from '@/theme';

describe('PaperSurface', () => {
  it('renders its children', () => {
    render(
      <PaperSurface testID="surface">
        <Text>inside</Text>
      </PaperSurface>,
    );
    expect(screen.getByTestId('surface')).toBeTruthy();
    expect(screen.getByText('inside')).toBeTruthy();
  });

  it('applies a warm shadow when elevated', () => {
    render(<PaperSurface testID="surface" elevated />);
    const style = screen.getByTestId('surface').props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.flat()) : style;
    expect(flat.shadowColor).toBe('#8A7443');
  });

  it('renders a region tint overlay when regionTint is set', () => {
    render(<PaperSurface testID="surface" regionTint="#5D6B4E" />);
    expect(screen.getByTestId('tint-overlay')).toBeTruthy();
  });
});

describe('PaperSurface materials', () => {
  // NOTE on `-gradient` colour assertions: `testID` passes straight through
  // the real, unmocked <LinearGradient> to its underlying native host node —
  // verified by rendering it directly under @testing-library/react-native and
  // reading `.props.testID` back. Its `colors` prop does not pass through
  // unchanged, though: expo-linear-gradient's `render()` runs `colors` through
  // React Native's `processColor` before handing it to the native view, so the
  // host node's `.props.colors` holds processed 32-bit integers, not the hex
  // strings PaperSurface resolved. Asserting against
  // `material.X.gradient.map(processColor)` reads the LinearGradient's own
  // host node directly (no wrapper, no parallel copy of `grad`), so this still
  // proves the colours the gradient actually received, not just what
  // PaperSurface computed.
  it('defaults to the sheet material', () => {
    render(<PaperSurface testID="s" />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual(
      material.sheet.gradient.map((c) => processColor(c)),
    );
  });

  it('renders the board material when asked', () => {
    render(<PaperSurface testID="s" material="board" />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual(
      material.board.gradient.map((c) => processColor(c)),
    );
  });

  it('carries the material elevation without needing the elevated flag', () => {
    render(<PaperSurface testID="s" material="board" />);
    const style = screen.getByTestId('s').props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.flat()) : style;
    expect(flat.shadowColor).toBe('#8A7443');
    expect(flat.shadowRadius).toBe(material.board.elevation.shadowRadius);
  });

  // `variant` is the pre-Task-3 API and still has live callers (PuzzleCard
  // leans on it to keep a solved card lighter than an unsolved one). Asserting
  // only that `s-gradient` exists passes against literally any gradient — the
  // exact near-miss that let PuzzleCard's solved tone regress in Task 15 — so
  // each variant pins the two stops it is defined as.
  it.each([
    // Modern Case File: the legacy variants map onto the three flat planes.
    ['cream', [colors.surface.card, colors.surface.card]],
    ['aged', [colors.surface.ground, colors.surface.ground]],
    ['stained', [colors.surface.sunken, colors.surface.sunken]],
  ] as const)('still honours the legacy variant prop: %s', (variant, stops) => {
    render(<PaperSurface testID="s" variant={variant} />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual(stops.map((c) => processColor(c)));
  });

  it('lets material win over variant when both are passed', () => {
    render(<PaperSurface testID="s" variant="cream" material="board" />);
    expect(screen.getByTestId('s-gradient').props.colors).toEqual(
      material.board.gradient.map((c) => processColor(c)),
    );
  });

  it('is flat: no paper grain overlay (Modern Case File)', () => {
    render(<PaperSurface testID="s" material="kraft" />);
    expect(screen.queryByTestId('s-grain')).toBeNull();
  });
});

/*
 * The headline rule of this branch — "nothing floats; every surface either
 * sits on another or is pressed into one" — was landing on web and nowhere
 * else. React Native maps `overflow: 'hidden'` to iOS `clipsToBounds`
 * (`CALayer.masksToBounds`), which clips a layer's OWN cast shadow. While
 * PaperSurface fused the clip, the radius and the material's elevation onto a
 * single node, every plain call site rendered shadowless on device.
 *
 * Browser CSS does not behave that way — `box-shadow` is painted outside the
 * element's own overflow box — so the web preview every visual check in this
 * branch ran in structurally could not see the defect, and six scoped reviews
 * passed over it. iPhone is the only shipping platform. Hence these
 * assertions: the structural invariant has to be guarded by a test, because
 * the available visual verification cannot guard it.
 */
describe('PaperSurface keeps the clip off the shadow caster (iOS clipsToBounds)', () => {
  const flat = (s: unknown) =>
    (Array.isArray(s) ? Object.assign({}, ...s.flat(9)) : s) as Record<string, unknown>;

  const clipNodeOf = (testID: string) => {
    const child = screen.getByTestId(testID).children[0];
    if (typeof child === 'string') throw new Error('expected the clip element, got text');
    return child;
  };

  it('casts the material shadow from a node with no overflow clip', () => {
    render(<PaperSurface testID="s" material="sheet" />);
    const outer = flat(screen.getByTestId('s').props.style);
    expect(outer.shadowColor).toBe('#8A7443');
    expect(outer.overflow).toBeUndefined();
  });

  it('clips the gradient on an inner node at the same radius', () => {
    render(<PaperSurface testID="s" material="sheet" />);
    expect(flat(clipNodeOf('s').props.style)).toMatchObject({
      overflow: 'hidden',
      borderRadius: radius.lg,
    });
  });

  it("forwards a caller's per-corner radii to the clip node", () => {
    // DividerTab's real call: square off the uniform radius, round only the
    // top two corners. The clip has to follow, or the tab's tinted spine shows
    // its square corner past the rounded one.
    render(
      <PaperSurface
        testID="s"
        material="kraft"
        style={{
          borderRadius: 0,
          borderTopLeftRadius: radius.sm,
          borderTopRightRadius: radius.sm,
        }}
      />,
    );
    expect(flat(clipNodeOf('s').props.style)).toMatchObject({
      overflow: 'hidden',
      borderRadius: 0,
      borderTopLeftRadius: radius.sm,
      borderTopRightRadius: radius.sm,
    });
  });

  it('gives the shadow caster an opaque backing, since iOS derives the silhouette from it', () => {
    render(<PaperSurface testID="s" material="board" />);
    expect(flat(screen.getByTestId('s').props.style).backgroundColor).toBe(
      material.board.gradient[0],
    );
  });

  it('can fill a parent with a definite height, so a screen ground can host a flex child', () => {
    // What kept PuzzlePlayScreen's kraft folder on a bare LinearGradient (and
    // therefore grainless): a content-height gradient cannot contain a
    // `flex: 1` board. `flexGrow: 1` on the clip node and the gradient is
    // inert when there is no free space and fills when there is.
    render(<PaperSurface testID="s" material="kraft" padding="none" style={{ flex: 1 }} />);
    expect(flat(clipNodeOf('s').props.style).flexGrow).toBe(1);
    expect(flat(screen.getByTestId('s-gradient').props.style).flexGrow).toBe(1);
  });
});
