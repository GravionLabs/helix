import { inject, type Type } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  hxAppearanceStore,
  provideHxLayoutState,
  provideHxSettings,
  provideHxShortcuts,
  provideHxZoom,
} from '@gravionlabs/helix-app';
import { DemoSettings } from '../../demo-settings';
import { CommandsDemo } from './commands/commands-demo';
import { DesktopComponentsDemo } from './components/desktop-components-demo';
import { APP_MENU_ITEMS } from './app-menu-items';
import { EditorAreaDemo } from './editor-area/editor-area-demo';
import { DesktopOverviewDemo } from './overview/desktop-overview-demo';
import { SettingsDemo } from './settings/settings-demo';

const COMPONENTS: Record<string, Type<unknown>> = {
  overview: DesktopOverviewDemo,
  components: DesktopComponentsDemo,
  commands: CommandsDemo,
  'editor-area': EditorAreaDemo,
  settings: SettingsDemo,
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
  ],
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
