import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { colors, typography, spacing, radius, layout, elevation } from '@/theme';
import { Button, PaperSurface, Stamp } from '@/components/atoms';

export interface MainMenuScreenProps {
  onBegin: () => void;
  onContinue: () => void;
  onSettings: () => void;
  showContinue: boolean;
  /** Puzzles solved across all regions — drives the field book's tally. */
  solvedCount: number;
  /** The catalogue total (300 today). Always derived by the caller, never hardcoded here. */
  totalCount: number;
  testID?: string;
}

export function MainMenuScreen({
  onBegin,
  onContinue,
  onSettings,
  showContinue,
  solvedCount,
  totalCount,
  testID,
}: MainMenuScreenProps) {
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.paper.cream }}>
      {/* `flexGrow: 1` + `justifyContent: 'space-between'` on the content
          container reproduces the old plain-`View` layout exactly when
          everything fits (title, book and buttons spread across the
          screen) — but on a short device the fixed 340pt-tall book no
          longer has room to share a `space-between` row with the button
          stack without the two overlapping (iPhone SE's 667pt height
          leaves ~460pt once the book and its padding are accounted for,
          less than the book's own height). Once content exceeds the
          viewport, `flexGrow` stops adding free space to distribute, so
          `space-between` degrades to ordinary top-to-bottom stacking and
          the ScrollView lets the player reach the buttons by scrolling
          instead of the book sitting on top of them. The explicit `gap`
          is a floor under that degraded case: with zero free space,
          "space-between" abuts the blocks with no margin at all, and the
          book's own `-1.5deg` rotation then grows its *rendered* bounding
          box past its 340pt flow height (a rotated rectangle's bounding
          box is strictly larger than the unrotated one), so without a
          gap its corner visibly bled into the Continue button by a few
          points on an SE-height screen. */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <View style={{ alignItems: 'center', marginTop: spacing['3xl'], gap: spacing.xs }}>
          <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.sm, letterSpacing: typography.letterSpacing.wider, color: colors.accent.candleGlow, textTransform: 'uppercase' }}>
            Field Guide
          </Text>
          <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size['2xl'], letterSpacing: typography.letterSpacing.wide, color: colors.ink.primary, textAlign: 'center', textTransform: 'uppercase' }}>
            {`Picross${'\n'}Cryptozoology`}
          </Text>
          <Text style={{ fontFamily: typography.fontFamily.bodyItalic, fontStyle: 'italic', fontSize: typography.size.sm, color: colors.ink.faded, marginTop: spacing.xs }}>
            Est. 1974 · Vol. I
          </Text>
        </View>

        {/* The field book — the home screen's one hero object, and what the
            "nothing floats" rule exists to demonstrate: a cast shadow lives on
            this outer, unclipped wrapper, while the PaperSurface inside is
            handed `elevation.pressed` to suppress its own (clipped) copy.
            PaperSurface fuses `overflow: 'hidden'` (clips its gradient + grain
            to the radius) onto the same node as its material's elevation, and
            RN maps that overflow to iOS `clipsToBounds`, which clips a layer's
            own shadow — the same split ToolKey/PuzzleToolbar/Polaroid make. */}
        <View
          testID="menu-book"
          style={[
            {
              width: layout.book.width,
              height: layout.book.height,
              borderRadius: radius.md,
              backgroundColor: colors.paper.aged,
              transform: [{ rotate: '-1.5deg' }],
            },
            elevation.sheet,
          ]}
        >
          <PaperSurface material="sheet" padding="lg" style={[elevation.pressed, { flex: 1 }]}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-around' }}>
              {/* Fixed-size chrome (the book's box is a constant 260x340 from
                  `layout.book`), so this label is capped at Task 11's
                  `maxChromeScale` rather than left to scale freely — the same
                  reasoning as ToolKey's caption. The Stamp below keeps its own
                  existing `allowFontScaling={false}` convention; this text is
                  new, so it gets the cap instead of the older hard freeze. */}
              <Text
                allowFontScaling
                maxFontSizeMultiplier={typography.maxChromeScale}
                style={{
                  fontFamily: typography.fontFamily.display,
                  fontSize: typography.size.sm,
                  letterSpacing: typography.letterSpacing.wider,
                  color: colors.ink.primary,
                  textTransform: 'uppercase',
                }}
              >
                Case Log
              </Text>
              {/* A progress tally, not a win — deliberately not `state`
                  ('unverified' | 'confirmed' reads as the puzzle win moment).
                  `ink` keeps it muted rather than borrowing the oxblood used
                  for Expert/destructive accents. */}
              <Stamp
                text={`${solvedCount} / ${totalCount} SIGHTINGS`}
                color="ink"
                size="sm"
                rotation={-3}
                testID="menu-book-stamp"
              />
              <Text
                allowFontScaling
                maxFontSizeMultiplier={typography.maxChromeScale}
                style={{
                  fontFamily: typography.fontFamily.bodyItalic,
                  fontStyle: 'italic',
                  fontSize: typography.size.xs,
                  color: colors.ink.soft,
                  textAlign: 'center',
                }}
              >
                Sightings logged to date
              </Text>
            </View>
          </PaperSurface>
        </View>

        <View style={{ width: '100%', gap: spacing.md, marginBottom: spacing['2xl'] }}>
          {showContinue ? (
            <Button label="Continue" variant="primary" fullWidth onPress={onContinue} testID="menu-continue" />
          ) : null}
          <Button
            label="Begin Investigation"
            variant={showContinue ? 'secondary' : 'primary'}
            fullWidth
            onPress={onBegin}
            testID="menu-begin"
          />
          <Button label="Settings" variant="secondary" fullWidth onPress={onSettings} testID="menu-settings" />
        </View>
      </ScrollView>
    </View>
  );
}

export default MainMenuScreen;
