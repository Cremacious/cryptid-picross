import React from 'react';
import { View, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';
import { Puzzle } from '@/engine';
import { Stamp, Button } from '@/components/atoms';
import { Polaroid, FieldEntryCard } from '@/components/molecules';
import { formatTime } from '@/utils/formatTime';

export interface RevealScreenProps {
  puzzle: Puzzle;
  bestTime?: number;
  isNewBest?: boolean;
  onNext?: () => void;
  onBackToSelection: () => void;
  testID?: string;
}

export function RevealScreen({ puzzle, bestTime, isNewBest = false, onNext, onBackToSelection, testID }: RevealScreenProps) {
  const insets = useSafeAreaInsets();
  const stampText = puzzle.difficulty.tier === 'Expert' ? 'Classified File' : 'Sighting Confirmed';
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.surface.night, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md }}
      >
        <Stamp text={stampText} color="red" animateIn />
        <Polaroid grid={puzzle.grid} caption={`${puzzle.name} · ${puzzle.subtitle}`} />
        {isNewBest && bestTime !== undefined ? (
          <View style={{ paddingHorizontal: spacing.sm + spacing.xs, paddingVertical: spacing.xs + spacing.xxs, borderRadius: radius.full, backgroundColor: colors.surface.nightCard }}>
            <Text style={{ ...typography.role.label, fontSize: 13, color: colors.accent.candleGlow }}>
              {`★ New best · ${formatTime(bestTime)}`}
            </Text>
          </View>
        ) : null}
        <FieldEntryCard entry={puzzle.entry} variant="reveal" />
      </ScrollView>

      {/* Fixed action footer on the night ground, so both actions stay on screen
          no matter how tall the polaroid/case file is. */}
      <View
        style={{ paddingHorizontal: spacing.md + spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm + spacing.xxs }}
      >
        {onNext ? (
          <Button label="Next sighting" variant="primary" fullWidth onPress={onNext} testID="reveal-next" />
        ) : null}
        <Button
          label="Back to the list"
          variant={onNext ? 'quiet' : 'primary'}
          fullWidth
          onPress={onBackToSelection}
          testID="reveal-back"
        />
      </View>
    </View>
  );
}

export default RevealScreen;
