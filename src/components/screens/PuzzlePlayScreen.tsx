import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '@/theme';
import { Puzzle } from '@/engine';
import { useUiStore, useProgressStore, MISTAKE_LIMIT } from '@/state';
import { IconButton, Button } from '@/components/atoms';
import { PuzzleGrid, PuzzleToolbar } from '@/components/organisms';
import { formatTime } from '@/utils/formatTime';
import { AdBanner, useAdsEnabled, useAdsStore, showRewardedAd, preloadRewardedAd, REWARDED_HINTS } from '@/ads';

export interface PuzzlePlayScreenProps {
  puzzle: Puzzle;
  mode: 'cozy' | 'classic';
  onExit: () => void;
  onSolved?: (time: number, mistakes: number) => void;
  /** Opens the tutorial (from the puzzle menu). */
  onHowToPlay?: () => void;
  /** Region.name, e.g. "The Pacific Northwest". */
  regionName: string;
  /** Region.tint. Kept for callers; the cleaner board no longer paints it. */
  regionTint: string;
  /** 1-based position of this puzzle in its region. */
  indexInRegion: number;
  regionTotal: number;
}

const HINT_LIMIT = 3;

const pad3 = (n: number) => String(n).padStart(3, '0');

/**
 * The puzzle screen (Overhaul 2, Dec 2026).
 *
 * Three rows and nothing else: a header (back, title, menu) with a slim
 * lives/timer line under it, the board, and the tool bar. The board's row is
 * `flex: 1` and measured with `onLayout`, so the grid sizes itself to the
 * room it really has on every iPhone instead of a hand-kept budget.
 */
