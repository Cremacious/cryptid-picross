import { Platform } from 'react-native';
import { AdsBackend } from './types';
import { getAdUnitId } from './config';
import { useAdsStore } from './adsStore';

/**
 * AdMob via `react-native-google-mobile-ads`. The SDK is required lazily so a missing
 * native module (an old dev client, Expo Go) degrades to "no ads" instead of a crash.
 * Every SDK error is swallowed: an ad that fails to load is simply not shown.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
function gma(): any {
  return require('react-native-google-mobile-ads');
}

async function requestConsentAndTracking(): Promise<boolean> {
  let personalized = true;
  // Google UMP (GDPR/US-state consent). Shows a form only where the law requires one.
  try {
    const { AdsConsent } = gma();
    await AdsConsent.requestInfoUpdate();
    await AdsConsent.loadAndShowConsentFormIfRequired();
    const choices = await AdsConsent.getUserChoices?.();
    if (choices && choices.selectPersonalisedAds === false) personalized = false;
  } catch {
    personalized = false;
  }
  // Apple ATT. Denied or unavailable → non-personalised ads only.
  if (Platform.OS === 'ios') {
    try {
      const { requestTrackingPermissionsAsync } = require('expo-tracking-transparency');
      const { status } = await requestTrackingPermissionsAsync();
      if (status !== 'granted') personalized = false;
    } catch {
      personalized = false;
    }
  }
  return personalized;
}

let rewarded: any = null;
let rewardedLoading = false;
let pending: ((earned: boolean) => void) | null = null;
let earned = false;

let interstitial: any = null;
let interstitialLoading = false;
let interstitialPending: ((shown: boolean) => void) | null = null;

function resolvePending(value: boolean) {
  const done = pending;
  pending = null;
  done?.(value);
}

export const adsBackend: AdsBackend = {
  supported: true,

  async initialize() {
    try {
      const personalized = await requestConsentAndTracking();
      const mobileAds = gma().default();
      // Family-friendly creatives only (the app is rated 4+).
      await mobileAds.setRequestConfiguration?.({ maxAdContentRating: gma().MaxAdContentRating?.PG ?? 'PG' });
      await mobileAds.initialize();
      useAdsStore.getState().set({ ready: true, nonPersonalized: !personalized });
      adsBackend.loadRewarded();
      adsBackend.loadInterstitial();
    } catch {
      // SDK unavailable: stay not-ready, so nothing ad-related renders.
    }
  },

  loadRewarded() {
    const { ready, rewardedReady, nonPersonalized } = useAdsStore.getState();
    if (!ready || rewardedReady || rewardedLoading) return;
    try {
      const { RewardedAd, RewardedAdEventType, AdEventType, TestIds } = gma();
      const ad = RewardedAd.createForAdRequest(getAdUnitId('rewarded') ?? TestIds.REWARDED, {
        requestNonPersonalizedAdsOnly: nonPersonalized,
      });
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
        rewardedLoading = false;
        useAdsStore.getState().set({ rewardedReady: true });
      });
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        useAdsStore.getState().set({ rewardedReady: false });
        resolvePending(earned);
        earned = false;
        rewarded = null;
        adsBackend.loadRewarded();
      });
      ad.addAdEventListener(AdEventType.ERROR, () => {
        rewardedLoading = false;
        useAdsStore.getState().set({ rewardedReady: false });
        resolvePending(false);
        rewarded = null;
      });
      rewarded = ad;
      rewardedLoading = true;
      ad.load();
    } catch {
      rewardedLoading = false;
      rewarded = null;
    }
  },

  async showRewarded() {
    if (!rewarded || !useAdsStore.getState().rewardedReady) return false;
    earned = false;
    return new Promise<boolean>((resolve) => {
      pending = resolve;
      Promise.resolve(rewarded.show()).catch(() => resolvePending(false));
    });
  },

  loadInterstitial() {
    const { ready, interstitialReady, nonPersonalized } = useAdsStore.getState();
    if (!ready || interstitialReady || interstitialLoading) return;
    try {
      const { InterstitialAd, AdEventType, TestIds } = gma();
      const ad = InterstitialAd.createForAdRequest(getAdUnitId('interstitial') ?? TestIds.INTERSTITIAL, {
        requestNonPersonalizedAdsOnly: nonPersonalized,
      });
      ad.addAdEventListener(AdEventType.LOADED, () => {
        interstitialLoading = false;
        useAdsStore.getState().set({ interstitialReady: true });
      });
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        useAdsStore.getState().set({ interstitialReady: false });
        const done = interstitialPending;
        interstitialPending = null;
        done?.(true);
        interstitial = null;
        adsBackend.loadInterstitial();
      });
      ad.addAdEventListener(AdEventType.ERROR, () => {
        interstitialLoading = false;
        useAdsStore.getState().set({ interstitialReady: false });
        const done = interstitialPending;
        interstitialPending = null;
        done?.(false);
        interstitial = null;
      });
      interstitial = ad;
      interstitialLoading = true;
      ad.load();
    } catch {
      interstitialLoading = false;
      interstitial = null;
    }
  },

  async showInterstitial() {
    if (!interstitial || !useAdsStore.getState().interstitialReady) return false;
    return new Promise<boolean>((resolve) => {
      interstitialPending = resolve;
      Promise.resolve(interstitial.show()).catch(() => {
        interstitialPending = null;
        resolve(false);
      });
    });
  },

  async showPrivacyOptions() {
    try {
      await gma().AdsConsent.showPrivacyOptionsForm();
    } catch {
      // Not required in this region: nothing to show.
    }
  },
};
