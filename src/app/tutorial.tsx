import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useProgressStore } from '@/state';
import { TutorialScreen } from '@/components/screens';
import { safeBack } from '@/utils/safeBack';

/**
 * The interactive tutorial. From the first-launch intro it ends on the home
 * screen; opened from Settings or the puzzle menu (`?from=...`) it just goes
 * back to where the player was.
 */
export default function TutorialRoute() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const markIntroSeen = useProgressStore((s) => s.markIntroSeen);

  const done = () => {
    if (from) {
      safeBack(router, from === 'settings' ? '/settings' : '/');
      return;
    }
    markIntroSeen();
    router.replace('/');
  };

  return <TutorialScreen onFinish={done} onSkip={done} />;
}
