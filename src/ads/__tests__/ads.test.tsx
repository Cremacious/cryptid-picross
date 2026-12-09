import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { AdBanner, useAdsStore, initAds, __resetAdsForTests } from '@/ads';
import { adsBackend } from '@/ads/backend';
import { PuzzlePlayScreen, SettingsScreen } from '@/components/screens';
import { buildPuzzle } from '@/content/buildPuzzle';
import { usePurchaseStore, useUiStore } from '@/state';
import type { FieldEntry, PuzzleMetadata } from '@/engine';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

const entry: FieldEntry = { title: 'X', body: 'Y', voiceStyle: 'notebook' };
const metadata: PuzzleMetadata = { regionId: 'pnw', order: 7, isCapstone: false };
const PUZZLE = buildPuzzle({ id: 'p-ads', name: 'Test', subtitle: 'sub', grid: [[1, 1], [1, 1]], entry, metadata });

const renderPuzzle = () =>
  render(
    <PuzzlePlayScreen
      puzzle={PUZZLE}
      mode="cozy"
      onExit={() => {}}
      regionName="The Pacific Northwest"
      regionTint="#5D6B4E"
      indexInRegion={1}
      regionTotal={60}
    />,
  );

beforeEach(() => {
  __resetAdsForTests();
  usePurchaseStore.getState().clearAll();
  useUiStore.setState({ target: null, cellState: [], history: [], tool: 'fill', errors: 0, status: 'idle', startedAt: null, elapsedMs: null });
});

describe('ads', () => {
  it('boots the SDK once for free players and marks ads ready', async () => {
    await initAds();
    expect(useAdsStore.getState().ready).toBe(true);
    expect(useAdsStore.getState().nonPersonalized).toBe(false); // mocks grant consent + ATT
  });

  it('never boots ads for a player who owns the unlock', async () => {
    usePurchaseStore.getState().grantPack('bundle');
    await initAds();
    expect(useAdsStore.getState().ready).toBe(false);
  });

  it('shows the banner slot for free players, and the ad once the SDK is ready', () => {
    render(<AdBanner />);
    expect(screen.getByTestId('ad-banner')).toBeTruthy();
    expect(screen.queryByTestId('mock-banner-ad')).toBeNull();
    act(() => useAdsStore.setState({ ready: true }));
    expect(screen.getByTestId('mock-banner-ad')).toBeTruthy();
  });

  it('removes the banner the moment the $1.99 unlock is bought', () => {
    useAdsStore.setState({ ready: true });
    render(<AdBanner />);
    expect(screen.getByTestId('ad-banner')).toBeTruthy();
    act(() => usePurchaseStore.getState().grantPack('bundle'));
    expect(screen.queryByTestId('ad-banner')).toBeNull();
  });

  it('puts a banner under the puzzle board for free players only', () => {
    const { unmount } = renderPuzzle();
    expect(screen.getByTestId('ad-banner')).toBeTruthy();
    unmount();
    usePurchaseStore.getState().grantPack('bundle');
    renderPuzzle();
    expect(screen.queryByTestId('ad-banner')).toBeNull();
  });

  it('offers a rewarded ad when out of hints, and grants a hint only when it is watched', async () => {
    useAdsStore.setState({ ready: true, rewardedReady: true });
    const spy = jest.spyOn(adsBackend, 'showRewarded').mockResolvedValue(true);
    renderPuzzle();
    for (let i = 0; i < 3; i += 1) fireEvent.press(screen.getByTestId('tool-hint'));
    expect(screen.getByTestId('tool-hint-badge')).toHaveTextContent('AD');
    expect(screen.queryByTestId('hint-ad-sheet')).toBeNull(); // never shown unasked

    fireEvent.press(screen.getByTestId('tool-hint'));
    expect(screen.getByTestId('hint-ad-sheet')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId('hint-ad-watch'));
    });
    expect(spy).toHaveBeenCalled();
    expect(screen.queryByTestId('hint-ad-sheet')).toBeNull();
    expect(screen.getByTestId('tool-hint-badge')).toHaveTextContent('1');
    spy.mockRestore();
  });

  it('grants nothing if the rewarded ad is closed early', async () => {
    useAdsStore.setState({ ready: true, rewardedReady: true });
    const spy = jest.spyOn(adsBackend, 'showRewarded').mockResolvedValue(false);
    renderPuzzle();
    for (let i = 0; i < 4; i += 1) fireEvent.press(screen.getByTestId('tool-hint'));
    await act(async () => {
      fireEvent.press(screen.getByTestId('hint-ad-watch'));
    });
    expect(screen.getByTestId('tool-hint-badge')).toHaveTextContent('AD');
    spy.mockRestore();
  });

  it('does not offer a rewarded hint to players who own the unlock', () => {
    usePurchaseStore.getState().grantPack('bundle');
    useAdsStore.setState({ ready: true, rewardedReady: true });
    renderPuzzle();
    for (let i = 0; i < 4; i += 1) fireEvent.press(screen.getByTestId('tool-hint'));
    expect(screen.queryByTestId('hint-ad-sheet')).toBeNull();
    expect(screen.queryByTestId('tool-hint-badge')).toBeNull();
  });

  it('shows Remove ads and Ad privacy in Settings only while ads are on', () => {
    const { unmount } = render(<SettingsScreen onBack={() => {}} onRemoveAds={() => {}} onAdPrivacy={() => {}} />);
    expect(screen.getByTestId('settings-remove-ads')).toBeTruthy();
    expect(screen.getByTestId('settings-ad-privacy')).toBeTruthy();
    unmount();
    usePurchaseStore.getState().grantPack('bundle');
    render(<SettingsScreen onBack={() => {}} onRemoveAds={() => {}} onAdPrivacy={() => {}} />);
    expect(screen.queryByTestId('settings-remove-ads')).toBeNull();
    expect(screen.queryByTestId('settings-ad-privacy')).toBeNull();
  });
});
