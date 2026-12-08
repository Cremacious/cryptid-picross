import { create } from 'zustand';

interface AdsState {
  /** The SDK finished initialising (consent + ATT asked). Banners wait for this. */
  ready: boolean;
  /** Ads must be non-personalised (ATT denied or consent not given). */
  nonPersonalized: boolean;
  /** A rewarded ad is loaded and can be shown right now. */
  rewardedReady: boolean;
  set: (patch: Partial<Omit<AdsState, 'set'>>) => void;
}

/** Transient ad state. Never persisted. */
export const useAdsStore = create<AdsState>((set) => ({
  ready: false,
  nonPersonalized: true,
  rewardedReady: false,
  set: (patch) => set(patch),
}));
