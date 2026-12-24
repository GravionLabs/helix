/** @deprecated Use `HxStatusBarTone` of `@gravionlabs/helix-app`. */
export type HelixStatusBarTone = 'staging' | 'production' | 'success' | 'danger' | 'neutral';

/** @deprecated Use an `hx-status-version` item of `@gravionlabs/helix-app` per version. */
export interface HelixStatusBarVersion {
  label: string;
  value: string;
}
