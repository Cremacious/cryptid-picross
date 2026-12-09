import React from 'react';
import { Pressable, View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PaperSurface } from '@/components/atoms';
import { colors, typography, spacing, radius, border, layout } from '@/theme';
import { Region } from '@/engine';

export interface RegionCardProps {
  region: Region;
  progress: { solved: number; total: number };
  isLocked: boolean;
  isComingSoon: boolean;
  onPress: () => void;
  testID?: string;
}

export function RegionCard({ region, progress, isLocked, isComingSoon, onPress, testID }: RegionCardProps) {
  const showLock = isLocked || isComingSoon;
  const subtitle = isComingSoon
    ? 'Coming soon'
    : isLocked
      ? `${progress.total} sightings · locked`
      : `${progress.solved} / ${progress.total} sightings`;

  const pct = progress.total > 0 ? Math.min(1, progress.solved / progress.total) : 0;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${region.name}${isLocked ? ', locked' : ''}`}
      onPress={onPress}
      style={{ marginVertical: spacing.xs + spacing.xxs }}
    >
      <PaperSurface
        material="sheet"
        padding="md"
        style={
          isComingSoon
            ? { borderWidth: border.thin, borderColor: colors.paper.shadow, borderStyle: 'dashed' }
            : undefined
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.touchTarget + spacing.sm }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: radius.md - spacing.xxs,
              backgroundColor: region.tint,
            }}
          />
          <View style={{ flex: 1, gap: spacing.xs + spacing.xxs }}>
            <Text style={{ ...typography.role.cardTitle, color: colors.ink.primary }}>{region.name}</Text>
            {showLock ? (
              <Text style={{ ...typography.role.caption, color: colors.ink.soft }}>{subtitle}</Text>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flex: 1, height: 4, borderRadius: radius.full, backgroundColor: colors.surface.track, overflow: 'hidden' }}>
                  <View style={{ height: 4, width: `${pct * 100}%`, backgroundColor: region.tint }} />
                </View>
                <Text style={{ ...typography.role.caption, fontSize: typography.size.xs, fontVariant: ['tabular-nums'], color: colors.ink.soft }}>
                  {subtitle}
                </Text>
              </View>
            )}
          </View>
          {isLocked && !isComingSoon ? (
            <View
              testID={`${testID}-lock`}
              style={{ paddingHorizontal: spacing.sm + spacing.xs, height: 32, borderRadius: radius.full, backgroundColor: colors.accent.stampRed, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
            >
              <Feather name="lock" size={13} color={colors.paper.highlight} />
              <Text style={{ ...typography.role.label, fontSize: 13, color: colors.paper.highlight }}>Unlock</Text>
            </View>
          ) : (
            <Feather
              testID={showLock ? `${testID}-lock` : `${testID}-chevron`}
              name={showLock ? 'lock' : 'chevron-right'}
              size={20}
              color={colors.ink.faded}
            />
          )}
        </View>
      </PaperSurface>
    </Pressable>
  );
}

export default RegionCard;
