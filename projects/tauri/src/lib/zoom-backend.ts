import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { HX_ZOOM_BACKEND, type HxZoomBackend, hxCssZoomBackend } from '@gravionlabs/helix-app';
import { isTauri } from './update-backend';

/**
 * The zoom backend on the webview zoom of Tauri, as the zoom of the browser: sharper than a CSS zoom and without
 * layout side effects. `@tauri-apps/api/webview` is loaded on first use. The permission
 * `core:webview:allow-set-webview-zoom` must be in the capability of the window; without it `apply` rejects
 * with the message of Tauri.
 */
export function tauriZoomBackend(): HxZoomBackend {
  return {
    async apply(percent) {
      const { getCurrentWebview } = await import('@tauri-apps/api/webview');
      try {
        await getCurrentWebview().setZoom(percent / 100);
      } catch (e) {
        // Tauri rejects with a plain string.
        throw e instanceof Error ? e : new Error(String(e));
      }
    },
  };
}

/** The zoom backend for the current environment: the webview zoom inside Tauri, the CSS zoom outside. */
export function defaultZoomBackend(): HxZoomBackend {
  return isTauri() ? tauriZoomBackend() : hxCssZoomBackend();
}

/**
 * Let `HxZoom` zoom the webview inside Tauri; outside Tauri the CSS backend stays. Needs the permission
 * `core:webview:allow-set-webview-zoom`.
 */
export function provideHxTauriZoom(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: HX_ZOOM_BACKEND, useFactory: defaultZoomBackend }]);
}
