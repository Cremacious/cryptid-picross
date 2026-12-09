import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';
import { useSettingsStore, useProgressStore } from '@/state';
import { IconButton, Button, Divider, PaperSurface } from '@/components/atoms';
import { ModeToggle, ToggleRow } from '@/components/molecules';
import { useAdsEnabled } from '@/ads';

export interface SettingsScreenProps {
  onBack: () => void;
  /** Runs the real store restore. Supplied by the settings route. */
  onRestore?: () => void;
  /** Result message from the last restore attempt, shown beneath the button. */
  restoreStatus?: string | null;
  /** Disables the restore button while a restore is in flight. */
  restoreBusy?: boolean;
  /** Replays the interactive tutorial. */
  onHowToPlay?: () => void;
  /** Replays the first-launch intro. */
  onReplayIntro?: () => void;
  /** Opens the $1.99 unlock, which also removes ads. Shown only while ads are on. */
  onRemoveAds?: () => void;
  /** Re-opens Google's ad consent form. Shown only while ads are on. */
  onAdPrivacy?: () => void;
  testID?: string;
}

const APP_VERSION = '1.0.0';

function SectionLabel({ children }: { children: React.ReactNode }) {
  // Every section label sits inside a `material="sheet"` card. ink.faded
  // measures 3.77:1 on that material's aged stop — under AA for this sm
  // label. ink.soft clears 7.38:1 there, the same fix DividerTab already
  // applies on the same material for the same reason.
  return (
    <Text style={{ ...typography.role.eyebrow, color: colors.ink.soft, marginBottom: spacing.sm + spacing.xxs }}>
      {children}
    </Text>
  );
}

function LinkRow({
  icon,
  label,
  description,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  description: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${description}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 56,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ width: 36, height: 36, borderRadius: radius.sm + 5, backgroundColor: colors.clue.focusBg, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={icon} size={18} color={colors.accent.stampRed} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ ...typography.role.label, color: colors.ink.primary }}>{label}</Text>
        <Text style={{ ...typography.role.caption, color: colors.ink.soft }}>{description}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.ink.faded} />
    </Pressable>
  );
}

export function SettingsScreen({ onBack, onRestore, restoreStatus, restoreBusy, onHowToPlay, onReplayIntro, onRemoveAds, onAdPrivacy, testID }: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const adsOn = useAdsEnabled();
  const mode = useSettingsStore((s) => s.mode);
  const setMode = useSettingsStore((s) => s.setMode);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const setReduceMotion = useSettingsStore((s) => s.setReduceMotion);
  const highlightLines = useSettingsStore((s) => s.highlightLines ?? true);
  const setHighlightLines = useSettingsStore((s) => s.setHighlightLines);
  const solvedCount = useProgressStore((s) => Object.keys(s.solved).length);
  const clearAll = useProgressStore((s) => s.clearAll);

  const [confirmClear, setConfirmClear] = useState(false);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAll();
    setConfirmClear(false);
  };

  return (
    <ScrollView testID={testID} style={{ flex: 1, backgroundColor: colors.surface.ground }} contentContainerStyle={{ paddingHorizontal: spacing.md + spacing.xs, paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="back" accessibilityLabel="Back" onPress={onBack} testID="settings-back" />
        <Text style={{ ...typography.role.screenTitle, fontSize: typography.size.xl, color: colors.ink.primary, marginLeft: spacing.md }}>
          Settings
        </Text>
      </View>

      {onHowToPlay || onReplayIntro ? (
        <PaperSurface material="sheet" padding="md">
          <SectionLabel>Learn</SectionLabel>
          {onHowToPlay ? (
            <LinkRow icon="play" label="How to play" description="Replay the interactive tutorial" onPress={onHowToPlay} testID="settings-how-to-play" />
          ) : null}
          {onHowToPlay && onReplayIntro ? <Divider /> : null}
          {onReplayIntro ? (
            <LinkRow icon="book-open" label="Watch the intro again" description="The three welcome screens" onPress={onReplayIntro} testID="settings-replay-intro" />
          ) : null}
        </PaperSurface>
      ) : null}

      <PaperSurface material="sheet" padding="md">
        <SectionLabel>Investigation style</SectionLabel>
        <ModeToggle mode={mode} onChange={setMode} testID="settings-mode" />
        <Divider />
        <ToggleRow
          label="Highlight row and column"
          description="Shade the lines under your finger"
          value={highlightLines}
          onValueChange={setHighlightLines}
          testID="settings-highlight"
        />
      </PaperSurface>

      <PaperSurface material="sheet" padding="md">
        <SectionLabel>Sound &amp; Haptics</SectionLabel>
        <ToggleRow label="Sound" description="Ambient and effects" value={soundEnabled} onValueChange={setSoundEnabled} testID="settings-sound" />
        <Divider />
        <ToggleRow label="Haptics" description="Vibration feedback" value={hapticsEnabled} onValueChange={setHapticsEnabled} testID="settings-haptics" />
      </PaperSurface>

      <PaperSurface material="sheet" padding="md">
        <SectionLabel>Accessibility</SectionLabel>
        <ToggleRow label="Reduce Motion" description="Calmer animations" value={reduceMotion} onValueChange={setReduceMotion} testID="settings-reduce-motion" />
      </PaperSurface>

      <PaperSurface material="sheet" padding="md">
        <SectionLabel>Field data</SectionLabel>
        <Text style={{ ...typography.role.body, color: colors.ink.soft, marginBottom: spacing.sm + spacing.xs }}>
          {`${solvedCount} sighting${solvedCount === 1 ? '' : 's'} confirmed`}
        </Text>
        <Button
          label={confirmClear ? 'Tap again to confirm' : 'Clear all data'}
          variant="danger"
          fullWidth
          onPress={handleClear}
          testID="settings-clear"
        />
      </PaperSurface>

      <PaperSurface material="sheet" padding="md">
        <SectionLabel>Purchases</SectionLabel>
        {adsOn && onRemoveAds ? (
          <>
            <LinkRow icon="slash" label="Remove ads" description="One-time unlock: every region, no ads" onPress={onRemoveAds} testID="settings-remove-ads" />
            <Divider />
          </>
        ) : null}
        {adsOn && onAdPrivacy ? (
          <>
            <LinkRow icon="shield" label="Ad privacy choices" description="Change how ads use your data" onPress={onAdPrivacy} testID="settings-ad-privacy" />
            <Divider />
          </>
        ) : null}
        <Button
          label={restoreBusy ? 'Restoring…' : 'Restore purchases'}
          variant="secondary"
          fullWidth
          disabled={restoreBusy || !onRestore}
          onPress={onRestore ?? (() => {})}
          testID="settings-restore"
        />
        {restoreStatus ? (
          // ink.faded measures 3.77:1 on this card's sheet material (the aged
          // stop) — under AA for this sm caption. ink.soft clears 7.38:1 there.
          <Text
            testID="settings-restore-status"
            style={{ ...typography.role.caption, color: colors.ink.soft, textAlign: 'center', marginTop: spacing.sm }}
          >
            {restoreStatus}
          </Text>
        ) : null}
      </PaperSurface>

      <Text style={{ ...typography.role.caption, fontSize: typography.size.xs, color: colors.ink.soft, textAlign: 'center', marginTop: spacing.sm }}>
        {`Picross: Cryptozoology · v${APP_VERSION}`}
      </Text>
    </ScrollView>
  );
}

export default SettingsScreen;
