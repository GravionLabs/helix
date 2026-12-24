import { reflectComponentType, type Type } from '@angular/core';
import * as api from './public_api';

const names = [
  'HxAccess',
  'HxConfigurator',
  'HxConfiguratorAction',
  'HxEmpty',
  'HxError',
  'HxFeaturesWidget',
  'HxFloatingConfigurator',
  'HxFooterWidget',
  'HxHeroWidget',
  'HxHighlightsWidget',
  'HxLanding',
  'HxLogin',
  'HxNotfound',
  'HxPricingWidget',
  'HxTopbarWidget',
  'hxAuthRoutes',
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
    [api.HxConfiguratorAction, 'hx-configurator-action,helix-configurator-action'],
    [api.HxConfigurator, 'hx-configurator,helix-configurator'],
    [api.HxFloatingConfigurator, 'hx-floating-configurator,helix-floating-configurator'],
    [api.HxAccess, 'hx-access,helix-access'],
    [api.HxError, 'hx-error,helix-error'],
    [api.HxLogin, 'hx-login,helix-login'],
    [api.HxEmpty, 'hx-empty,helix-empty'],
    [api.HxNotfound, 'hx-notfound,helix-notfound'],
    [api.HxLanding, 'hx-landing,helix-landing'],
    [api.HxFeaturesWidget, 'hx-features-widget,helix-features-widget'],
    [api.HxFooterWidget, 'hx-footer-widget,helix-footer-widget'],
    [api.HxHeroWidget, 'hx-hero-widget,helix-hero-widget'],
    [api.HxHighlightsWidget, 'hx-highlights-widget,helix-highlights-widget'],
    [api.HxPricingWidget, 'hx-pricing-widget,helix-pricing-widget'],
    [api.HxTopbarWidget, 'hx-topbar-widget,helix-topbar-widget'],
  ])('answers to the new and the old selector: %o', (component, selector) => {
    expect(reflectComponentType(component)?.selector.replaceAll(' ', '')).toBe(selector);
  });
});
