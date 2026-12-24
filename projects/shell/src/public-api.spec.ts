import { reflectComponentType, type Type } from '@angular/core';
import * as web from '@gravionlabs/helix-app/web';
import * as ui from '@gravionlabs/helix-ui';
import * as api from './public-api';
import type {
  AlertItem,
  BadgeSeverity,
  CustomEnvironment,
  Environment,
  EnvironmentValue,
  HelixBreadcrumb,
  HelixEmptyStateSize,
  HelixFeature,
  HelixFooterColumn,
  HelixFooterLink,
  HelixHighlight,
  HelixLoginCredentials,
  HelixNavGroup,
  HelixNavLink,
  HelixNavStyle,
  HelixNotfoundSuggestion,
  HelixPricingPlan,
  HelixRouteMenuItem,
  HelixStatSeverity,
  HelixStatusBarTone,
  HelixStatusBarVersion,
  HelixTestimonial,
  HelixTopbarActionConfig,
  HelixTopbarActionPosition,
  HelixTopbarBuiltInAction,
  HelixTopbarCustomAction,
  LayoutConfig,
  LayoutState,
  MenuMode,
} from './public-api';

/** The types helix-shell exported: this list stops compiling when one of them goes. */
export type Types = [
  AlertItem,
  BadgeSeverity,
  CustomEnvironment,
  Environment,
  EnvironmentValue,
  HelixBreadcrumb,
  HelixEmptyStateSize,
  HelixFeature,
  HelixFooterColumn,
  HelixFooterLink,
  HelixHighlight,
  HelixLoginCredentials,
  HelixNavGroup,
  HelixNavLink,
  HelixNavStyle,
  HelixNotfoundSuggestion,
  HelixPricingPlan,
  HelixRouteMenuItem,
  HelixStatSeverity,
  HelixStatusBarTone,
  HelixStatusBarVersion,
  HelixTestimonial,
  HelixTopbarActionConfig,
  HelixTopbarActionPosition,
  HelixTopbarBuiltInAction,
  HelixTopbarCustomAction,
  LayoutConfig,
  LayoutState,
  MenuMode,
];

/** The values that are aliases, each with the symbol it stands for. */
const ALIASES: readonly (readonly [string, unknown])[] = [
  ['HELIX_BREADCRUMB', web.HX_BREADCRUMB],
  ['HELIX_DEFAULT_TOPBAR_ACTIONS', web.HX_DEFAULT_TOPBAR_ACTIONS],
  ['HelixAccess', web.HxAccess],
  ['HelixAlertAction', web.HxAlertAction],
  ['HelixAppLayout', web.HxWebLayout],
  ['HelixConfigurator', web.HxConfigurator],
  ['HelixConfiguratorAction', web.HxConfiguratorAction],
  ['HelixDarkModeAction', web.HxDarkModeAction],
  ['HelixEmpty', web.HxEmpty],
  ['HelixEmptyState', ui.HxEmptyState],
  ['HelixEnvironmentBadge', ui.HxEnvironmentBadge],
  ['HelixError', web.HxError],
  ['HelixFeaturesWidget', web.HxFeaturesWidget],
  ['HelixFloatingConfigurator', web.HxFloatingConfigurator],
  ['HelixFooter', web.HxFooter],
  ['HelixFooterWidget', web.HxFooterWidget],
  ['HelixHeroWidget', web.HxHeroWidget],
  ['HelixHighlightsWidget', web.HxHighlightsWidget],
  ['HelixLanding', web.HxLanding],
  ['HelixLogin', web.HxLogin],
  ['HelixMobileMenuAction', web.HxMobileMenuAction],
  ['HelixNavRail', web.HxNavRail],
  ['HelixNavRailItem', web.HxNavRailItem],
  ['HelixNotfound', web.HxNotfound],
  ['HelixPageHeader', ui.HxPageHeader],
  ['HelixPricingWidget', web.HxPricingWidget],
  ['HelixSearchAction', web.HxSearchAction],
  ['HelixStatCard', ui.HxStatCard],
  ['HelixTopbar', web.HxTopbar],
  ['HelixTopbarWidget', web.HxTopbarWidget],
  ['authRoutes', web.hxAuthRoutes],
  ['defineTopbarActions', web.defineTopbarActions],
  ['helixBreadcrumbsFromRoutes', web.hxBreadcrumbsFromRoutes],
  ['helixMenuLinksFrom', web.hxMenuLinksFrom],
  ['helixNavGroupsFromMenu', web.hxNavGroupsFromMenu],
  ['helixRoutesFrom', web.hxRoutesFrom],
];

/** The merged parts, which keep their old version here. */
const KEPT = ['HelixBadge', 'HelixFormField', 'HelixSelect', 'HelixStatusBar', 'LayoutStore'];

describe('@gravionlabs/helix-shell', () => {
  it('still exports every name it exported, and no other', () => {
    expect(Object.keys(api).sort()).toEqual([...ALIASES.map(([name]) => name), ...KEPT].sort());
  });

  it.each(ALIASES)('%s is the symbol of its successor', (name, successor) => {
    expect(successor).toBeDefined();
    expect(api[name as keyof typeof api]).toBe(successor);
  });

  it.each<[Type<unknown>, string]>([
    [api.HelixAppLayout, 'helix-app-layout'],
    [api.HelixTopbar, 'helix-topbar'],
    [api.HelixAlertAction, 'helix-alert-action'],
    [api.HelixDarkModeAction, 'helix-dark-mode-action'],
    [api.HelixMobileMenuAction, 'helix-mobile-menu-action'],
    [api.HelixSearchAction, 'helix-search-action'],
    [api.HelixNavRail, 'helix-nav-rail'],
    [api.HelixNavRailItem, '[helix-nav-rail-item]'],
    [api.HelixFooter, 'helix-footer'],
    [api.HelixConfiguratorAction, 'helix-configurator-action'],
    [api.HelixConfigurator, 'helix-configurator'],
    [api.HelixFloatingConfigurator, 'helix-floating-configurator'],
    [api.HelixAccess, 'helix-access'],
    [api.HelixError, 'helix-error'],
    [api.HelixLogin, 'helix-login'],
    [api.HelixEmpty, 'helix-empty'],
    [api.HelixNotfound, 'helix-notfound'],
    [api.HelixLanding, 'helix-landing'],
    [api.HelixFeaturesWidget, 'helix-features-widget'],
    [api.HelixFooterWidget, 'helix-footer-widget'],
    [api.HelixHeroWidget, 'helix-hero-widget'],
    [api.HelixHighlightsWidget, 'helix-highlights-widget'],
    [api.HelixPricingWidget, 'helix-pricing-widget'],
    [api.HelixTopbarWidget, 'helix-topbar-widget'],
    [api.HelixPageHeader, 'helix-page-header'],
    [api.HelixStatCard, 'helix-stat-card'],
    [api.HelixEmptyState, 'helix-empty-state'],
    [api.HelixEnvironmentBadge, 'helix-environment-badge'],
    [api.HelixStatusBar, 'helix-status-bar'],
    [api.HelixFormField, 'helix-form-field'],
    [api.HelixSelect, 'helix-select'],
    [api.HelixBadge, 'helix-badge'],
  ])('answers to the old selector: %o', (component, selector) => {
    expect(
      reflectComponentType(component)
        ?.selector.split(',')
        .map((s) => s.trim()),
    ).toContain(selector);
  });
});
