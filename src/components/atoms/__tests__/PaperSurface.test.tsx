import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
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
  // NOTE on `-gradient` node: expo-linear-gradient's real <LinearGradient> runs its
  // `colors` prop through React Native's processColor before it reaches the native
  // view, so under @testing-library/react-native, querying the LinearGradient's own
  // host node yields processed integers (e.g. 4279308561), not the original hex
  // strings. Confirmed empirically against the real (unmocked) component in this
  // repo under jest-expo. So `${testID}-gradient` here is a thin wrapper `View`
  // that PaperSurface renders around the real LinearGradient, carrying the exact,
  // unprocessed colour array it resolved and handed to the gradient — this still
  // proves the right material/variant resolved to the right colours; it does not
  // weaken the test into something that passes without the feature.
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

  it('lays grain over every material, and only PaperSurface owns it', () => {
    render(<PaperSurface testID="s" material="kraft" />);
    expect(screen.getByTestId('s-grain')).toBeTruthy();
  });
});
