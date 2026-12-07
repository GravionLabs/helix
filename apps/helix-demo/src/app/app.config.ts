import { provideHttpClient, withFetch } from '@angular/common/http';
import { type ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import {
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withInMemoryScrolling,
} from '@angular/router';
import { provideHxSettingsStore } from '@gravionlabs/helix-app';
import { provideHxTheme } from '@gravionlabs/helix-ui';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { appRoutes } from './app.routes';
import { DEMO_SETTINGS_OPTIONS } from './demo-settings';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      appRoutes,
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
      withEnabledBlockingInitialNavigation(),
    ),
    provideHttpClient(withFetch()),
    provideZonelessChangeDetection(),
    // Dark mode, primary colour and surface (the shell's configurator and top bar change them). The demo
    // starts light, as it always did, and fades between the schemes.
    provideHxTheme({ dark: false, viewTransition: true }),
    // The values of the settings page (theme mode, density, UI font) survive a reload. Provided here: app
    // initializers run for the root injector only, so the store is loaded before the first render.
    provideHxSettingsStore(DEMO_SETTINGS_OPTIONS),
    provideHighlightOptions({
      coreLibraryLoader: () => import('highlight.js/lib/core'),
      languages: {
        typescript: () => import('highlight.js/lib/languages/typescript'),
        scss: () => import('highlight.js/lib/languages/scss'),
        xml: () => import('highlight.js/lib/languages/xml'),
        json: () => import('highlight.js/lib/languages/json'),
      },
      themePath: 'hljs-themes/github.min.css',
    }),
  ],
};
