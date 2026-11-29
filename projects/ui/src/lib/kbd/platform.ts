/**
 * True on Apple platforms, where the main modifier is Command and shortcuts are written with symbols. `data-platform`
 * of `<html>` (set by `providePlatform()` of helix-desktop) decides; without it, or with `web`, the navigator does.
 */
export function isApplePlatform(): boolean {
  const platform =
    typeof document === 'undefined' ? null : document.documentElement.getAttribute('data-platform');
  if (platform && platform !== 'web') return platform === 'macos' || platform === 'ios';
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad/i.test(nav.userAgentData?.platform ?? nav.platform ?? '');
}
