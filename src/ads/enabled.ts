import { usePurchaseStore } from '@/state';
import { adsBackend } from './backend';

/** The $1.99 "Unlock Everything" purchase (pack `bundle`) removes every ad. */
export function isAdFree(): boolean {
  return usePurchaseStore.getState().ownedPacks.includes('bundle');
}

/**
 * True when this player should see ads: a native build and no ad-free unlock.
 * Reactive — buying the unlock mid-session removes the banners at once.
 */
export function useAdsEnabled(): boolean {
  const adFree = usePurchaseStore((s) => s.ownedPacks.includes('bundle'));
  return adsBackend.supported && !adFree;
}
