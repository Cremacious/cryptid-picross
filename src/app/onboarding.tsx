import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useProgressStore } from '@/state';
import { OnboardingScreen } from '@/components/screens';
import { safeBack } from '@/utils/safeBack';

/**
 * First-launch intro. `?from=settings` is a replay: closing it goes back to
 * Settings and the tutorial opens on top of it rather than replacing the stack.
 */
export default function OnboardingRoute() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const markIntroSeen = useProgressStore((s) => s.markIntroSeen);
  const replay = from === 'settings';

  if (replay) {
    return (
      <OnboardingScreen
        onStartTutorial={() => router.replace('/tutorial?from=settings')}
        onSkip={() => safeBack(router, '/settings')}
        onClose={() => safeBack(router, '/settings')}
      />
    );
  }

  return (
    <OnboardingScreen
      onStartTutorial={() => router.replace('/tutorial')}
      onSkip={() => {
        markIntroSeen();
        router.replace('/');
      }}
    />
  );
}
