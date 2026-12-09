import React, { useEffect, useMemo } from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useProgressStore, INTRO_VERSION } from '@/state';
import { getPuzzleById, sampleRegions } from '@/content/sampleRegions';
import { MainMenuScreen } from '@/components/screens';
import { initAds } from '@/ads';

// Derived, never hardcoded: the catalogue has grown before (100 -> 300 in
// commit cc025e8) and a stale constant on the app's first screen would be a
// lie to the player. `sampleRegions` is a module-level constant, so this is
// a plain sum rather than something that needs to live inside the component.
const TOTAL_PUZZLE_COUNT = sampleRegions.reduce((sum, region) => sum + region.totalPuzzles, 0);

export default function Home() {
  const router = useRouter();
  // `introVersion`, not `onboardingCompleted`: players from before the new
  // intro have the old flag set and should still see the new intro once.
  const introSeen = useProgressStore((s) => (s.introVersion ?? 0) >= INTRO_VERSION);
  const solved = useProgressStore((s) => s.solved);
  const solvedCount = Object.keys(solved).length;

  const continueId = useMemo(() => {
    let best: string | undefined;
    let bestAt = -Infinity;
    for (const [id, entry] of Object.entries(solved)) {
      if (entry.lastPlayedAt > bestAt) {
        bestAt = entry.lastPlayedAt;
        best = id;
      }
    }
    return best;
  }, [solved]);

  // Boot ads (consent + the iOS tracking prompt) only once the intro is done,
  // so the system prompt never interrupts onboarding.
  useEffect(() => {
    if (introSeen) void initAds();
  }, [introSeen]);

  if (!introSeen) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <MainMenuScreen
      testID="home-screen"
      showContinue={continueId !== undefined}
      solvedCount={solvedCount}
      totalCount={TOTAL_PUZZLE_COUNT}
      onContinue={() => {
        if (!continueId) return;
        // Route through the region's puzzle list so it sits under the puzzle — then the
        // back button returns to the puzzle listing, not the main menu.
        const regionId = getPuzzleById(continueId)?.metadata.regionId;
        if (regionId) router.push(`/region/${regionId}`);
        router.push(`/puzzle/${continueId}`);
      }}
      onBegin={() => router.push('/regions')}
      onSettings={() => router.push('/settings')}
    />
  );
}
