import React, { useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, useWindowDimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '@/theme';
import { Button } from '@/components/atoms';
import { getPuzzleById } from '@/content/sampleRegions';

export interface OnboardingScreenProps {
  /** "Show me how": open the interactive tutorial. */
  onStartTutorial: () => void;
  /** "I know how to play" (or Skip on the last page): straight to the game. */
  onSkip: () => void;
  /** Opened from Settings: show a close control instead of Skip. */
  onClose?: () => void;
  testID?: string;
}

const PAGES = 3;

/** The art on page one: a real solved case from the catalogue. */
const HERO_ID = 'southwest-049';

/**
 * First-launch intro (Overhaul 2, Dec 2026): three swipeable pages — the
 * pitch, how clues work, and a choice between the interactive tutorial and
 * starting straight away. Shown once on first launch and once to existing
 * players after this update (see INTRO_VERSION).
 */
export function OnboardingScreen({ onStartTutorial, onSkip, onClose, testID = 'onboarding' }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height: windowHeight } = useWindowDimensions();
  const bottomGap = insets.bottom + (windowHeight >= 800 ? spacing.md : spacing.sm);
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const pageWidth = width > 0 ? width : 390;

  const goTo = (p: number) => {
    const next = Math.max(0, Math.min(PAGES - 1, p));
    setPage(next);
    scroller.current?.scrollTo({ x: next * pageWidth, animated: true });
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (p !== page) setPage(p);
  };

  const quit = onClose ?? onSkip;

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.surface.ground, paddingTop: insets.top, paddingBottom: bottomGap }}>
      {/* Top bar: back (pages 2–3) and Skip / Close. */}
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md }}>
        {page > 0 ? (
          <Pressable testID={`${testID}-back`} accessibilityRole="button" accessibilityLabel="Previous page" onPress={() => goTo(page - 1)} hitSlop={8} style={{ width: 44, height: 44, justifyContent: 'center' }}>
            <Feather name="chevron-left" size={24} color={colors.ink.primary} />
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
        {page < PAGES - 1 || onClose ? (
          <Pressable testID={`${testID}-skip`} accessibilityRole="button" accessibilityLabel={onClose ? 'Close' : 'Skip the intro'} onPress={onClose ? onClose : () => goTo(PAGES - 1)} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ ...typography.role.label, color: colors.ink.soft }}>{onClose ? 'Close' : 'Skip'}</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={{ flex: 1 }}
      >
        <Page width={pageWidth}>
          <HeroCase />
          <Headline title={'Every sighting\nis a puzzle'} body="Crack picture-logic grids to confirm cryptid sightings across 300 case files and five wild regions." />
        </Page>
        <Page width={pageWidth}>
          <ClueExample />
          <Headline title={'The numbers are\nyour only clues'} body="Each number is a run of filled squares, in order. Fill the right ones and a hidden creature appears." />
        </Page>
        <Page width={pageWidth}>
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed }}>YOUR FIRST CASE</Text>
            <Headline title="New to picross?" body="A short hands-on tutorial walks you through one tiny case. It takes about two minutes." />
          </View>
          <View style={{ alignSelf: 'stretch', gap: spacing.sm + spacing.xs }}>
            <ChoiceCard
              testID={`${testID}-tutorial`}
              dark
              icon="play"
              title="Show me how"
              detail="Interactive tutorial · 2 min"
              onPress={onStartTutorial}
            />
            <ChoiceCard
              testID={`${testID}-play`}
              icon="grid"
              title="I know how to play"
              detail="Go straight to the case files"
              onPress={quit}
            />
          </View>
          <Text style={{ ...typography.role.caption, color: colors.ink.soft, textAlign: 'center' }}>
            You can replay the tutorial anytime from Settings.
          </Text>
        </Page>
      </ScrollView>

      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }} accessible accessibilityLabel={`Page ${page + 1} of ${PAGES}`}>
          {Array.from({ length: PAGES }).map((_, i) => (
            <View
              key={i}
              testID={`${testID}-dot-${i}`}
              style={{ width: i === page ? 22 : 8, height: 8, borderRadius: radius.full, backgroundColor: i === page ? colors.accent.stampRed : colors.surface.dot }}
            />
          ))}
        </View>
        {page < PAGES - 1 ? (
          <Button label="Continue" size="lg" fullWidth onPress={() => goTo(page + 1)} testID={`${testID}-next`} />
        ) : (
          // Keeps the dots in the same place on every page.
          <View style={{ height: 56 }} />
        )}
      </View>
    </View>
  );
}

