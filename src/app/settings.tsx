import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { SettingsScreen } from '@/components/screens';
import { safeBack } from '@/utils/safeBack';
import { sampleRegions } from '@/content/sampleRegions';
import { buildRegionCatalog, restorePurchases, applyOwned, restoreNotice } from '@/iap';
import { showNotice } from '@/state';
import { presentAdPrivacyOptions } from '@/ads';

// The paywall is keyed by a locked region; any paid one sells the same unlock.
const FIRST_PAID_REGION = sampleRegions.find((r) => !r.isFree)?.id;

export default function SettingsRoute() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  // Restore is reachable here as well as on the paywall, because a player who already owns
  // the unlock never sees a paywall to restore from (playbook §4.8, Apple guideline 3.1.1).
  const onRestore = () => {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    void (async () => {
      try {
        const catalog = buildRegionCatalog(sampleRegions.map((r) => r.id));
        const result = await restorePurchases({ catalog });
        let restored = false;
        if (result.outcome === 'success') {
          applyOwned(result.owned);
          restored = (result.owned?.packs.length ?? 0) > 0;
          setStatus(restored ? 'Purchases restored.' : 'No previous purchases found.');
        } else if (result.outcome === 'error') {
          setStatus(result.message ?? 'Restore failed.');
        }
        const notice = restoreNotice(result, restored);
        if (notice) showNotice(notice);
      } catch {
        setStatus('Something went wrong. Please try again.');
        showNotice({ kind: 'error', title: 'Restore failed', message: 'Something went wrong. Check your connection and try again.' });
      } finally {
        // Always clear busy: otherwise one throw latches Restore Purchases off for the
        // rest of the session, which is exactly what Apple tests under guideline 3.1.1.
        setBusy(false);
      }
    })();
  };

  return (
    <SettingsScreen
      onBack={() => safeBack(router, '/')}
      onRestore={onRestore}
      restoreStatus={status}
      restoreBusy={busy}
      onHowToPlay={() => router.push('/tutorial?from=settings')}
      onReplayIntro={() => router.push('/onboarding?from=settings')}
      onRemoveAds={FIRST_PAID_REGION ? () => router.push(`/paywall/${FIRST_PAID_REGION}`) : undefined}
      onAdPrivacy={() => void presentAdPrivacyOptions()}
    />
  );
}
