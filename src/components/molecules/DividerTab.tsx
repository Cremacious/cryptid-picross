import React from 'react';
import { View, Text } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * The file-divider tab that sits above the board on the puzzle screen.
 *
 * A kraft body, a spine painted in the region's own tint, and a typed
 * sticker carrying the region name and the player's real position in it
 * (e.g. "FILE 028 / 060") — a label that says something true, instead of
 * repeating "CASE FILE" at the player.
 *
 * Deliberate deviation from the design spec: the spec has this component
 * resolve its own tint from a region id. It does not — the caller passes
 * `tint`. Resolving it internally would mean a presentational UI molecule
 * importing `@/content`, coupling it to the 300-puzzle catalogue and making
 * it untestable in isolation. The caller (Task 11's PuzzlePlayScreen) already
 * holds the `Region` record, so passing the tint costs it nothing.
 */
export interface DividerTabProps {
  regionName: string;
  /** The region's own tint, read from region JSON by the caller. */
  tint: string;
  /** 1-based position of this puzzle in the region. */
  index: number;
  total: number;
  testID?: string;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

const DOT = 10;

/**
 * Modern Case File (Dec 2026): the divider tab is now a flat pill — a dot in
 * the region's tint, the region name, and the player's real position in it.
 * Same contract and testIDs as the old kraft tab (`-spine` is the dot,
 * `-sticker` the label group) so callers and the CHROME budget are unchanged.
 */
export function DividerTab({ regionName, tint, index, total, testID }: DividerTabProps) {
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.xs + spacing.xxs,
        paddingHorizontal: spacing.md - spacing.xxs,
        borderRadius: radius.full,
        backgroundColor: colors.surface.card,
        borderWidth: 1,
        borderColor: colors.surface.hairline,
      }}
    >
      <View
        testID={testID ? `${testID}-spine` : undefined}
        style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: tint }}
      />
      <View testID={testID ? `${testID}-sticker` : undefined} style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
        {/* Capped, not frozen: this pill's height is CHROME.tab, a fixed
            term in the budget that keeps the whole board on screen. */}
        <Text
          maxFontSizeMultiplier={typography.maxChromeScale}
          numberOfLines={1}
          style={{
            fontFamily: typography.fontFamily.ui,
            fontWeight: typography.weight.semibold,
            fontSize: typography.size.xs,
            color: colors.ink.primary,
          }}
        >
          {regionName}
        </Text>
        <Text
          maxFontSizeMultiplier={typography.maxChromeScale}
          style={{
            fontFamily: typography.fontFamily.ui,
            fontWeight: typography.weight.medium,
            fontVariant: ['tabular-nums'],
            fontSize: typography.size.xs,
            color: colors.ink.soft,
          }}
        >
          {`${pad3(index)} / ${pad3(total)}`}
        </Text>
      </View>
    </View>
  );
}

export default DividerTab;
