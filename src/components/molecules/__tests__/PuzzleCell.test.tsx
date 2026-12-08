import { render, screen, fireEvent } from '@testing-library/react-native';
import { PuzzleCell } from '@/components/molecules';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const flat = (s: unknown) =>
  Array.isArray(s) ? Object.assign({}, ...(s as unknown[]).flat().filter(Boolean)) : (s as Record<string, unknown>);

describe('PuzzleCell', () => {
  it('renders an empty cell with the flat card fill', () => {
    render(<PuzzleCell state={0} size={24} testID="cell" />);
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#FFFBF2');
  });

  it('renders a filled cell with ink', () => {
    render(<PuzzleCell state={1} size={24} testID="cell" />);
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#2B241B');
  });

  it('renders a marked cell with an × glyph', () => {
    render(<PuzzleCell state={2} size={24} testID="cell" />);
    expect(screen.getByText('×')).toBeTruthy();
  });

  it('renders a wrong cell (state 3) as an empty cell with a red × (not a red fill)', () => {
    render(<PuzzleCell state={3} isWrong size={24} testID="cell" />);
    // Empty surface, not a red fill.
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#FFFBF2');
    // Shows the × glyph in the warning red.
    const glyph = screen.getByText('×');
    expect(glyph).toBeTruthy();
    expect(flat(glyph.props.style).color).toBe('#9B3B2E');
  });

  it('calls onPress on an accessibility activation', () => {
    const onPress = jest.fn();
    render(<PuzzleCell state={0} size={24} onPress={onPress} testID="cell" />);
    // Sighted touches go through the board's gesture; the cell itself only
    // answers VoiceOver / TalkBack activation.
    fireEvent(screen.getByTestId('cell'), 'accessibilityTap');
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes its accessibility label', () => {
    render(<PuzzleCell state={1} size={24} accessibilityLabel="row 1, column 1, filled" testID="cell" />);
    expect(screen.getByTestId('cell').props.accessibilityLabel).toBe('row 1, column 1, filled');
  });
});

describe('PuzzleCell surface (Overhaul 2: shared hairlines)', () => {
  it('draws only its right and bottom rules by default, in the soft grid colour', () => {
    render(<PuzzleCell state={0} size={20} testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderTopWidth).toBe(0);
    expect(s.borderLeftWidth).toBe(0);
    expect(s.borderRightWidth).toBe(1);
    expect(s.borderBottomWidth).toBe(1);
    expect(s.borderRightColor).toBe('#DCD0B4');
    expect(s.borderBottomColor).toBe('#DCD0B4');
  });

  it('keeps its box exactly `size`, so the board can hit-test by pitch', () => {
    render(<PuzzleCell state={0} size={23} boldRight boldBottom edgeTop edgeLeft testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.width).toBe(23);
    expect(s.height).toBe(23);
  });

  it('draws the heavy five-cell rule and the outer edge in the rule colour', () => {
    render(<PuzzleCell state={0} size={20} boldRight boldBottom edgeTop edgeLeft testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderRightWidth).toBe(2);
    expect(s.borderBottomWidth).toBe(2);
    expect(s.borderTopWidth).toBe(1);
    expect(s.borderLeftWidth).toBe(1);
    for (const edge of ['borderTopColor', 'borderLeftColor', 'borderBottomColor', 'borderRightColor']) {
      expect(s[edge]).toBe('#9C8A68'); // cell.rule
    }
  });

  it('shades a cell in the crosshair, but never a filled one', () => {
    const { rerender } = render(<PuzzleCell state={0} size={20} highlight="line" testID="c" />);
    expect(flat(screen.getByTestId('c').props.style).backgroundColor).toBe('#F8EBE3');
    rerender(<PuzzleCell state={1} size={20} highlight="line" testID="c" />);
    expect(flat(screen.getByTestId('c').props.style).backgroundColor).toBe('#2B241B');
  });
});
