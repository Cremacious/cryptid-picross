import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '@/theme';
import { Region } from '@/engine';
import { useProgressStore, usePurchaseStore } from '@/state';
import { IconButton } from '@/components/atoms';
import { AdBanner, useAdsEnabled } from '@/ads';
import { RegionCard } from '@/components/molecules';

export interface RegionsScreenProps {
  regions: Region[];
  onSelectRegion: (id: string) => void;
  onBack: () => void;
  testID?: string;
}

export function RegionsScreen({ regions, onSelectRegion, onBack, testID }: RegionsScreenProps) {
  const insets = useSafeAreaInsets();
  const adsOn = useAdsEnabled();
  const solved = useProgressStore((s) => s.solved);
  const ownsRegion = usePurchaseStore((s) => s.ownsRegion);

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.surface.ground }}>
      <View style={{ flex: 1, paddingHorizontal: spacing.md + spacing.xs, paddingTop: insets.top + spacing.sm, paddingBottom: (adsOn ? 0 : insets.bottom) + spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={onBack} testID="regions-back" />
        </View>
        <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed, marginTop: spacing.md }}>
          {`${regions.reduce((n, r) => n + r.totalPuzzles, 0)} sightings · ${regions.length} regions`}
        </Text>
        <Text style={{ ...typography.role.screenTitle, color: colors.ink.primary, marginTop: spacing.xs + spacing.xxs }}>
          Expeditions
        </Text>
        <Text style={{ ...typography.role.caption, color: colors.ink.soft, marginTop: spacing.xs, marginBottom: spacing.md }}>
          Choose a region to investigate.
        </Text>
        <ScrollView>
          {regions.map((region) => {
            const solvedCount = region.puzzles.filter((p) => solved[p.id] !== undefined).length;
            const isLocked = !region.isFree && !ownsRegion(region.id);
            return (
              <RegionCard
                key={region.id}
                region={region}
                progress={{ solved: solvedCount, total: region.totalPuzzles }}
                isLocked={isLocked}
                isComingSoon={false}
                onPress={() => onSelectRegion(region.id)}
                testID={`region-${region.id}`}
              />
            );
          })}
        </ScrollView>
      </View>
      <AdBanner />
    </View>
  );
}

export default RegionsScreen;
