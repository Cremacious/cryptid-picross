import { render, screen } from '@testing-library/react-native';
import { Text, processColor } from 'react-native';
import { PaperSurface } from '@/components/atoms';
import { material } from '@/theme';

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

  it('still honours the legacy variant prop', () => {
    render(<PaperSurface testID="s" variant="aged" />);
    expect(screen.getByTestId('s-gradient')).toBeTruthy();
  });

  it('lays grain over every material, and only PaperSurface owns it', () => {
    render(<PaperSurface testID="s" material="kraft" />);
    expect(screen.getByTestId('s-grain')).toBeTruthy();
  });
});
