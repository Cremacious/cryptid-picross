import React, { useCallback, useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius, border, elevation } from '@/theme';
import { Puzzle } from '@/engine';
import { useUiStore, useProgressStore, MISTAKE_LIMIT } from '@/state';
import { IconButton, Button, PaperSurface, Stamp } from '@/components/atoms';
import { TierBadge, DividerTab } from '@/components/molecules';
import { PuzzleGrid, PuzzleToolbar } from '@/components/organisms';
import { formatTime } from '@/utils/formatTime';

export interface PuzzlePlayScreenProps {
  puzzle: Puzzle;
  mode: 'cozy' | 'classic';
  onExit: () => void;
  onSolved?: (time: number, mistakes: number) => void;
  /** Region.name, e.g. "The Pacific Northwest". */
  regionName: string;
  /** Region.tint — the divider tab's spine colour. */
  regionTint: string;
  /** 1-based position of this puzzle in its region. */
  indexInRegion: number;
  regionTotal: number;
}

const HINT_LIMIT = 3;

const pad3 = (n: number) => String(n).padStart(3, '0');

/**
 * The puzzle screen (Modern Case File, Dec 2026).
 *
 * Flat ground, the board on one rounded card, and every non-board element —
 * region pill, title row, status chips, tool bar — budgeted in `CHROME` so the
 * whole board always fits without scrolling. The owner's note for this screen
 * was "the grid itself needs to be large and the focus as much as possible".
 *
 * The ground is a full-bleed `PaperSurface` (kraft = the flat app ground); the
 * safe-area padding sits on the inner `play-rows` column so the ground bleeds
 * under the notch and the home indicator.
 */
