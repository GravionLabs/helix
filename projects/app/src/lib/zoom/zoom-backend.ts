import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, InjectionToken, PLATFORM_ID } from '@angular/core';

/** Brings a zoom to the screen. */
export interface HxZoomBackend {
  /** `percent` is the zoom in percent; 100 is no zoom. May throw or reject: `HxZoom` reports it. */
  apply(percent: number): void | Promise<void>;
}

/**
 * Sets the CSS `zoom` of `<html>` to `percent / 100`, and removes it at 100. Without an element (the server)
 * it does nothing. By default the element is the root element of the global `document`, if there is one.
 */
export function hxCssZoomBackend(root?: HTMLElement | null): HxZoomBackend {
  return {
    apply: (percent) => {
      const element = root === undefined ? globalThis.document?.documentElement : root;
      if (!element) return;
      if (percent === 100) element.style.removeProperty('zoom');
      else element.style.setProperty('zoom', String(percent / 100));
    },
  };
}

/** How the zoom reaches the screen: by default `hxCssZoomBackend()`, nothing on the server. */
export const HX_ZOOM_BACKEND = new InjectionToken<HxZoomBackend>('HX_ZOOM_BACKEND', {
  providedIn: 'root',
  factory: () =>
    hxCssZoomBackend(
      isPlatformBrowser(inject(PLATFORM_ID)) ? inject(DOCUMENT).documentElement : null,
    ),
});
