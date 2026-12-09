import type { Notice } from '@/state/noticeStore';
import type { PurchaseResult } from './types';

/**
 * The in-app confirmation for each purchase / restore result. A cancelled
 * purchase gets no dialog: the player backed out on purpose.
 */
export function purchaseNotice(result: PurchaseResult): Notice | null {
  switch (result.outcome) {
    case 'success':
      return {
        kind: 'success',
        title: 'Unlock complete',
        message: 'Thank you! Every region is open and ads are gone for good. Happy hunting.',
        confirmLabel: 'Start exploring',
      };
    case 'error':
      return {
        kind: 'error',
        title: 'Purchase didn’t go through',
        message: `${result.message ?? 'Something went wrong.'} Please try again.`,
      };
    default:
      return null;
  }
}

/** `restored`: whether the restore actually found the unlock. */
export function restoreNotice(result: PurchaseResult, restored: boolean): Notice | null {
  if (result.outcome === 'success') {
    return restored
      ? {
          kind: 'success',
          title: 'Purchases restored',
          message: 'Your unlock is back: every region is open and ads are off.',
        }
      : {
          kind: 'info',
          title: 'Nothing to restore',
          message: 'We couldn’t find a previous purchase for this Apple ID. If you bought the unlock on another account, sign in with it and try again.',
        };
  }
  if (result.outcome === 'error') {
    return {
      kind: 'error',
      title: 'Restore failed',
      message: `${result.message ?? 'Something went wrong.'} Check your connection and try again.`,
    };
  }
  return null;
}
