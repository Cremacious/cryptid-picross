import React from 'react';
import { View, Text } from 'react-native';
import { PaperSurface } from '@/components/atoms';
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

const SPINE_WIDTH = 8;

export function DividerTab({ regionName, tint, index, total, testID }: DividerTabProps) {
  return (
    <PaperSurface
      material="kraft"
      padding="none"
      testID={testID}
      // Square off the default uniform radius, then round only the top two
      // corners — a "tab" sits flush against the board below it, so only its
      // top edge should read as a cut card. `overflow: 'hidden'` (inherited
      // from PaperSurface's own base style) is what actually clips the
      // spine's square corner into that rounded top-left corner below.
      //
      // Trade-off, not an oversight: that same `overflow: 'hidden'` sits on
      // the identical node that carries `material.kraft`'s cast shadow
      // (RN maps it to `clipsToBounds`, which clips a layer's own shadow on
      // iOS — the defect ToolKey.tsx's `cap` comment calls out, and the
      // reason that atom keeps its lip's shadow off a clipped node). Doing
      // the same split here — shadow on an outer unclipped node, clip on an
      // inner one — would require PaperSurface itself to stop fusing
      // overflow/radius/elevation onto one node, which is out of this
      // task's scope (PaperSurface.tsx isn't a file this task touches). So
      // this tab keeps the clip (it's load-bearing: without it the spine's
      // square corner shows past the rounded one) and accepts that the
      // kraft body's own cast shadow is suppressed on iOS.
      style={{
        borderRadius: 0,
        borderTopLeftRadius: radius.sm,
        borderTopRightRadius: radius.sm,
        overflow: 'hidden',
      }}
    >
      <View style={{ flexDirection: 'row' }}>
        <View
          testID={testID ? `${testID}-spine` : undefined}
          style={{ width: SPINE_WIDTH, backgroundColor: tint, alignSelf: 'stretch' }}
        />
        <PaperSurface
          material="sheet"
          padding="xs"
          testID={testID ? `${testID}-sticker` : undefined}
          style={{ flex: 1 }}
        >
          {/* Both Texts here scale, but capped: this tab's height is
              `CHROME.tab`, a fixed term in the budget that keeps the whole
              puzzle board on screen without a scroll fallback, and these two
              lines are the only things in it that grow. Uncapped, the sticker
              is over its reservation by about 1.23x. */}
          <Text
            maxFontSizeMultiplier={typography.maxChromeScale}
            style={{
              fontFamily: typography.fontFamily.display,
              fontSize: typography.size.xs,
              letterSpacing: typography.letterSpacing.wider,
              textTransform: 'uppercase',
              // The sticker is the light `sheet` material (paper.highlight →
              // paper.aged). ink.primary reads at 11–14:1 against it either
              // way the gradient falls — the dark-label-on-dark-ground defect
              // called out for this task isn't reachable here.
              color: colors.ink.primary,
            }}
          >
            {regionName}
          </Text>
          <Text
            maxFontSizeMultiplier={typography.maxChromeScale}
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 8,
              marginTop: spacing.xxs,
              // Deviation from the brief's literal `colors.ink.faded`: faded
              // ink is documented in colors.ts as "3.9:1 (large text only,
              // >=14pt bold / >=18pt)" against paper.cream. This caption is
              // 8pt — nowhere near that threshold — and against the sheet
              // gradient's darker (paper.aged) end it measures ~3.77:1,
              // under the 4.5:1 AA floor for small text. `ink.soft` clears
              // 7.4–9.6:1 against both ends of the same gradient, so it's
              // used here instead.
              color: colors.ink.soft,
            }}
          >
            {`FILE ${pad3(index)} / ${pad3(total)}`}
          </Text>
        </PaperSurface>
      </View>
    </PaperSurface>
  );
}

export default DividerTab;