export function PuzzlePlayScreen({
  puzzle,
  mode,
  onExit,
  onSolved,
  regionName,
  regionTint,
  indexInRegion,
  regionTotal,
}: PuzzlePlayScreenProps) {
  const tool = useUiStore((s) => s.tool);
  const setTool = useUiStore((s) => s.setTool);
  const undo = useUiStore((s) => s.undo);
  const tap = useUiStore((s) => s.tap);
  const historyLength = useUiStore((s) => s.history.length);
  const errors = useUiStore((s) => s.errors);
  const status = useUiStore((s) => s.status);
  const startedAt = useUiStore((s) => s.startedAt);
  const cellState = useUiStore((s) => s.cellState);
  const reset = useUiStore((s) => s.reset);
  const heartsLeft = Math.max(0, MISTAKE_LIMIT - errors);
  const insets = useSafeAreaInsets();

  // The one number `computeGridLayout` cannot work out for itself: this screen
  // lays out inside the safe area, but `useWindowDimensions()` inside
  // PuzzleGrid reports the full screen height. Without this the board is
  // sized for 81–93pt it does not have on every notched iPhone, and with no
  // scroll fallback its bottom rows land under the tray.
  const safeArea = insets.top + insets.bottom;

  const [hintsRemaining, setHintsRemaining] = useState(HINT_LIMIT);

  // Live timer (stops at win).
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (status === 'won' || status === 'lost' || startedAt == null) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [status, startedAt]);
  const elapsed = startedAt != null ? Math.max(0, Math.floor((nowMs - startedAt) / 1000)) : 0;

  const handleWin = useCallback(
    (time: number, mistakes: number) => {
      useProgressStore.getState().markSolved(puzzle.id, { time, mistakes });
      onSolved?.(time, mistakes);
    },
    [puzzle.id, onSolved],
  );

  const handleHint = useCallback(() => {
    if (hintsRemaining <= 0) return;
    const grid = puzzle.grid;
    for (let r = 0; r < grid.length; r += 1) {
      for (let c = 0; c < grid[r].length; c += 1) {
        if (grid[r][c] === 1 && cellState[r]?.[c] !== 1) {
          tap(r, c, 'fill');
          setHintsRemaining((h) => h - 1);
          return;
        }
      }
    }
  }, [hintsRemaining, puzzle.grid, cellState, tap]);

  // Status chips: flat pills on the ground (Modern Case File).
  const chip = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + spacing.xs,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radius.full,
    backgroundColor: colors.surface.card,
    borderWidth: border.hairline,
    borderColor: colors.surface.hairline,
  };
  const statusLabel = {
    fontFamily: typography.fontFamily.ui,
    fontWeight: typography.weight.medium,
    fontSize: typography.size.xs,
    color: colors.ink.soft,
  };

  return (
    <PaperSurface
      material="kraft"
      padding="none"
      testID="play-folder"
      // `borderRadius: 0` because this surface is the device rectangle, not a
      // cut card — PaperSurface's default `radius.md` would notch all four
      // screen corners and show the page through them. `elevation.pressed`
      // because the folder is the bottom-most surface on the screen: there is
      // nothing underneath for it to cast onto, and material.kraft's `raised`
      // lift would be a full-screen shadow layer that never renders.
      style={{ flex: 1, borderRadius: 0, ...elevation.pressed }}
    >
      {/* The five chrome rows, in `CHROME`'s own order: tab, header, status,
          board, tray. Every margin between them is a term in
          `CHROME_PADDING.gaps`, which is hand-summed and cannot see a sixth
          row being added — so PuzzlePlayScreen.test.tsx asserts this node's
          child count, and a new row fails that test instead of silently
          pushing the board's bottom cells under the tray. */}
      <View
        testID="play-rows"
        style={{
          flex: 1,
          paddingTop: insets.top + spacing.xs,
          paddingBottom: insets.bottom + spacing.xs,
        }}
      >
        {/* The divider tab — a tab, so it is cut to its label and sits flush
            left rather than spanning the folder. */}
        <View style={{ paddingHorizontal: spacing.md, alignItems: 'center' }}>
          <DividerTab
            testID="play-tab"
            regionName={regionName}
            tint={regionTint}
            index={indexInRegion}
            total={regionTotal}
          />
        </View>

        {/* Title row — on the folder, not on the card. */}
        <View
          testID="play-header"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            marginTop: spacing.xs,
          }}
        >
          <IconButton icon="back" variant="default" accessibilityLabel="Back" onPress={onExit} testID="play-back" />
          <View style={{ flex: 1, minWidth: 0 }}>
            {/* Title and subtitle scale, but capped: this row's height is
                CHROME.header, a fixed term in the board's budget. */}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.display,
                fontSize: typography.size.lg,
                lineHeight: typography.size.lg * typography.lineHeight.tight,
                color: colors.ink.primary,
              }}
            >
              {`Sighting ${pad3(puzzle.metadata.order)}`}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.ui,
                fontSize: typography.size.xs,
                // Pinned so CHROME.header does not move with font metrics.
                lineHeight: typography.size.xs * typography.lineHeight.normal,
                color: colors.ink.soft,
              }}
            >
              {puzzle.subtitle}
            </Text>
          </View>
          <TierBadge tier={puzzle.difficulty.tier} />
        </View>

        {/* Status chips: lives and elapsed time as two flat pills. */}
        <View
          testID="play-status"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            marginTop: spacing.xs,
            marginHorizontal: spacing.md,
          }}
        >
          <View style={chip}>
            <Text maxFontSizeMultiplier={typography.maxChromeScale} style={statusLabel}>
              Lives
            </Text>
            {/* State is carried by the glyph (solid vs outline) and a spoken
                count, not by colour alone. */}
            <View
              testID="play-lives"
              accessibilityLabel={`${heartsLeft} of ${MISTAKE_LIMIT} mistakes remaining`}
              style={{ flexDirection: 'row', gap: spacing.xxs }}
            >
              {Array.from({ length: MISTAKE_LIMIT }).map((_, i) => (
                <Text
                  key={i}
                  testID={`heart-${i}`}
                  maxFontSizeMultiplier={typography.maxChromeScale}
                  style={{
                    fontSize: typography.size.sm,
                    lineHeight: typography.size.sm * typography.lineHeight.snug,
                    color: i < heartsLeft ? colors.accent.stampRed : colors.ink.faded,
                  }}
                >
                  {i < heartsLeft ? '♥' : '♡'}
                </Text>
              ))}
            </View>
          </View>

          <View style={chip}>
            <Text maxFontSizeMultiplier={typography.maxChromeScale} style={statusLabel}>
              Time
            </Text>
            <Text
              testID="play-timer"
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.ui,
                fontWeight: typography.weight.semibold,
                fontVariant: ['tabular-nums'],
                fontSize: typography.size.sm,
                lineHeight: typography.size.sm * typography.lineHeight.snug,
                color: colors.ink.primary,
              }}
            >
              {formatTime(elapsed)}
            </Text>
          </View>
        </View>

        {/* The board. `flex: 1` lives on this wrapper so the card itself stays
            cut to its content — a sheet of paper, not a stretched panel. */}
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: spacing.sm,
            marginTop: spacing.xs,
          }}
        >
          {/* Not a shadow caster — the card carries its own `material.sheet`
              lift now. This wrapper exists only to be the positioning context
              the stamp hangs off, and to carry the rotation so the card and its
              shadow tilt together while the screen and the grid inside it stay
              square. */}
          <View>
            <PaperSurface material="sheet" padding="sm" testID="play-card">
              <PuzzleGrid puzzle={puzzle} mode={mode} onWin={handleWin} safeArea={safeArea} />
            </PaperSurface>

            {/* Absolutely positioned over the card's bottom-right corner, so it
                costs the board no height. It is a child of this unclipped
                wrapper rather than of the PaperSurface, so its overhang is not
                cut off. */}
            <View
              pointerEvents="none"
              style={{ position: 'absolute', right: -spacing.xs, bottom: -spacing.xs }}
            >
              <Stamp
                testID="play-stamp"
                state={status === 'won' ? 'confirmed' : 'unverified'}
                size="sm"
                rotation={-7}
              />
            </View>
          </View>
        </View>

        {/* The tray. */}
        <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.sm }}>
          <PuzzleToolbar
            activeTool={tool}
            mode={mode}
            onToolChange={setTool}
            onUndo={undo}
            onHint={handleHint}
            canUndo={historyLength > 0}
            hintCount={hintsRemaining}
            testID="play-toolbar"
          />
        </View>
      </View>

      {/* Fail state: three mistakes end the sighting. */}
      {status === 'lost' ? (
        <View
          testID="play-failed"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.surface.scrim, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}
        >
          <View style={{ backgroundColor: colors.surface.card, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md, alignItems: 'center', maxWidth: 360, ...elevation.sheet }}>
            <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.xl, color: colors.ink.primary, textAlign: 'center' }}>
              The trail went cold
            </Text>
            <Text style={{ ...typography.role.body, color: colors.ink.soft, textAlign: 'center' }}>
              Three mistakes and the sighting slipped away.
            </Text>
            <Button label="Try Again" fullWidth onPress={reset} testID="play-retry" />
            <Text onPress={onExit} accessibilityRole="button" style={{ ...typography.role.label, color: colors.ink.soft, marginTop: spacing.xs, paddingVertical: spacing.sm }}>
              Back to the region
            </Text>
          </View>
        </View>
      ) : null}
    </PaperSurface>
  );
}

export default PuzzlePlayScreen;
