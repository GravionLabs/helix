import { reflectComponentType, type Type } from '@angular/core';
import * as api from './public_api';

const names = [
  'HX_BREADCRUMB',
  'HX_DEFAULT_TOPBAR_ACTIONS',
  'HxAlertAction',
  'HxDarkModeAction',
  'HxFooter',
  'HxMobileMenuAction',
  'HxNavRail',
  'HxNavRailItem',
  'HxNavigationState',
  'HxSearchAction',
  'HxTopbar',
  'HxWebLayout',
  'defineTopbarActions',
  'hxBreadcrumbsFromRoutes',
  'hxMenuLinksFrom',
  'hxNavGroupsFromMenu',
  'hxRoutesFrom',
];

describe('@gravionlabs/helix-app/web', () => {
  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([...names].sort());
  });

  it.each<[Type<unknown>, string]>([
    [api.HxWebLayout, 'hx-web-layout,helix-app-layout'],
    [api.HxTopbar, 'hx-topbar,helix-topbar'],
    [api.HxAlertAction, 'hx-alert-action,helix-alert-action'],
    [api.HxDarkModeAction, 'hx-dark-mode-action,helix-dark-mode-action'],
    [api.HxMobileMenuAction, 'hx-mobile-menu-action,helix-mobile-menu-action'],
    [api.HxSearchAction, 'hx-search-action,helix-search-action'],
    [api.HxNavRail, 'hx-nav-rail,helix-nav-rail'],
    [api.HxNavRailItem, '[hx-nav-rail-item],[helix-nav-rail-item]'],
    [api.HxFooter, 'hx-footer,helix-footer'],
  ])('answers to the new and the old selector: %o', (component, selector) => {
    expect(reflectComponentType(component)?.selector.replaceAll(' ', '')).toBe(selector);
  });
});
