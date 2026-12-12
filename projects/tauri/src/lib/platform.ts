import { DOCUMENT } from '@angular/common';
import { type EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { type HxOs, setHxPlatform } from '@gravionlabs/helix-app';
import { isTauri } from './update-backend';

/**
 * Detect the operating system from the user agent; `web` outside Tauri.
 * The WKWebView of an iPad reports a Mac user agent (desktop mode), so a Mac user agent
 * with more than one touch point is an iPad and reports `ios`.
 */
export function detectHxOs(
  ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent,
  tauri: boolean = isTauri(),
  touchPoints: number = typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints,
): HxOs {
  if (!tauri) return 'web';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/windows/i.test(ua)) return 'windows';
  if (/mac/i.test(ua)) return touchPoints > 1 ? 'ios' : 'macos';
  if (/linux|x11/i.test(ua)) return 'linux';
  return 'web';
}

/** Set `data-platform` on the root element at startup: macos, windows, linux, ios, android or web. */
export function providePlatform(os?: HxOs): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    setHxPlatform(os ?? detectHxOs(), inject(DOCUMENT).documentElement);
  });
}
