import { render, screen, fireEvent } from '@testing-library/react-native';
import { OnboardingScreen } from '@/components/screens';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

const setup = (over: Partial<React.ComponentProps<typeof OnboardingScreen>> = {}) => {
  const props = { onStartTutorial: jest.fn(), onSkip: jest.fn(), ...over };
  render(<OnboardingScreen {...props} />);
  return props;
};

describe('OnboardingScreen (first-launch intro)', () => {
  it('starts on page one of three', () => {
    setup();
    expect(screen.getByText(/Every sighting/)).toBeTruthy();
    expect(screen.getByLabelText('Page 1 of 3')).toBeTruthy();
  });

  it('walks forward with Continue, and back with the back control', () => {
    setup();
    fireEvent.press(screen.getByTestId('onboarding-next'));
    expect(screen.getByLabelText('Page 2 of 3')).toBeTruthy();
    fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(screen.getByLabelText('Page 1 of 3')).toBeTruthy();
  });

  it('Skip jumps to the tutorial-or-play choice instead of leaving', () => {
    const p = setup();
    fireEvent.press(screen.getByTestId('onboarding-skip'));
    expect(screen.getByLabelText('Page 3 of 3')).toBeTruthy();
    expect(p.onSkip).not.toHaveBeenCalled();
  });

  it('offers the tutorial', () => {
    const p = setup();
    fireEvent.press(screen.getByTestId('onboarding-tutorial'));
    expect(p.onStartTutorial).toHaveBeenCalledTimes(1);
  });

  it('lets players who know the game go straight in', () => {
    const p = setup();
    fireEvent.press(screen.getByTestId('onboarding-play'));
    expect(p.onSkip).toHaveBeenCalledTimes(1);
  });

  it('shows Close instead of Skip when replayed from Settings', () => {
    const onClose = jest.fn();
    setup({ onClose });
    expect(screen.getByText('Close')).toBeTruthy();
    fireEvent.press(screen.getByTestId('onboarding-skip'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('explains clues with a worked example', () => {
    setup();
    expect(screen.getByTestId('onboarding-example')).toBeTruthy();
  });
});
