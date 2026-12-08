export interface SolvedEntry {
  time: number; // best solve time in seconds
  mistakes: number; // wrong fills on the best run
  solvedAt: number; // Unix ms of first solve
  lastPlayedAt: number; // Unix ms of most recent play
  playCount: number; // total times solved
}

export interface ProgressStateV1 {
  solved: Record<string, SolvedEntry>; // key = puzzle id
  onboardingCompleted: boolean;
  firstLaunchAt: number;
  /**
   * Which version of the first-launch intro the player has seen. Absent in
   * saves from before the Dec 2026 intro, so those players see the new intro
   * once too. Compare against INTRO_VERSION, never against `true`.
   */
  introVersion?: number;
}

export interface SettingsStateV1 {
  mode: 'cozy' | 'classic';
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reduceMotion: boolean;
  ambientAudioVolume: number; // 0..1
  effectsAudioVolume: number; // 0..1
  /** Shade the row and column under the player's finger. Absent = on. */
  highlightLines?: boolean;
}

export interface PurchaseHistoryEntry {
  productId: string;
  purchasedAt: number;
  price?: string;
}

export interface PurchaseStateV1 {
  ownedRegions: string[];
  ownedPacks: string[];
  lastRestoredAt: number | null;
  purchaseHistory: PurchaseHistoryEntry[];
}

export interface SaveStateV1 {
  version: 1;
  savedAt: number; // Unix ms
  progress: ProgressStateV1;
  settings: SettingsStateV1;
  purchases: PurchaseStateV1;
}
