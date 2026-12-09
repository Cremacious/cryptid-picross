import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, typography, spacing } from '@/theme';
import { getSampleRegion, sampleRegions } from '@/content/sampleRegions';
import { usePurchaseStore, showNotice } from '@/state';
import { PaywallScreen } from '@/components/screens';
import { safeBack } from '@/utils/safeBack';
import {
  configureIap,
  getStorePricing,
  purchaseBundle,
  restorePurchases,
  applyOwned,
  MOCK_PRICING,
  RegionCatalog,
  PurchaseResult,
  BUNDLE_PRODUCT_ID,
  buildRegionCatalog,
  purchaseNotice,
  restoreNotice,
} from '@/iap';

export default function PaywallRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const region = typeof id === 'string' ? getSampleRegion(id) : undefined;

  const [pricing, setPricing] = useState(MOCK_PRICING);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const catalog: RegionCatalog = useMemo(
    () => buildRegionCatalog(sampleRegions.map((r) => r.id)),
    [],
  );

  // Configure the store SDK and fetch localized prices (mock is instant + fixed on web).
  useEffect(() => {
    let alive = true;
    void (async () => {
      await configureIap();
      if (!region) return;
      const p = await getStorePricing({ bundleProductId: BUNDLE_PRODUCT_ID });
      if (alive) setPricing(p);
    })();
    return () => {
      alive = false;
    };
  }, [region]);

  if (!region) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface.ground, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}>
        <Text style={{ ...typography.role.body, color: colors.ink.soft, textAlign: 'center' }}>
          That region could not be found.
        </Text>
      </View>
    );
  }

  // Ownership is applied by each action closure below (the restore path has to apply it
  // before it can ask the store what is owned), so settle() only routes/reports — applying
  // here as well would run applyOwned twice on every successful restore.
  // Every finished purchase or restore gets an in-app dialog (NoticeHost, in the
  // root layout, so it stays up while the paywall closes into the region list).
  // A cancelled purchase stays quietly on the paywall.
  const run = async (action: () => Promise<{ result: PurchaseResult; unlocked: boolean; kind: 'buy' | 'restore' }>) => {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    try {
      const { result, unlocked, kind } = await action();
      const notice = kind === 'buy' ? purchaseNotice(result) : restoreNotice(result, unlocked);
      if (notice) showNotice(notice);
      if (result.outcome === 'success' && unlocked) router.replace(`/region/${region.id}`);
      else if (result.outcome === 'error') setErrorText(result.message ?? 'Something went wrong. Please try again.');
    } catch {
      // Last line of defence: the adapters return {outcome:'error'} rather than throwing,
      // but an unexpected rejection must still surface instead of silently doing nothing.
      setErrorText('Something went wrong. Please try again.');
      showNotice({ kind: 'error', title: 'Something went wrong', message: 'Please check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  const buyUnlock = () =>
    run(async () => {
      const result = await purchaseBundle({ catalog });
      if (result.outcome === 'success') applyOwned(result.owned);
      return { result, unlocked: usePurchaseStore.getState().ownsRegion(region.id), kind: 'buy' };
    });

  const onRestore = () =>
    run(async () => {
      const result = await restorePurchases({ catalog });
      if (result.outcome === 'success') applyOwned(result.owned);
      return { result, unlocked: usePurchaseStore.getState().ownsRegion(region.id), kind: 'restore' };
    });

  return (
    <PaywallScreen
      region={region}
      unlockPrice={pricing.unlockPrice}
      onPurchaseUnlock={buyUnlock}
      onRestore={onRestore}
      onClose={() => safeBack(router, '/regions')}
      busy={busy}
      errorText={errorText}
    />
  );
}
