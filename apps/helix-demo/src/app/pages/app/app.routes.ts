import { inject, type Type } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  HX_UPDATE_BACKEND,
  hxAppearanceStore,
  type HxUpdateBackend,
  HxUpdateService,
  provideHxLayoutState,
  provideHxSettings,
  provideHxShortcuts,
  provideHxUpdateSettings,
  provideHxZoom,
} from '@gravionlabs/helix-app';
import { DemoSettings } from '../../demo-settings';
import { CommandsDemo } from './commands/commands-demo';
import { DesktopComponentsDemo } from './components/desktop-components-demo';
import { APP_MENU_ITEMS } from './app-menu-items';
import { EditorAreaDemo } from './editor-area/editor-area-demo';
import { DesktopOverviewDemo } from './overview/desktop-overview-demo';
import { ReleaseNotesDemo } from './release-notes/release-notes-demo';
import { provideSampleReleaseNotes } from './release-notes/sample-release-notes';
import { SettingsDemo } from './settings/settings-demo';
import { SettingsServerDemo } from './settings-server/settings-server-demo';
import { provideSampleUpdates } from './updates/sample-update-backend';
import { UpdatesDemo } from './updates/updates-demo';

/** A backend that finds an update after a moment, so the page "Updates" has something to show. */
const fakeUpdateBackend: HxUpdateBackend = {
  check: () =>
    new Promise((resolve) =>
      setTimeout(() => resolve({ version: '2.0.0', notes: 'Demo update', date: null }), 600),
    ),
  install: (onProgress) =>
    new Promise((resolve) => {
      let percent = 0;
      const timer = setInterval(() => {
        percent += 20;
        onProgress?.(percent);
        if (percent >= 100) {
          clearInterval(timer);
          resolve();
        }
      }, 300);
    }),
  relaunch: () => Promise.resolve(),
};

const COMPONENTS: Record<string, Type<unknown>> = {
  overview: DesktopOverviewDemo,
  components: DesktopComponentsDemo,
  commands: CommandsDemo,
  'editor-area': EditorAreaDemo,
  settings: SettingsDemo,
  'settings-server': SettingsServerDemo,
  updates: UpdatesDemo,
  'release-notes': ReleaseNotesDemo,
};

/** The providers of a route, for the pages that need the settings of the shared groups. */
const PROVIDERS: Record<string, Routes[number]['providers']> = {
  overview: [
    provideHxLayoutState({
      key: 'demo-overview-layout',
      defaults: {
        sidebarWidth: 300,
        activeId: 'spaces',
        panelOpen: true,
        panelWidth: 280,
      },
    }),
  ],
  components: [provideHxShortcuts(), provideHxZoom({ key: 'demo-components-zoom' })],
  commands: [provideHxShortcuts()],
  settings: [
    provideHxSettings({
      appearance: { store: () => hxAppearanceStore(inject(DemoSettings)) },
    }),
    provideHxUpdateSettings({ storageKey: 'demo-settings-auto-update' }),
    { provide: HX_UPDATE_BACKEND, useValue: fakeUpdateBackend },
    // The service is `providedIn: 'root'`: only an instance of this route sees the providers above.
    HxUpdateService,
  ],
  updates: provideSampleUpdates(),
  'release-notes': provideSampleReleaseNotes(),
};

export default [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  ...APP_MENU_ITEMS.filter((item) => item.path != null && COMPONENTS[item.path]).map((item) => ({
    path: item.path!,
    component: COMPONENTS[item.path!],
    data: { breadcrumb: item.label },
    providers: PROVIDERS[item.path!],
  })),
  { path: '**', redirectTo: '/notfound' },
] as Routes;
