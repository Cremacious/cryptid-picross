import { create } from 'zustand';

interface AdsState {
  /** The SDK finished initialising (consent + ATT asked). Banners wait for this. */
  ready: boolean;
  /** Ads must be non-personalised (ATT denied or consent not given). */
  nonPersonalized: boolean;
  /** A rewarded ad is loaded and can be shown right now. */
  rewardedReady: boolean;
  /** An interstitial is loaded. */
  interstitialReady: boolean;
  /** Solves since the last interstitial (this session). */
  solvesSinceShown: number;
  lastShownAt: number | null;
  /** Interstitials shown this session (drives the remove-ads upsell). */
  interstitialsShown: number;
  /** The "Remove ads forever?" popup is open. */
  upsellOpen: boolean;
  set: (patch: Partial<Omit<AdsState, 'set'>>) => void;
}

/** Transient ad state. Never persisted. */
export const useAdsStore = create<AdsState>((set) => ({
  ready: false,
  nonPersonalized: true,
  rewardedReady: false,
  interstitialReady: false,
  solvesSinceShown: 0,
  lastShownAt: null,
  interstitialsShown: 0,
  upsellOpen: false,
  set: (patch) => set(patch),
}));
