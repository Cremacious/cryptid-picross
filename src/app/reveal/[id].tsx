import React from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, typography, spacing } from '@/theme';
import { getPuzzleById, getSampleRegion } from '@/content/sampleRegions';
import { useProgressStore } from '@/state';
import { RevealScreen } from '@/components/screens';
import { safeBack } from '@/utils/safeBack';
import { maybeShowInterstitialAfterSolve } from '@/ads';

export default function RevealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const puzzle = typeof id === 'string' ? getPuzzleById(id) : undefined;
  const entry = useProgressStore((s) => (typeof id === 'string' ? s.solved[id] : undefined));

  if (!puzzle) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface.night, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}>
        <Text style={{ ...typography.role.body, color: colors.surface.nightText, textAlign: 'center' }}>
          No case file found for this sighting.
        </Text>
      </View>
    );
  }

  const regionId = puzzle.metadata.regionId;
  const region = getSampleRegion(regionId);
  const index = region ? region.puzzles.findIndex((p) => p.id === puzzle.id) : -1;
  const next = region && index >= 0 ? region.puzzles[index + 1] : undefined;

  // Full-screen ads only ever land here: after the reveal, before the next
  // screen. maybeShow… resolves at once when no ad is due.
  const leave = (go: () => void) => {
    void maybeShowInterstitialAfterSolve().finally(go);
  };

  return (
    <RevealScreen
      puzzle={puzzle}
      bestTime={entry?.time}
      onNext={next ? () => leave(() => router.replace(`/puzzle/${next.id}`)) : undefined}
      onBackToSelection={() => leave(() => safeBack(router, `/region/${regionId}`))}
    />
  );
}
