import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Ad unit ids live in app.json → expo.extra.admob. Any id left empty falls back to
 * Google's public TEST unit, so builds show labelled "Test Ad" creatives until the real
 * units are pasted in. Shipping to the App Store with test ids earns nothing, so
 * docs/ADS_SETUP.md lists every id that must be replaced before submission.
 */
export interface AdmobExtra {
  iosBannerAdUnitId?: string;
  iosRewardedAdUnitId?: string;
  iosInterstitialAdUnitId?: string;
  androidBannerAdUnitId?: string;
  androidRewardedAdUnitId?: string;
  androidInterstitialAdUnitId?: string;
}

export function getAdmobConfig(): AdmobExtra {
  const extra = (Constants.expoConfig?.extra ?? {}) as { admob?: AdmobExtra };
  return extra.admob ?? {};
}

export type AdFormat = 'banner' | 'rewarded' | 'interstitial';

/** The configured unit id for this platform and format, or undefined (→ test unit). */
export function getAdUnitId(format: AdFormat): string | undefined {
  const cfg = getAdmobConfig();
  const ios = { banner: cfg.iosBannerAdUnitId, rewarded: cfg.iosRewardedAdUnitId, interstitial: cfg.iosInterstitialAdUnitId }[format];
  const android = {
    banner: cfg.androidBannerAdUnitId,
    rewarded: cfg.androidRewardedAdUnitId,
    interstitial: cfg.androidInterstitialAdUnitId,
  }[format];
  if (Platform.OS === 'ios') return ios || undefined;
  if (Platform.OS === 'android') return android || undefined;
  return undefined;
}

/** Standard banner height. The 320x50 BANNER size is used so every screen can budget for it. */
export const BANNER_HEIGHT = 50;

/** Extra hints a rewarded ad grants. */
export const REWARDED_HINTS = 1;
