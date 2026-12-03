import { render, screen, fireEvent } from '@testing-library/react-native';
import { MainMenuScreen } from '@/components/screens';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

const noop = () => {};

const baseProps = {
  onBegin: noop,
  onContinue: noop,
  onSettings: noop,
  showContinue: false,
  solvedCount: 0,
  totalCount: 300,
  testID: 'menu',
};

describe('MainMenuScreen', () => {
  it('renders the title and the Begin + Settings entries', () => {
    render(<MainMenuScreen {...baseProps} />);
    expect(screen.getByText(/PICROSS/i)).toBeTruthy();
    expect(screen.getByTestId('menu-begin')).toBeTruthy();
    expect(screen.getByTestId('menu-settings')).toBeTruthy();
  });

  it('hides Continue when there is no history', () => {
    render(<MainMenuScreen {...baseProps} />);
    expect(screen.queryByTestId('menu-continue')).toBeNull();
  });

  it('shows Continue and calls it when history exists', () => {
    const onContinue = jest.fn();
    render(<MainMenuScreen {...baseProps} onContinue={onContinue} showContinue />);
    fireEvent.press(screen.getByTestId('menu-continue'));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('calls onBegin and onSettings from their entries', () => {
    const onBegin = jest.fn();
    const onSettings = jest.fn();
    render(<MainMenuScreen {...baseProps} onBegin={onBegin} onSettings={onSettings} />);
    fireEvent.press(screen.getByTestId('menu-begin'));
    fireEvent.press(screen.getByTestId('menu-settings'));
    expect(onBegin).toHaveBeenCalledTimes(1);
    expect(onSettings).toHaveBeenCalledTimes(1);
  });
});

describe('main menu field book', () => {
  it('renders the field book between the title and the actions', () => {
    render(<MainMenuScreen {...baseProps} />);
    expect(screen.getByTestId('menu-book')).toBeTruthy();
  });

  it('shows how far the investigation has got', () => {
    render(<MainMenuScreen {...baseProps} solvedCount={6} totalCount={300} />);
    expect(screen.getByText('6 / 300 SIGHTINGS')).toBeTruthy();
  });
});
