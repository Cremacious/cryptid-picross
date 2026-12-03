import { render, screen } from '@testing-library/react-native';
import { ToolKey } from '@/components/atoms';
import { layout } from '@/theme';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

// `node.props` on a real ReactTestInstance is an index-signature type, which
// doesn't structurally satisfy a `{ style: unknown }` parameter under
// `tsc --noEmit` — widen to `any` here rather than relaxing that globally.
// (Same workaround as Button.test.tsx.)
const flat = (node: { props: any }) => {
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
