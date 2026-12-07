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
    render(<PuzzleCell state={0} size={24} onPress={() => {}} testID="cell" />);
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#FFFBF2');
  });

  it('renders a filled cell with ink', () => {
    render(<PuzzleCell state={1} size={24} onPress={() => {}} testID="cell" />);
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#2B241B');
  });

  it('renders a marked cell with an × glyph', () => {
    render(<PuzzleCell state={2} size={24} onPress={() => {}} testID="cell" />);
    expect(screen.getByText('×')).toBeTruthy();
  });

  it('renders a wrong cell (state 3) as an empty cell with a red × (not a red fill)', () => {
    render(<PuzzleCell state={3} isWrong size={24} onPress={() => {}} testID="cell" />);
    // Empty surface, not a red fill.
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#FFFBF2');
    // Shows the × glyph in the warning red.
    const glyph = screen.getByText('×');
    expect(glyph).toBeTruthy();
    expect(flat(glyph.props.style).color).toBe('#9B3B2E');
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    render(<PuzzleCell state={0} size={24} onPress={onPress} testID="cell" />);
    fireEvent.press(screen.getByTestId('cell'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes its accessibility label', () => {
    render(<PuzzleCell state={1} size={24} onPress={() => {}} accessibilityLabel="row 1, column 1, filled" testID="cell" />);
    expect(screen.getByTestId('cell').props.accessibilityLabel).toBe('row 1, column 1, filled');
  });
});

describe('PuzzleCell surface (Modern Case File: flat, no bevel)', () => {
  it('gives an empty cell one soft grid colour on every edge', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    for (const edge of ['borderTopColor', 'borderLeftColor', 'borderBottomColor', 'borderRightColor']) {
      expect(s[edge]).toBe('#DCD0B4'); // cell.emptyBorder
    }
  });

  it('gives a filled cell solid ink edges', () => {
    render(<PuzzleCell state={1} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.backgroundColor).toBe('#2B241B'); // cell.filled
    expect(s.borderTopColor).toBe('#2B241B');
    expect(s.borderLeftColor).toBe('#2B241B');
  });

  it('keeps the heavy five-cell separator color on an empty cell', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} boldRight boldBottom testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderRightWidth).toBe(2);
    expect(s.borderBottomWidth).toBe(2);
    expect(s.borderRightColor).toBe('#7A6849'); // ink.faded
    expect(s.borderBottomColor).toBe('#7A6849');
  });

  it('keeps the heavy five-cell separator color on a filled cell', () => {
    render(<PuzzleCell state={1} size={20} onPress={() => {}} boldRight boldBottom testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderRightColor).toBe('#7A6849');
    expect(s.borderBottomColor).toBe('#7A6849');
  });
});
