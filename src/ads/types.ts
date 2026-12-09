/**
 * The surface the app uses to drive ads, so screens never touch the SDK directly.
 * `backend.ts` (web) is a no-op; `backend.native.ts` is the AdMob implementation.
 */
export interface AdsBackend {
  /** False on web: nothing ad-related renders or runs. */
  readonly supported: boolean;
  /** One-time: Google UMP consent, then the iOS ATT prompt, then the SDK. */
  initialize(): Promise<void>;
  /** Start loading a rewarded ad (no-op if one is loaded or loading). */
  loadRewarded(): void;
  /** Show the loaded rewarded ad. Resolves true only if the player earned the reward. */
  showRewarded(): Promise<boolean>;
  /** Start loading an interstitial (no-op if one is loaded or loading). */
  loadInterstitial(): void;
  /** Show the loaded interstitial. Resolves true once it was shown and closed. */
  showInterstitial(): Promise<boolean>;
  /** Re-open the Google consent form (Settings → Ad privacy choices). */
  showPrivacyOptions(): Promise<void>;
}
