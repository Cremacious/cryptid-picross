import { render, screen, fireEvent } from '@testing-library/react-native';
import { PuzzleCell } from '@/components/molecules';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const flat = (s: unknown) =>
  Array.isArray(s) ? Object.assign({}, ...(s as unknown[]).flat().filter(Boolean)) : (s as Record<string, unknown>);

describe('PuzzleCell', () => {
  it('renders an empty cell with the paper-cream fill', () => {
    render(<PuzzleCell state={0} size={24} onPress={() => {}} testID="cell" />);
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#F1E8D3');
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
    expect(flat(screen.getByTestId('cell').props.style).backgroundColor).toBe('#F1E8D3');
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

describe('PuzzleCell depth', () => {
  it('debosses an empty cell: light top/left edge, dark bottom/right edge', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderTopColor).toBe('#FBF4E2'); // paper.highlight
    expect(s.borderLeftColor).toBe('#FBF4E2');
    expect(s.borderBottomColor).toBe('#B7A47C'); // cell.emptyBorder
    expect(s.borderRightColor).toBe('#B7A47C');
  });

  it('raises a filled cell: a lit top-left edge; the bottom-right edge intentionally blends into the ink (no filledLo — see PuzzleCell.tsx edgeColorsFor)', () => {
    render(<PuzzleCell state={1} size={20} onPress={() => {}} testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.backgroundColor).toBe('#2B241B'); // cell.filled
    expect(s.borderTopColor).toBe('#6B665F'); // cell.filledHi
    expect(s.borderLeftColor).toBe('#6B665F');
    expect(s.borderBottomColor).toBe('#2B241B'); // cell.filled — the one-sided bevel, pinned
    expect(s.borderRightColor).toBe('#2B241B');
  });

  it('keeps the heavy five-cell separator color winning over the deboss on an empty cell', () => {
    render(<PuzzleCell state={0} size={20} onPress={() => {}} boldRight boldBottom testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderRightWidth).toBe(2);
    expect(s.borderBottomWidth).toBe(2);
    expect(s.borderRightColor).toBe('#7A6849'); // ink.faded — separator wins over the deboss
    expect(s.borderBottomColor).toBe('#7A6849');
  });

  it('keeps the heavy five-cell separator color winning over the raised bevel on a filled cell', () => {
    render(<PuzzleCell state={1} size={20} onPress={() => {}} boldRight boldBottom testID="c" />);
    const s = flat(screen.getByTestId('c').props.style);
    expect(s.borderRightWidth).toBe(2);
    expect(s.borderBottomWidth).toBe(2);
    expect(s.borderRightColor).toBe('#7A6849'); // ink.faded — separator wins over the raise
    expect(s.borderBottomColor).toBe('#7A6849');
    // The edges the separator doesn't touch still carry the raise.
    expect(s.borderTopColor).toBe('#6B665F');
    expect(s.borderLeftColor).toBe('#6B665F');
  });
});