export function PuzzlePlayScreen({
  puzzle,
  mode,
  onExit,
  onSolved,
  onHowToPlay,
  regionName,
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
  const { height: windowHeight } = useWindowDimensions();
  const adsOn = useAdsEnabled();
  const rewardedReady = useAdsStore((s) => s.rewardedReady);
  // Lift the tool bar off the bottom edge; taller phones can spare more. With a
  // banner under it, the banner owns the home-indicator inset and the gap keeps
  // the ad clear of the tool keys (no accidental taps).
  const bottomGap = adsOn
    ? spacing.md
    : insets.bottom + (windowHeight >= 800 ? spacing.md : spacing.sm);

  const [hintsRemaining, setHintsRemaining] = useState(HINT_LIMIT);
  const [board, setBoard] = useState({ width: 0, height: 0 });
  const [zoomAvailable, setZoomAvailable] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adOfferOpen, setAdOfferOpen] = useState(false);
  const [adBusy, setAdBusy] = useState(false);

  useEffect(() => {
    if (adsOn) preloadRewardedAd();
  }, [adsOn]);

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

  const hintAdAvailable = adsOn && rewardedReady;

  const handleHint = useCallback(() => {
    if (hintsRemaining <= 0) {
      if (hintAdAvailable) setAdOfferOpen(true);
      return;
    }
    const grid = puzzle.grid;
    for (let r = 0; r < grid.length; r += 1) {
      for (let c = 0; c < grid[r].length; c += 1) {
        if (grid[r][c] === 1 && cellState[r]?.[c] !== 1) {
          // A hint never lands on a marked cell's toggle: clear the mark first.
          if (cellState[r]?.[c] === 2) tap(r, c, 'mark');
          tap(r, c, 'fill');
          setHintsRemaining((h) => h - 1);
          return;
        }
      }
    }
  }, [hintsRemaining, hintAdAvailable, puzzle.grid, cellState, tap]);

  const watchAdForHint = useCallback(async () => {
    setAdBusy(true);
    const earned = await showRewardedAd();
    setAdBusy(false);
    setAdOfferOpen(false);
    if (earned) setHintsRemaining((h) => h + REWARDED_HINTS);
  }, []);

  const onBoardLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBoard((b) => (b.width === width && b.height === height ? b : { width, height }));
  }, []);

  const onZoomAvailableChange = useCallback((available: boolean) => {
    setZoomAvailable(available);
    if (!available) setZoomed(false);
  }, []);

  const subtitle = [regionName.replace(/^The /, ''), puzzle.difficulty.tier].filter(Boolean).join(' · ');

  return (
    <View testID="play-screen" style={{ flex: 1, backgroundColor: colors.surface.ground }}>
      <View
        testID="play-rows"
        style={{ flex: 1, paddingTop: insets.top + spacing.xs, paddingBottom: bottomGap }}
      >
        {/* Header: back · title · menu, then the slim lives/timer line. */}
        <View testID="play-header" style={{ paddingHorizontal: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconButton icon="back" variant="ghost" accessibilityLabel="Back" onPress={onExit} testID="play-back" />
            <View
              style={{ flex: 1, alignItems: 'center', minWidth: 0, paddingHorizontal: spacing.xs }}
              accessible
              accessibilityRole="header"
              accessibilityLabel={`Sighting ${puzzle.metadata.order}, ${subtitle}${regionTotal ? `, number ${indexInRegion} of ${regionTotal}` : ''}`}
            >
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
                  fontWeight: typography.weight.medium,
                  fontSize: typography.size.xs,
                  lineHeight: typography.size.xs * typography.lineHeight.normal,
                  color: colors.ink.soft,
                }}
              >
                {subtitle}
              </Text>
            </View>
            <IconButton icon="more" variant="ghost" accessibilityLabel="Puzzle menu" onPress={() => setMenuOpen(true)} testID="play-menu" />
          </View>

          <View
            testID="play-status"
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, marginTop: spacing.xxs }}
          >
            {/* State is carried by the glyph (solid vs outline) and a spoken
                count, not by colour alone. */}
            <View
              testID="play-lives"
              accessible
              accessibilityLabel={`${heartsLeft} of ${MISTAKE_LIMIT} lives left`}
              style={{ flexDirection: 'row', gap: spacing.xxs }}
            >
              {Array.from({ length: MISTAKE_LIMIT }).map((_, i) => (
                <Text
                  key={i}
                  testID={`heart-${i}`}
                  maxFontSizeMultiplier={typography.maxChromeScale}
                  style={{
                    fontSize: typography.size.md,
                    lineHeight: typography.size.md * typography.lineHeight.snug,
                    color: i < heartsLeft ? colors.accent.stampRed : colors.ink.faded,
                  }}
                >
                  {i < heartsLeft ? '♥' : '♡'}
                </Text>
              ))}
            </View>
            <Text
              testID="play-timer"
              maxFontSizeMultiplier={typography.maxChromeScale}
              accessibilityLabel={`Time ${formatTime(elapsed)}`}
              style={{
                fontFamily: typography.fontFamily.ui,
                fontWeight: typography.weight.semibold,
                fontVariant: ['tabular-nums'],
                fontSize: typography.size.sm,
                color: colors.ink.soft,
              }}
            >
              {formatTime(elapsed)}
            </Text>
          </View>
        </View>

        {/* The board: measured, so the grid gets every point it can use. */}
        <View
          testID="play-board"
          onLayout={onBoardLayout}
          style={{ flex: 1, marginHorizontal: spacing.sm, marginVertical: spacing.sm, alignItems: 'center', justifyContent: 'center' }}
        >
          <PuzzleGrid
            puzzle={puzzle}
            mode={mode}
            onWin={handleWin}
            width={board.width}
            height={board.height}
            zoomed={zoomed}
            onZoomAvailableChange={onZoomAvailableChange}
          />
        </View>

        <View style={{ paddingHorizontal: spacing.sm + spacing.xs }}>
          <PuzzleToolbar
            activeTool={tool}
            mode={mode}
            onToolChange={setTool}
            onUndo={undo}
            onHint={handleHint}
            canUndo={historyLength > 0}
            hintCount={hintsRemaining}
            hintAdAvailable={hintAdAvailable}
            zoomAvailable={zoomAvailable}
            zoomed={zoomed}
            onToggleZoom={() => setZoomed((z) => !z)}
            testID="play-toolbar"
          />
        </View>
      </View>

      <AdBanner />

      {/* Out of hints: offer one more for a short rewarded ad. Never shown
          automatically — only when the player taps Hint at zero. */}
      {adOfferOpen ? (
        <Pressable
          testID="hint-ad-sheet"
          onPress={() => (adBusy ? undefined : setAdOfferOpen(false))}
          accessibilityLabel="Close"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.surface.scrim, justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              margin: spacing.sm,
              marginBottom: Math.max(insets.bottom, spacing.sm),
              backgroundColor: colors.surface.card,
              borderRadius: radius.xl,
              padding: spacing.md,
              gap: spacing.sm,
              ...elevation.sheet,
            }}
          >
            <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.lg, color: colors.ink.primary }}>
              Out of hints
            </Text>
            <Text style={{ ...typography.role.body, color: colors.ink.soft }}>
              Watch a short ad to get one more hint for this sighting.
            </Text>
            <Button
              label="Watch ad for a hint"
              fullWidth
              loading={adBusy}
              onPress={() => void watchAdForHint()}
              testID="hint-ad-watch"
            />
            <Button
              label="No thanks"
              variant="secondary"
              fullWidth
              disabled={adBusy}
              onPress={() => setAdOfferOpen(false)}
              testID="hint-ad-cancel"
            />
          </Pressable>
        </Pressable>
      ) : null}

      {/* Puzzle menu. */}
      {menuOpen ? (
        <Pressable
          testID="play-menu-sheet"
          onPress={() => setMenuOpen(false)}
          accessibilityLabel="Close menu"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.surface.scrim, justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              margin: spacing.sm,
              marginBottom: Math.max(insets.bottom, spacing.sm),
              backgroundColor: colors.surface.card,
              borderRadius: radius.xl,
              padding: spacing.sm,
              gap: spacing.xs,
              ...elevation.sheet,
            }}
          >
            <MenuRow
              icon="rotate-ccw"
              label="Restart puzzle"
              testID="menu-restart"
              onPress={() => {
                setMenuOpen(false);
                setHintsRemaining(HINT_LIMIT);
                reset();
              }}
            />
            {onHowToPlay ? (
              <MenuRow
                icon="play-circle"
                label="How to play"
                testID="menu-how-to-play"
                onPress={() => {
                  setMenuOpen(false);
                  onHowToPlay();
                }}
              />
            ) : null}
            <MenuRow icon="x" label="Close" testID="menu-close" onPress={() => setMenuOpen(false)} />
          </Pressable>
        </Pressable>
      ) : null}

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
            <Button
              label="Try Again"
              fullWidth
              onPress={() => {
                setHintsRemaining(HINT_LIMIT);
                reset();
              }}
              testID="play-retry"
            />
            <Text onPress={onExit} accessibilityRole="button" style={{ ...typography.role.label, color: colors.ink.soft, marginTop: spacing.xs, paddingVertical: spacing.sm }}>
              Back to the region
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 52,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        backgroundColor: pressed ? colors.surface.sunken : 'transparent',
      })}
    >
      <Feather name={icon} size={20} color={colors.ink.primary} />
      <Text style={{ ...typography.role.label, color: colors.ink.primary }}>{label}</Text>
    </Pressable>
  );
}

export default PuzzlePlayScreen;
