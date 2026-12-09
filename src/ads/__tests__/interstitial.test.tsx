import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { router } from 'expo-router';
import {
  maybeShowInterstitialAfterSolve,
  RemoveAdsUpsell,
  useAdsStore,
  __resetAdsForTests,
} from '@/ads';
import { adsBackend } from '@/ads/backend';
import { shouldShowInterstitial, shouldOfferUpsell, DEFAULT_CADENCE } from '@/ads/interstitialPolicy';
import { usePurchaseStore, useProgressStore } from '@/state';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const MIN = 60 * 1000;
const solvedMap = (n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i}`, { time: 1, mistakes: 0, lastPlayedAt: i, solvedAt: i, playCount: 1 }]));

describe('interstitial cadence', () => {
  const base = { solvesSinceShown: 3, lastShownAt: null, lifetimeSolves: 20 };
  it('shows on every 3rd solve', () => {
    expect(shouldShowInterstitial({ ...base, solvesSinceShown: 2 }, 0)).toBe(false);
    expect(shouldShowInterstitial(base, 0)).toBe(true);
  });
  it('never within 4 minutes of the last one', () => {
    expect(shouldShowInterstitial({ ...base, lastShownAt: 0 }, 3 * MIN)).toBe(false);
    expect(shouldShowInterstitial({ ...base, lastShownAt: 0 }, 4 * MIN)).toBe(true);
  });
  it('never in a new player\'s first 5 solves', () => {
    expect(shouldShowInterstitial({ ...base, lifetimeSolves: 5 }, 0)).toBe(false);
    expect(shouldShowInterstitial({ ...base, lifetimeSolves: 6 }, 0)).toBe(true);
  });
  it('offers the upsell after every other interstitial', () => {
    expect([1, 2, 3, 4].map((n) => shouldOfferUpsell(n))).toEqual([false, true, false, true]);
    expect(DEFAULT_CADENCE.upsellEveryNAds).toBe(2);
  });
});

describe('maybeShowInterstitialAfterSolve', () => {
  let show: jest.SpyInstance;
  beforeEach(() => {
    __resetAdsForTests();
    usePurchaseStore.getState().clearAll();
    useProgressStore.setState({ solved: solvedMap(10) });
    useAdsStore.setState({ ready: true, interstitialReady: true });
    show = jest.spyOn(adsBackend, 'showInterstitial').mockResolvedValue(true);
  });
  afterEach(() => show.mockRestore());

  it('shows an ad on the 3rd solve, then the upsell after the 2nd ad', async () => {
    let t = 0;
    for (let i = 0; i < 3; i += 1) await maybeShowInterstitialAfterSolve(t);
    expect(show).toHaveBeenCalledTimes(1);
    expect(useAdsStore.getState().upsellOpen).toBe(false);

    t += 5 * MIN;
    for (let i = 0; i < 3; i += 1) await maybeShowInterstitialAfterSolve(t);
    expect(show).toHaveBeenCalledTimes(2);
    expect(useAdsStore.getState().upsellOpen).toBe(true);
  });

  it('respects the 4-minute gap', async () => {
    for (let i = 0; i < 3; i += 1) await maybeShowInterstitialAfterSolve(0);
    for (let i = 0; i < 3; i += 1) await maybeShowInterstitialAfterSolve(1 * MIN);
    expect(show).toHaveBeenCalledTimes(1);
    await maybeShowInterstitialAfterSolve(5 * MIN);
    expect(show).toHaveBeenCalledTimes(2);
  });

  it('shows nothing during a new player\'s first 5 solves', async () => {
    useProgressStore.setState({ solved: solvedMap(4) });
    for (let i = 0; i < 3; i += 1) await maybeShowInterstitialAfterSolve(0);
    expect(show).not.toHaveBeenCalled();
  });

  it('never shows for owners of the unlock', async () => {
    usePurchaseStore.getState().grantPack('bundle');
    for (let i = 0; i < 6; i += 1) await maybeShowInterstitialAfterSolve(i * 10 * MIN);
    expect(show).not.toHaveBeenCalled();
  });
});

describe('RemoveAdsUpsell', () => {
  beforeEach(() => {
    __resetAdsForTests();
    usePurchaseStore.getState().clearAll();
    (router.push as jest.Mock).mockClear();
  });

  it('is hidden until opened', () => {
    render(<RemoveAdsUpsell />);
    expect(screen.queryByTestId('remove-ads-upsell')).toBeNull();
  });

  it('leads to the paywall', async () => {
    useAdsStore.setState({ upsellOpen: true });
    render(<RemoveAdsUpsell />);
    await act(async () => {});
    fireEvent.press(screen.getByTestId('remove-ads-upsell-buy'));
    expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/paywall\//));
    expect(useAdsStore.getState().upsellOpen).toBe(false);
  });

  it('"Not now" just closes it', async () => {
    useAdsStore.setState({ upsellOpen: true });
    render(<RemoveAdsUpsell />);
    await act(async () => {});
    fireEvent.press(screen.getByTestId('remove-ads-upsell-dismiss'));
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByTestId('remove-ads-upsell')).toBeNull();
  });

  it('never appears for owners of the unlock', () => {
    usePurchaseStore.getState().grantPack('bundle');
    useAdsStore.setState({ upsellOpen: true });
    render(<RemoveAdsUpsell />);
    expect(screen.queryByTestId('remove-ads-upsell')).toBeNull();
  });
});
