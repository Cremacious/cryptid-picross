/**
 * When a full-screen ad may show. Pure, so the cadence is unit-tested on its own.
 * Ads only ever show between puzzles (leaving the reveal), never during play.
 */
export interface InterstitialCadence {
  /** Show on every Nth solve (counted since the last interstitial). */
  everyNSolves: number;
  /** Never two closer together than this. */
  minIntervalMs: number;
  /** New players get this many lifetime solves with no full-screen ads at all. */
  graceSolves: number;
  /** Offer "Remove ads forever?" after every Nth interstitial actually shown. */
  upsellEveryNAds: number;
}

export const DEFAULT_CADENCE: InterstitialCadence = {
  everyNSolves: 3,
  minIntervalMs: 4 * 60 * 1000,
  graceSolves: 5,
  upsellEveryNAds: 2,
};

export interface InterstitialState {
  solvesSinceShown: number;
  lastShownAt: number | null;
  lifetimeSolves: number;
}

export function shouldShowInterstitial(
  s: InterstitialState,
  now: number,
  c: InterstitialCadence = DEFAULT_CADENCE,
): boolean {
  if (s.lifetimeSolves <= c.graceSolves) return false;
  if (s.solvesSinceShown < c.everyNSolves) return false;
  if (s.lastShownAt != null && now - s.lastShownAt < c.minIntervalMs) return false;
  return true;
}

export function shouldOfferUpsell(adsShown: number, c: InterstitialCadence = DEFAULT_CADENCE): boolean {
  return adsShown > 0 && adsShown % c.upsellEveryNAds === 0;
}
