import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { useAdsEnabled } from './enabled';
import { useAdsStore } from './adsStore';
import { BANNER_HEIGHT } from './config';
import { NativeBanner } from './NativeBanner';

export interface AdBannerProps {
  /**
   * Sit flush on the bottom edge and pad for the home indicator (default). Screens put
   * the banner as their last child and drop their own bottom inset while it shows.
   */
  padBottomInset?: boolean;
  testID?: string;
}

/**
 * A standard 320x50 banner pinned to the bottom of a screen. Renders nothing for
 * players who own the unlock or on web. While ads are on, the 50pt slot is always
 * reserved — even before the ad loads or if it never fills — so the board and lists
 * never jump when an ad arrives.
 */
export function AdBanner({ padBottomInset = true, testID = 'ad-banner' }: AdBannerProps) {
  const enabled = useAdsEnabled();
  const ready = useAdsStore((s) => s.ready);
  const nonPersonalized = useAdsStore((s) => s.nonPersonalized);
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);

  if (!enabled) return null;

  const ad = ready && !failed ? <NativeBanner nonPersonalized={nonPersonalized} onFailed={() => setFailed(true)} /> : null;

  return (
    <View
      testID={testID}
      accessibilityLabel="Advertisement"
      style={{
        backgroundColor: colors.surface.sunken,
        paddingBottom: padBottomInset ? insets.bottom : 0,
        alignItems: 'center',
      }}
    >
      <View style={{ height: BANNER_HEIGHT, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
        {ad}
      </View>
    </View>
  );
}

export default AdBanner;
