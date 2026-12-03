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
