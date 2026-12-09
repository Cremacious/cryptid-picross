// Web: no ad SDK (it imports native-only modules). Native resolves NativeBanner.native.tsx.
export interface NativeBannerProps {
  nonPersonalized: boolean;
  onFailed: () => void;
}

export function NativeBanner(_props: NativeBannerProps) {
  return null;
}
