import React from 'react';
import { getAdUnitId } from './config';
import type { NativeBannerProps } from './NativeBanner';

/** The AdMob banner itself, loaded lazily so a missing native module renders nothing. */
export function NativeBanner({ nonPersonalized, onFailed }: NativeBannerProps) {
  let gma: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    gma = require('react-native-google-mobile-ads');
  } catch {
    return null;
  }
  const { BannerAd, BannerAdSize, TestIds } = gma;
  return (
    <BannerAd
      unitId={getAdUnitId('banner') ?? TestIds.BANNER}
      size={BannerAdSize.BANNER}
      requestOptions={{ requestNonPersonalizedAdsOnly: nonPersonalized }}
      onAdFailedToLoad={onFailed}
    />
  );
}
