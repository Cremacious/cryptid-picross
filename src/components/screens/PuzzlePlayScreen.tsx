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
 * The case file, open on the desk.
 *
 * The screen ground is the kraft folder; the board card is a sheet of paper
 * cut to the board and nothing else. Everything that used to be printed on
 * that card — the divider tab, the title row, the lives/elapsed line — now
 * sits on the folder around it, and the tool tray is set below it. The owner's
 * note for this screen was "the grid itself needs to be large and the focus as
 * much as possible", so every non-board element is budgeted in `CHROME` and
 * nothing is allowed to grow unbounded.
 *
 * The ground is a full-bleed `PaperSurface`, so the folder has the kraft grain
 * and not just the kraft gradient. That became possible once `PaperSurface`
 * stopped fusing radius/overflow/elevation onto one node: its clip node and
 * gradient now carry `flexGrow: 1`, which is inert while the surface is
 * content-height (a card cut to its content) and fills when the surface has a
 * definite height — here, `flex: 1` against the window. The safe-area padding
 * sits on the inner `play-rows` column rather than on the surface's `style`, so
 * the kraft still bleeds under the notch and the home indicator.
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

  // The typed micro-label on the status line ("LIVES", "ELAPSED"). It sits on
  // kraft, not on cream, so every colour on this line was re-measured against
  // the kraft gradient (paper.stained #D2C09B -> paper.shadow #B7A47C) rather
  // than inherited from when this row was printed on the board card.
  //
  //   ink.soft #4A3D2C   5.89:1 light end / 4.32:1 dark end
  //   ink.faded #7A6849  3.01:1 light end / 2.21:1 dark end  <- not used here
  //
  // The header and this line both render in the top ~14% of the gradient,
  // where kraft is #D1BF99-#CFBD97 and ink.soft measures 5.70-5.83:1 — AA for
  // small text with room to spare. ink.faded, which was fine on cream (3.9:1),
  // is under 3:1 on kraft and is used on this screen only for the status
  // line's decorative hairline.
  const statusLabel = {
    fontFamily: typography.fontFamily.display,
    fontSize: 9,
    letterSpacing: typography.letterSpacing.wider,
    color: colors.ink.soft,
    textTransform: 'uppercase' as const,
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
        <View style={{ paddingHorizontal: spacing.md, alignItems: 'flex-start' }}>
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
            {/* Title and subtitle scale, but capped. At default type the row's
                height is the back IconButton's fixed 44pt floor and this column
                measures 41 (23 + 18), so it does not drive the row — but it
                takes over at about 1.08x and reaches 55 at iOS xxxLarge (1.35x,
                reachable from Display & Brightness with no accessibility
                setting), which is 9pt past what CHROME.header reserves. */}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.display,
                fontSize: typography.size.lg,
                lineHeight: typography.size.lg * typography.lineHeight.tight,
                letterSpacing: typography.letterSpacing.wide,
                // ink.primary on kraft: 8.57:1 (paper.stained) / 6.28:1
                // (paper.shadow), 8.39:1 where it actually renders. AAA at
                // every point of the gradient.
                color: colors.ink.primary,
                textTransform: 'uppercase',
              }}
            >
              {`Sighting ${pad3(puzzle.metadata.order)}`}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.bodyItalic,
                fontStyle: 'italic',
                fontSize: typography.size.xs,
                // Pinned so the header's measured height (and therefore
                // CHROME.header) does not move with platform font metrics.
                lineHeight: typography.size.xs * typography.lineHeight.normal,
                // Was ink.faded when this line sat on cream (3.9:1). On kraft
                // that drops to 3.01:1 / 2.21:1 — well under AA for a 12pt
                // caption — so this moved to ink.soft, which measures 5.77:1
                // where it renders.
                color: colors.ink.soft,
              }}
            >
              {puzzle.subtitle}
            </Text>
          </View>
          <TierBadge tier={puzzle.difficulty.tier} />
        </View>

        {/* One typed status line instead of two stacked rows. No fill: the text
            reads directly off the kraft, so the contrast notes above are the
            real numbers rather than ones measured on a cream strip. */}
        <View
          testID="play-status"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: spacing.xs,
            marginHorizontal: spacing.md,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
            borderRadius: radius.xs,
            borderWidth: border.hairline,
            // 2.95:1 on kraft. Purely decorative — a typed box around the line,
            // carrying no information of its own — so 1.4.11's 3:1 floor for
            // meaningful graphics does not apply, and paper.shadow (the darker
            // kraft stop itself) would have been invisible.
            borderColor: colors.ink.faded,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Text maxFontSizeMultiplier={typography.maxChromeScale} style={statusLabel}>
              LIVES
            </Text>
            {/* The live heart's oxblood measures 3.76:1 on kraft: over 1.4.11's
                3:1 floor for a meaningful graphic, under 4.5:1 for small text.
                It is read as a graphic, and it is not the only channel — the
                glyph differs between states and the group carries a spoken
                count — so the tone stays the one token the app uses for lives
                everywhere else rather than inventing a darker red. */}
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
                    // A spent life used to be paper.shadow — which is the dark
                    // end of the kraft gradient itself, so on this ground it is
                    // invisible — and then ink.faded, which measures 2.95:1
                    // here, under the 3:1 floor for a graphic that carries
                    // meaning. ink.soft clears 5.77:1. It is nominally a
                    // stronger tone than the live heart's oxblood (3.76:1),
                    // but the state is carried by the glyph (solid heart vs
                    // outline), not by weight, and an outline covers far less
                    // area than a solid of the same colour.
                    color: i < heartsLeft ? colors.accent.stampRed : colors.ink.soft,
                  }}
                >
                  {i < heartsLeft ? '♥' : '♡'}
                </Text>
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Text maxFontSizeMultiplier={typography.maxChromeScale} style={statusLabel}>
              ELAPSED
            </Text>
            <Text
              testID="play-timer"
              maxFontSizeMultiplier={typography.maxChromeScale}
              style={{
                fontFamily: typography.fontFamily.display,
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
          <View style={{ transform: [{ rotate: '-0.4deg' }] }}>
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
        <View style={{ paddingHorizontal: spacing.sm, marginTop: spacing.sm }}>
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
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(43,36,27,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}
        >
          <View style={{ backgroundColor: colors.paper.cream, borderRadius: radius.md, borderWidth: border.thin, borderColor: colors.paper.shadow, padding: spacing.lg, gap: spacing.md, alignItems: 'center', maxWidth: 360 }}>
            <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.xl, letterSpacing: typography.letterSpacing.wide, color: colors.ink.primary, textTransform: 'uppercase', textAlign: 'center' }}>
              The trail went cold
            </Text>
            <Text style={{ fontFamily: typography.fontFamily.bodyItalic, fontStyle: 'italic', fontSize: typography.size.md, color: colors.ink.faded, textAlign: 'center' }}>
              Three mistakes and the sighting slipped away.
            </Text>
            <Button label="Try Again" fullWidth onPress={reset} testID="play-retry" />
            <Text onPress={onExit} accessibilityRole="button" style={{ fontFamily: typography.fontFamily.body, fontSize: typography.size.sm, color: colors.ink.faded, marginTop: spacing.xs }}>
              Back to the region
            </Text>
          </View>
        </View>
      ) : null}
    </PaperSurface>
  );
}

export default PuzzlePlayScreen;
