import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { purchaseNotice, restoreNotice } from '@/iap';
import { NoticeHost } from '@/components/organisms';
import { useNoticeStore, showNotice } from '@/state';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));

describe('purchase / restore notices', () => {
  it('confirms a successful purchase', () => {
    expect(purchaseNotice({ outcome: 'success' })).toMatchObject({ kind: 'success', title: 'Unlock complete' });
  });
  it('says nothing when the player cancels', () => {
    expect(purchaseNotice({ outcome: 'cancelled' })).toBeNull();
    expect(restoreNotice({ outcome: 'cancelled' }, false)).toBeNull();
  });
  it('explains a failed purchase with the store message', () => {
    const n = purchaseNotice({ outcome: 'error', message: 'Payment declined.' });
    expect(n?.kind).toBe('error');
    expect(n?.message).toContain('Payment declined.');
  });
  it('tells restored and nothing-found apart', () => {
    expect(restoreNotice({ outcome: 'success' }, true)?.title).toBe('Purchases restored');
    expect(restoreNotice({ outcome: 'success' }, false)?.title).toBe('Nothing to restore');
    expect(restoreNotice({ outcome: 'error' }, false)?.title).toBe('Restore failed');
  });
});

describe('NoticeHost', () => {
  beforeEach(() => useNoticeStore.setState({ notice: null }));
  it('shows a notice and dismisses it with OK', () => {
    render(<NoticeHost />);
    expect(screen.queryByTestId('notice')).toBeNull();
    act(() => showNotice({ kind: 'success', title: 'Purchases restored', message: 'Welcome back.' }));
    expect(screen.getByText('Purchases restored')).toBeTruthy();
    fireEvent.press(screen.getByTestId('notice-ok'));
    expect(useNoticeStore.getState().notice).toBeNull();
  });
});
