import { render, screen } from '@testing-library/react-native';
import { Polaroid } from '@/components/molecules';
import type { Grid } from '@/engine';

const GRID: Grid = [
  [1, 0],
  [0, 1],
];

const baseProps = { grid: GRID, caption: 'Mothman · Silver Bridge', animateIn: false as const };

describe('Polaroid', () => {
  it('renders the caption and the pixel-art container', () => {
    render(<Polaroid grid={GRID} caption="Mothman · Silver Bridge" testID="polaroid" />);
    expect(screen.getByText('Mothman · Silver Bridge')).toBeTruthy();
    expect(screen.getByTestId('polaroid-art')).toBeTruthy();
  });

  it('renders with animateIn without crashing', () => {
    render(<Polaroid grid={GRID} caption="X" animateIn testID="polaroid" />);
    expect(screen.getByTestId('polaroid')).toBeTruthy();
  });

  it('renders in place with animateIn disabled', () => {
    render(<Polaroid grid={GRID} caption="Y" animateIn={false} testID="polaroid" />);
    expect(screen.getByTestId('polaroid')).toBeTruthy();
  });
});

describe('Polaroid framing', () => {
  it('clips its contents to the frame', () => {
    render(<Polaroid {...baseProps} testID="p" />);
    const s = screen.getByTestId('p').props.style;
    const f = Array.isArray(s) ? Object.assign({}, ...s.flat()) : s;
    expect(f.overflow).toBe('hidden');
  });

  it('keeps a long caption on one line inside the frame', () => {
    render(<Polaroid {...baseProps} caption="The Rain-Soaked Specimen Jar - Mist Basin" testID="p" />);
    const cap = screen.getByTestId('p-caption');
    expect(cap.props.numberOfLines).toBe(1);
    expect(cap.props.ellipsizeMode).toBe('tail');
  });
});
