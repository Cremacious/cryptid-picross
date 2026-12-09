import { AdsBackend } from './types';

// Web build: no ad SDK. Native platforms resolve `backend.native.ts` instead.
export const adsBackend: AdsBackend = {
  supported: false,
  async initialize() {},
  loadRewarded() {},
  async showRewarded() {
    return false;
  },
  loadInterstitial() {},
  async showInterstitial() {
    return false;
  },
  async showPrivacyOptions() {},
};
