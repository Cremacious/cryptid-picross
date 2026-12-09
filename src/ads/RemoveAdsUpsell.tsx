import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius, elevation } from '@/theme';
import { Button } from '@/components/atoms';
import { sampleRegions } from '@/content/sampleRegions';
import { getStorePricing, BUNDLE_PRODUCT_ID } from '@/iap';
import { useAdsStore } from './adsStore';
import { useAdsEnabled } from './enabled';

// The paywall is keyed by a locked region; any paid one sells the same unlock.
const FIRST_PAID_REGION = sampleRegions.find((r) => !r.isFree)?.id;

/**
 * "Remove ads forever?" — opened after every other interstitial (see
 * interstitialPolicy), over whatever screen the player lands on. Mounted once
 * in the root layout. Leads to the paywall, which shows the localised price.
 */
export function RemoveAdsUpsell() {
  const open = useAdsStore((s) => s.upsellOpen);
  const enabled = useAdsEnabled();
  const insets = useSafeAreaInsets();
  // Localised price from the store; empty while loading or if the lookup fails.
  const [price, setPrice] = useState('');
  useEffect(() => {
    if (!open) return;
    let alive = true;
    getStorePricing({ bundleProductId: BUNDLE_PRODUCT_ID })
      .then((p) => alive && setPrice(p.unlockPrice))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);
  if (!open || !enabled || !FIRST_PAID_REGION) return null;

  const close = () => useAdsStore.getState().set({ upsellOpen: false });

  return (
    <Pressable
      testID="remove-ads-upsell"
      onPress={close}
      accessibilityLabel="Close"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.surface.scrim, justifyContent: 'center', padding: spacing.lg }}
    >
      <Pressable
        onPress={() => {}}
        accessibilityViewIsModal
        style={{
          backgroundColor: colors.surface.card,
          borderRadius: radius.xl,
          padding: spacing.lg,
          gap: spacing.sm,
          marginBottom: insets.bottom,
          alignSelf: 'center',
          width: '100%',
          maxWidth: 360,
          ...elevation.sheet,
        }}
      >
        <Text style={{ ...typography.role.eyebrow, color: colors.accent.stampRed }}>Tired of ads?</Text>
        <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.xl, color: colors.ink.primary }}>
          {price ? `Remove ads forever for ${price}?` : 'Remove ads forever?'}
        </Text>
        <Text style={{ ...typography.role.body, color: colors.ink.soft, marginBottom: spacing.xs }}>
          A one-time purchase removes every ad and unlocks all 5 regions. No subscription.
        </Text>
        <Button
          label={price ? `Remove ads · ${price}` : 'Remove ads'}
          fullWidth
          testID="remove-ads-upsell-buy"
          onPress={() => {
            close();
            router.push(`/paywall/${FIRST_PAID_REGION}`);
          }}
        />
        <Button label="Not now" variant="secondary" fullWidth testID="remove-ads-upsell-dismiss" onPress={close} />
      </Pressable>
    </Pressable>
  );
}

export default RemoveAdsUpsell;
