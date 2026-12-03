import { render, screen, fireEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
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

  it('reports disabled state to assistive tech', () => {
    render(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} disabled testID="k" />);
    expect(screen.getByTestId('k').props.accessibilityState.disabled).toBe(true);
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

  it('does not fire haptics or onPress when disabled', () => {
    const onPress = jest.fn();
    render(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={onPress} disabled testID="k" />);
    fireEvent.press(screen.getByTestId('k'));
    expect(onPress).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });
});

// Regression coverage for two review findings on Button.tsx that this
// component deliberately avoided — both are correct today but would
// silently regress without a test pinning them down.
describe('ToolKey depth geometry', () => {
  it('lands the disabled glyph at the same vertical offset as resting, not the sunken active offset', () => {
    const { rerender } = render(
      <ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} testID="k" />,
    );
    const rest = flat(screen.getByTestId('k-cap'));

    rerender(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} disabled testID="k" />);
    const off = flat(screen.getByTestId('k-cap'));

    // Same total offset of the glyph from the cap's top edge: resting uses
    // border, disabled uses padding instead, but the sum must match so the
    // glyph doesn't visibly jump when a key becomes disabled.
    expect((off.paddingTop as number) ?? 0).toBe((rest.paddingTop as number) ?? 0);

    rerender(<ToolKey icon="fill" label="FILL" accessibilityLabel="Fill tool" onPress={() => {}} active testID="k" />);
    const activeOffset = flat(screen.getByTestId('k-cap'));
    expect((activeOffset.paddingTop as number) ?? 0).toBeGreaterThan((off.paddingTop as number) ?? 0);
  });

  it('never leaves the cap background transparent, in any state', () => {
    const states: Array<Partial<{ active: boolean; disabled: boolean }>> = [{}, { active: true }, { disabled: true }];
    for (const extra of states) {
      render(
        <ToolKey
          icon="fill"
          label="FILL"
          accessibilityLabel="Fill tool"
          onPress={() => {}}
          testID={`bg-${JSON.stringify(extra)}`}
          {...extra}
        />,
      );
      const bg = flat(screen.getByTestId(`bg-${JSON.stringify(extra)}-cap`)).backgroundColor;
      expect(bg).toBeTruthy();
      expect(bg).not.toBe('transparent');
    }
  });
});
