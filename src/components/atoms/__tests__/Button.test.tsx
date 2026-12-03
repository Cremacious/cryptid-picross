import { render, screen, fireEvent } from '@testing-library/react-native';
import { Button } from '@/components/atoms';
import { layout } from '@/theme';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

describe('Button', () => {
  it('renders its label', () => {
    render(<Button label="Add to Guide" onPress={() => {}} />);
    expect(screen.getByText('Add to Guide')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    render(<Button label="Go" onPress={onPress} testID="btn" />);
    fireEvent.press(screen.getByTestId('btn'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    render(<Button label="Go" onPress={onPress} disabled testID="btn" />);
    fireEvent.press(screen.getByTestId('btn'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a spinner and hides the label while loading', () => {
    render(<Button label="Saving" onPress={() => {}} loading testID="btn" />);
    expect(screen.queryByText('Saving')).toBeNull();
    expect(screen.getByTestId('btn-spinner')).toBeTruthy();
  });

  it('exposes an accessible button role and defaults the label', () => {
    render(<Button label="Restore" onPress={() => {}} testID="btn" />);
    const node = screen.getByTestId('btn');
    expect(node.props.accessibilityRole).toBe('button');
    expect(node.props.accessibilityLabel).toBe('Restore');
  });
});

// `node.props` on a real ReactTestInstance is an index-signature type, which
// doesn't structurally satisfy a `{ style: unknown }` parameter under
// `tsc --noEmit` — widen to `any` here rather than relaxing that globally.
const flat = (node: { props: any }) => {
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
