import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import { provideHxSettings } from '@gravionlabs/helix-desktop';
import { DesktopComponentsDemo } from './components/desktop-components-demo';
import { DESKTOP_MENU_ITEMS } from './desktop-menu-items';
import { DesktopOverviewDemo } from './overview/desktop-overview-demo';
import { SettingsDemo } from './settings/settings-demo';

const COMPONENTS: Record<string, Type<unknown>> = {
  overview: DesktopOverviewDemo,
  components: DesktopComponentsDemo,
  settings: SettingsDemo,
};

/** The providers of a route, for the pages that need the settings of the shared groups. */
const PROVIDERS: Record<string, Routes[number]['providers']> = {
  settings: [provideHxSettings()],
};

export default [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  ...DESKTOP_MENU_ITEMS.filter((item) => item.path != null && COMPONENTS[item.path]).map(
    (item) => ({
      path: item.path!,
      component: COMPONENTS[item.path!],
      data: { breadcrumb: item.label },
      providers: PROVIDERS[item.path!],
    }),
  ),
  { path: '**', redirectTo: '/notfound' },
] as Routes;
