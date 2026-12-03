import { render, screen } from '@testing-library/react-native';
import { Stamp } from '@/components/atoms';

describe('Stamp', () => {
  it('renders its text uppercased-in-style and readable', () => {
    render(<Stamp text="Sighting Confirmed" testID="stamp" />);
    expect(screen.getByText('Sighting Confirmed')).toBeTruthy();
    expect(screen.getByTestId('stamp')).toBeTruthy();
  });

  it('uses the oxblood stamp red border by default', () => {
    render(<Stamp text="Redacted" testID="stamp" />);
    const style = screen.getByTestId('stamp').props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.flat().filter(Boolean)) : style;
    expect(flat.borderColor).toBe('#9B3B2E');
  });

  it('renders with animateIn without crashing', () => {
    render(<Stamp text="Unlocked" testID="stamp" animateIn />);
    expect(screen.getByTestId('stamp')).toBeTruthy();
  });
});

describe('Stamp states', () => {
  it('reads UNVERIFIED while the puzzle is unsolved', () => {
    render(<Stamp state="unverified" testID="s" />);
    expect(screen.getByText('UNVERIFIED')).toBeTruthy();
  });

  it('flips to SIGHTING CONFIRMED when solved', () => {
    const { rerender } = render(<Stamp state="unverified" testID="s" />);
    rerender(<Stamp state="confirmed" testID="s" />);
    expect(screen.getByText('SIGHTING CONFIRMED')).toBeTruthy();
    expect(screen.queryByText('UNVERIFIED')).toBeNull();
  });

  it('still honours an explicit text prop for existing call sites', () => {
    render(<Stamp text="SOLVED" testID="s" />);
    expect(screen.getByText('SOLVED')).toBeTruthy();
  });
});
