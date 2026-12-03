import { render, screen, fireEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PuzzleCard } from '@/components/molecules';
import { material } from '@/theme';

const flat = (s: unknown) =>
  Array.isArray(s) ? Object.assign({}, ...(s as unknown[]).flat().filter(Boolean)) : (s as Record<string, unknown>);

describe('PuzzleCard', () => {
  it('keeps the solved card lighter than the unsolved one — different gradients, same warm shadow', () => {
    // Solved and unsolved cards are a deliberate `variant` distinction (cream
    // vs aged), not an artifact of the material swap this screen's cards
    // otherwise got — a future edit that collapses them to the same
    // `material="sheet"` gradient should fail this test.
    const { unmount } = render(
      <PuzzleCard puzzleNumber={1} puzzleName="Unsolved" size="5x5" tier="Easy" isSolved={false} onPress={() => {}} testID="unsolved" />,
    );
    const unsolvedColors = screen.UNSAFE_getByType(LinearGradient).props.colors;
    unmount();

    render(
      <PuzzleCard puzzleNumber={1} puzzleName="Solved" size="5x5" tier="Easy" isSolved bestTime={10} onPress={() => {}} testID="solved" />,
    );
    const solvedColors = screen.UNSAFE_getByType(LinearGradient).props.colors;

    expect(solvedColors).not.toEqual(unsolvedColors);

    // Both still carry the same warm cast shadow (elevation.sheet), applied
    // via `style` independently of which gradient `variant` picked — find it
    // on whichever View in the tree carries it (PaperSurface's own node).
    const shadowed = screen.UNSAFE_getAllByType(View).map((v) => flat(v.props.style)).find((s) => s.shadowColor);
    expect(shadowed?.shadowColor).toBe('#8A7443');
    expect(shadowed?.shadowRadius).toBe(material.sheet.elevation.shadowRadius);
  });


  it('hides the name as ??? when unsolved and shows the sighting number', () => {
    render(<PuzzleCard puzzleNumber={1} puzzleName="The Roadside Encounter" size="8x8" tier="Easy" isSolved={false} onPress={() => {}} testID="card" />);
    expect(screen.getByText('???')).toBeTruthy();
    expect(screen.getByText(/SIGHTING\s*001/)).toBeTruthy();
    expect(screen.queryByText('The Roadside Encounter')).toBeNull();
  });

  it('reveals the name, a check, and the best time when solved', () => {
    render(<PuzzleCard puzzleNumber={14} puzzleName="The Colony" size="10x8" tier="Medium" isSolved bestTime={75} bestMistakes={1} onPress={() => {}} testID="card" />);
    expect(screen.getByText('The Colony')).toBeTruthy();
    expect(screen.getByText(/01:15/)).toBeTruthy();
    expect(screen.getByTestId('card-check')).toBeTruthy();
  });

  it('renders a tier badge and calls onPress', () => {
    const onPress = jest.fn();
    render(<PuzzleCard puzzleNumber={2} puzzleName="???" size="5x5" tier="Expert" isSolved={false} onPress={onPress} testID="card" />);
    expect(screen.getByText('Expert')).toBeTruthy();
    fireEvent.press(screen.getByTestId('card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows best time without mistakes count when bestMistakes is undefined', () => {
    render(<PuzzleCard puzzleNumber={3} puzzleName="Solved Puzzle" size="8x10" tier="Hard" isSolved bestTime={125} onPress={() => {}} testID="card" />);
    expect(screen.getByText(/02:05/)).toBeTruthy();
    expect(screen.queryByText(/mistakes/)).toBeNull();
    expect(screen.getByTestId('card-check')).toBeTruthy();
  });
});
