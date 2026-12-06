import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, InjectionToken, PLATFORM_ID } from '@angular/core';
import { localStorageBackend } from './local-storage-backend';
import { hxMemoryStorageBackend } from './memory-storage-backend';
import type { HxStorageBackend } from './storage-model';

/** Where the app keeps its documents: by default `localStorage` in the browser, the memory on the server. */
export const HX_STORAGE_BACKEND = new InjectionToken<HxStorageBackend>('HX_STORAGE_BACKEND', {
  providedIn: 'root',
  factory: () => {
    const view = inject(DOCUMENT).defaultView;
    return isPlatformBrowser(inject(PLATFORM_ID))
      ? localStorageBackend(() => view)
      : hxMemoryStorageBackend();
  },
});
