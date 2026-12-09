import { adsBackend } from './backend';
import { useAdsStore } from './adsStore';
import { isAdFree } from './enabled';
import { shouldShowInterstitial, shouldOfferUpsell, DEFAULT_CADENCE } from './interstitialPolicy';
import { useProgressStore } from '@/state';

export { BANNER_HEIGHT, REWARDED_HINTS, getAdUnitId } from './config';
export { useAdsStore } from './adsStore';
export { AdBanner } from './AdBanner';
export { isAdFree, useAdsEnabled } from './enabled';
export { RemoveAdsUpsell } from './RemoveAdsUpsell';
export { DEFAULT_CADENCE } from './interstitialPolicy';

let initStarted = false;

/**
 * Boot ads once: consent form (where required), the iOS tracking prompt, then the SDK.
 * Called from Home, after the first-launch intro, so the tracking prompt never lands on
 * top of onboarding. No-op on web and for players who own the unlock.
 */
export async function initAds(): Promise<void> {
  if (initStarted || !adsBackend.supported || isAdFree()) return;
  initStarted = true;
  await adsBackend.initialize();
}

/** Shows a rewarded ad. Resolves true only when the player watched it to the reward. */
export async function showRewardedAd(): Promise<boolean> {
  if (!adsBackend.supported || isAdFree()) return false;
  const ok = await adsBackend.showRewarded();
  return ok;
}

/** Ask for another rewarded ad (e.g. when a puzzle opens). */
export function preloadRewardedAd(): void {
  if (!adsBackend.supported || isAdFree()) return;
  adsBackend.loadRewarded();
}

/**
 * Call when the player leaves the reveal after a solve, BEFORE navigating. Counts the
 * solve and, if the cadence allows and an ad is loaded, shows a full-screen ad and
 * resolves once it closes. Every other ad shown, the "Remove ads forever?" popup opens
 * over whatever screen comes next. Never runs for owners of the unlock or on web.
 */
export async function maybeShowInterstitialAfterSolve(now: number = Date.now()): Promise<void> {
  if (!adsBackend.supported || isAdFree()) return;
  const store = useAdsStore.getState();
  const solvesSinceShown = store.solvesSinceShown + 1;
  store.set({ solvesSinceShown });
  const lifetimeSolves = Object.keys(useProgressStore.getState().solved).length;
  if (!store.interstitialReady) {
    adsBackend.loadInterstitial();
    return;
  }
  if (!shouldShowInterstitial({ solvesSinceShown, lastShownAt: store.lastShownAt, lifetimeSolves }, now, DEFAULT_CADENCE)) {
    return;
  }
  const shown = await adsBackend.showInterstitial();
  if (!shown) return;
  const interstitialsShown = useAdsStore.getState().interstitialsShown + 1;
  useAdsStore.getState().set({
    solvesSinceShown: 0,
    lastShownAt: now,
    interstitialsShown,
    upsellOpen: shouldOfferUpsell(interstitialsShown, DEFAULT_CADENCE),
  });
}

/** Re-open the Google consent form from Settings. */
export async function presentAdPrivacyOptions(): Promise<void> {
  await adsBackend.showPrivacyOptions();
}

/** Test-only: lets each test boot ads again. */
export function __resetAdsForTests(): void {
  initStarted = false;
  useAdsStore.setState({
    ready: false,
    nonPersonalized: true,
    rewardedReady: false,
    interstitialReady: false,
    solvesSinceShown: 0,
    lastShownAt: null,
    interstitialsShown: 0,
    upsellOpen: false,
  });
}
