import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '@/theme';
import { Region } from '@/engine';
import { useProgressStore } from '@/state';
import { IconButton } from '@/components/atoms';
import { AdBanner, useAdsEnabled } from '@/ads';
import { PuzzleCard } from '@/components/molecules';

export interface PuzzleListScreenProps {
  region: Region;
  onSelectPuzzle: (id: string) => void;
  onBack: () => void;
  testID?: string;
}

export function PuzzleListScreen({ region, onSelectPuzzle, onBack, testID }: PuzzleListScreenProps) {
  const insets = useSafeAreaInsets();
  const adsOn = useAdsEnabled();
  const solved = useProgressStore((s) => s.solved);

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.surface.ground }}>
      <View style={{ flex: 1, paddingHorizontal: spacing.md + spacing.xs, paddingTop: insets.top + spacing.sm, paddingBottom: (adsOn ? 0 : insets.bottom) + spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={onBack} testID="list-back" />
        </View>
        <Text style={{ ...typography.role.screenTitle, color: colors.ink.primary, marginTop: spacing.md }}>
          {region.name}
        </Text>
        <Text style={{ ...typography.role.caption, color: colors.ink.soft, marginTop: spacing.xs, marginBottom: spacing.md }}>
          {region.tagline}
        </Text>
        <ScrollView>
          {region.puzzles.map((p) => {
            const entry = solved[p.id];
            const isSolved = entry !== undefined;
            const cols = p.grid[0]?.length ?? 0;
            const rows = p.grid.length;
            return (
              <PuzzleCard
                key={p.id}
                puzzleNumber={p.metadata.order}
                puzzleName={isSolved ? p.name : '???'}
                size={`${cols}x${rows}`}
                tier={p.difficulty.tier}
                isSolved={isSolved}
                bestTime={entry?.time}
                bestMistakes={entry?.mistakes}
                onPress={() => onSelectPuzzle(p.id)}
                testID={`puzzle-${p.id}`}
              />
            );
          })}
        </ScrollView>
      </View>
      <AdBanner />
    </View>
  );
}

export default PuzzleListScreen;
