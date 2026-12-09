import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius, layout, elevation } from '@/theme';
import { Button, IconButton } from '@/components/atoms';
import { AdBanner, useAdsEnabled } from '@/ads';

export interface MainMenuScreenProps {
  onBegin: () => void;
  onContinue: () => void;
  onSettings: () => void;
  showContinue: boolean;
  /** Puzzles solved across all regions — drives the progress card. */
  solvedCount: number;
  /** The catalogue total (300 today). Always derived by the caller, never hardcoded here. */
  totalCount: number;
  testID?: string;
}

/**
 * Home (Modern Case File, Dec 2026): a title row with a settings button, one
 * progress card, and a dark hero card that carries the primary action —
 * "Resume" when there is history, "Open case files" when there is not.
 */
export function MainMenuScreen({
  onBegin,
  onContinue,
  onSettings,
  showContinue,
  solvedCount,
  totalCount,
  testID,
}: MainMenuScreenProps) {
  const insets = useSafeAreaInsets();
  const adsOn = useAdsEnabled();
  const pct = totalCount > 0 ? Math.min(1, solvedCount / totalCount) : 0;

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.surface.ground }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: spacing.md + spacing.xs,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: (adsOn ? 0 : insets.bottom) + spacing.lg,
          gap: spacing.md + spacing.xs,
          width: '100%',
          maxWidth: layout.maxContentWidth,
          alignSelf: 'center',
        }}
      >
        {/* Title row */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.xs + spacing.xxs }}>
            <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed }}>Field Guide · Vol. I</Text>
            <Text style={{ ...typography.role.screenTitle, color: colors.ink.primary }}>
              {`Picross:${'\n'}Cryptozoology`}
            </Text>
          </View>
          <IconButton icon="settings" accessibilityLabel="Settings" onPress={onSettings} testID="menu-settings" size={20} />
        </View>

        {/* Progress card */}
        <View
          testID="menu-book"
          style={{
            backgroundColor: colors.surface.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.surface.hairline,
            padding: spacing.md,
            gap: spacing.sm + spacing.xxs,
            ...elevation.sheet,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ ...typography.role.label, color: colors.ink.primary }}>Sightings confirmed</Text>
            <Text
              testID="menu-book-stamp"
              style={{ ...typography.role.label, fontVariant: ['tabular-nums'], color: colors.ink.primary }}
            >
              {`${solvedCount} / ${totalCount}`}
            </Text>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: totalCount, now: solvedCount }}
            style={{ height: 8, borderRadius: radius.full, backgroundColor: colors.surface.track, overflow: 'hidden' }}
          >
            <View style={{ height: 8, width: `${pct * 100}%`, backgroundColor: colors.field.moss, borderRadius: radius.full }} />
          </View>
        </View>

        {/* Hero card: the one primary action */}
        <View
          style={{
            backgroundColor: colors.ink.primary,
            borderRadius: radius.xl,
            padding: spacing.md + spacing.xxs,
            gap: spacing.md,
          }}
        >
          <Text style={{ ...typography.role.eyebrow, color: colors.accent.candleGlow }}>
            {showContinue ? 'Continue investigation' : 'New investigation'}
          </Text>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ fontFamily: typography.fontFamily.display, fontSize: 22, lineHeight: 22 * typography.lineHeight.snug, color: colors.paper.highlight }}>
              {showContinue ? 'Pick up where you left off' : 'Something is out there'}
            </Text>
            <Text style={{ ...typography.role.caption, color: colors.surface.nightMuted }}>
              {showContinue
                ? 'Your last case file is still open.'
                : `${totalCount} sightings are waiting to be confirmed.`}
            </Text>
          </View>
          {showContinue ? (
            <Button label="Resume" variant="primary" fullWidth onPress={onContinue} testID="menu-continue" />
          ) : (
            <Button label="Open case files" variant="primary" fullWidth onPress={onBegin} testID="menu-begin" />
          )}
        </View>

        {showContinue ? (
          <Button label="Browse region files" variant="secondary" fullWidth onPress={onBegin} testID="menu-begin" />
        ) : null}
      </ScrollView>
      <AdBanner />
    </View>
  );
}

export default MainMenuScreen;
