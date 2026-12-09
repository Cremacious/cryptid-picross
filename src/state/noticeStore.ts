import { create } from 'zustand';

export type NoticeKind = 'success' | 'info' | 'error';

export interface Notice {
  kind: NoticeKind;
  title: string;
  message: string;
  /** Button label. Defaults to "OK". */
  confirmLabel?: string;
}

interface NoticeStore {
  notice: Notice | null;
  show: (n: Notice) => void;
  dismiss: () => void;
}

/**
 * One in-app dialog at a time, shown by `NoticeHost` (mounted once in the root
 * layout) so a confirmation survives the screen change that often follows a
 * purchase (the paywall closes into the region list).
 */
export const useNoticeStore = create<NoticeStore>((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  dismiss: () => set({ notice: null }),
}));

export const showNotice = (n: Notice) => useNoticeStore.getState().show(n);
