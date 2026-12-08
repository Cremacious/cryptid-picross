import { adsBackend } from './backend';
import { useAdsStore } from './adsStore';
import { isAdFree } from './enabled';

export { BANNER_HEIGHT, REWARDED_HINTS, getAdUnitId } from './config';
export { useAdsStore } from './adsStore';
export { AdBanner } from './AdBanner';
export { isAdFree, useAdsEnabled } from './enabled';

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

/** Re-open the Google consent form from Settings. */
export async function presentAdPrivacyOptions(): Promise<void> {
  await adsBackend.showPrivacyOptions();
}

/** Test-only: lets each test boot ads again. */
export function __resetAdsForTests(): void {
  initStarted = false;
  useAdsStore.setState({ ready: false, nonPersonalized: true, rewardedReady: false });
}