function Page({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <View style={{ width, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
      {children}
    </View>
  );
}

function Headline({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.sm + spacing.xs, maxWidth: 330 }}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.4}
        style={{ fontFamily: typography.fontFamily.display, fontSize: 30, lineHeight: 36, color: colors.ink.primary, textAlign: 'center' }}
      >
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={{ ...typography.role.body, fontSize: typography.size.md, lineHeight: 24, color: colors.ink.soft, textAlign: 'center' }}>
        {body}
      </Text>
    </View>
  );
}

function HeroCase() {
  const { height } = useWindowDimensions();
  const grid = useMemo(() => getPuzzleById(HERO_ID)?.grid ?? [], []);
  // Smaller art on short phones (SE) so the headline never gets squeezed.
  const cell = height > 0 && height < 700 ? 9 : 13;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ backgroundColor: colors.surface.card, borderRadius: radius.xl, padding: spacing.md + spacing.xs, gap: spacing.sm + spacing.xs, transform: [{ rotate: '-2deg' }], ...elevation.sheet }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md }}>
        <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed }}>CASE FILE 049</Text>
        <Text style={{ ...typography.role.caption, color: colors.ink.soft }}>Dead Horse Wash</Text>
      </View>
      <View style={{ gap: 2 }}>
        {grid.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 2 }}>
            {row.map((v, c) => (
              <View key={c} style={{ width: cell, height: cell, borderRadius: 2, backgroundColor: v ? colors.ink.primary : colors.surface.track }} />
            ))}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: typography.fontFamily.display, fontSize: 17, color: colors.ink.primary }}>The Owlman</Text>
        <Text style={{ ...typography.role.eyebrow, color: colors.field.moss, borderWidth: 1.5, borderColor: colors.field.moss, borderRadius: radius.xs, paddingHorizontal: 6, paddingVertical: 2 }}>CONFIRMED</Text>
      </View>
    </View>
  );
}

const EXAMPLE: { clue: number[]; cells: number[]; focus?: boolean }[] = [
  { clue: [3, 1], cells: [1, 1, 1, 0, 1], focus: true },
  { clue: [5], cells: [1, 1, 1, 1, 1] },
  { clue: [1, 1], cells: [1, 0, 0, 0, 1] },
];

function ClueExample() {
  return (
    <View
      testID="onboarding-example"
      style={{ alignSelf: 'stretch', backgroundColor: colors.surface.card, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md, ...elevation.sheet }}
    >
      {EXAMPLE.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, justifyContent: 'center' }}>
          <View
            style={{
              width: 58,
              height: 38,
              borderRadius: radius.sm + 3,
              backgroundColor: row.focus ? colors.clue.focusBg : colors.surface.track,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.sm,
            }}
          >
            {row.clue.map((n, j) => (
              <Text key={j} style={{ fontFamily: typography.fontFamily.ui, fontWeight: typography.weight.bold, fontSize: 16, color: row.focus ? colors.accent.stampRed : colors.ink.primary }}>
                {n}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {row.cells.map((v, c) => (
              <View
                key={c}
                style={{ width: 36, height: 36, borderRadius: radius.sm + 2, backgroundColor: v ? colors.ink.primary : colors.surface.card, borderWidth: 1, borderColor: v ? colors.ink.primary : colors.cell.emptyBorder }}
              />
            ))}
          </View>
        </View>
      ))}
      <Text style={{ ...typography.role.caption, color: colors.ink.soft, textAlign: 'center' }}>
        “3 1” means three filled squares, a gap, then one more.
      </Text>
    </View>
  );
}

function ChoiceCard({
  title,
  detail,
  icon,
  dark = false,
  onPress,
  testID,
}: {
  title: string;
  detail: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  dark?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const fg = dark ? colors.surface.card : colors.ink.primary;
  const sub = dark ? colors.surface.nightMuted : colors.ink.soft;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md + spacing.xs,
        borderRadius: radius.xl,
        backgroundColor: dark ? colors.ink.primary : colors.surface.card,
        borderWidth: dark ? 0 : 1,
        borderColor: colors.surface.hairline,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: radius.md,
          backgroundColor: dark ? colors.accent.stampRed : colors.surface.track,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name={icon} size={24} color={dark ? colors.surface.card : colors.ink.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: typography.fontFamily.ui, fontWeight: typography.weight.semibold, fontSize: 17, color: fg }}>{title}</Text>
        <Text style={{ fontFamily: typography.fontFamily.ui, fontSize: 14, color: sub }}>{detail}</Text>
      </View>
      <Feather name="chevron-right" size={20} color={sub} />
    </Pressable>
  );
}

export default OnboardingScreen;
