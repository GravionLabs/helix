/*
 * Public API Surface of @gravionlabs/helix-shell
 *
 * The package is obsolete (ADR 0041). What has a successor with the same inputs is an alias of it, from
 * `@gravionlabs/helix-app/web` or `@gravionlabs/helix-ui`. The status bar, the form field, the select, the badge
 * and `LayoutStore` keep code of their own, since their successors are used differently.
 * The way over is in docs/MIGRATION-helix-shell.md.
 *
 * Types are aliases of their own and not re-exports: the bundled typings would lose the `@deprecated` of a re-exported
 * type. `scripts/annotate-shell-types.mjs` puts the one of each re-exported value back after the build.
 */

import type * as web from '@gravionlabs/helix-app/web';
import type * as ui from '@gravionlabs/helix-ui';

// Merged parts, kept in their old version
export { HelixFormField } from './lib/form/form-field/form-field';
export { HelixSelect } from './lib/form/select/select';
export { HelixStatusBar } from './lib/status-bar/status-bar';
export type { HelixStatusBarTone, HelixStatusBarVersion } from './lib/status-bar/status-bar.model';
export type { BadgeSeverity } from './lib/badge/badge';
export { HelixBadge } from './lib/badge/badge';
export * from './lib/store';

// The layout of a web app
export {
  /** @deprecated Use `hxAuthRoutes` of `@gravionlabs/helix-app/web`. */
  hxAuthRoutes as authRoutes,
  /** @deprecated Use `defineTopbarActions` of `@gravionlabs/helix-app/web`. */
  defineTopbarActions,
  /** @deprecated Use `HX_BREADCRUMB` of `@gravionlabs/helix-app/web`. */
  HX_BREADCRUMB as HELIX_BREADCRUMB,
  /** @deprecated Use `HX_DEFAULT_TOPBAR_ACTIONS` of `@gravionlabs/helix-app/web`. */
  HX_DEFAULT_TOPBAR_ACTIONS as HELIX_DEFAULT_TOPBAR_ACTIONS,
  /** @deprecated Use `HxAccess` of `@gravionlabs/helix-app/web`. */
  HxAccess as HelixAccess,
  /** @deprecated Use `HxAlertAction` of `@gravionlabs/helix-app/web`. */
  HxAlertAction as HelixAlertAction,
  /** @deprecated Use `HxWebLayout` of `@gravionlabs/helix-app/web`. */
  HxWebLayout as HelixAppLayout,
  /** @deprecated Use `hxBreadcrumbsFromRoutes` of `@gravionlabs/helix-app/web`. */
  hxBreadcrumbsFromRoutes as helixBreadcrumbsFromRoutes,
  /** @deprecated Use `HxConfigurator` of `@gravionlabs/helix-app/web`. */
  HxConfigurator as HelixConfigurator,
  /** @deprecated Use `HxConfiguratorAction` of `@gravionlabs/helix-app/web`. */
  HxConfiguratorAction as HelixConfiguratorAction,
  /** @deprecated Use `HxDarkModeAction` of `@gravionlabs/helix-app/web`. */
  HxDarkModeAction as HelixDarkModeAction,
  /** @deprecated Use `HxEmpty` of `@gravionlabs/helix-app/web`. */
  HxEmpty as HelixEmpty,
  /** @deprecated Use `HxError` of `@gravionlabs/helix-app/web`. */
  HxError as HelixError,
  /** @deprecated Use `HxFeaturesWidget` of `@gravionlabs/helix-app/web`. */
  HxFeaturesWidget as HelixFeaturesWidget,
  /** @deprecated Use `HxFloatingConfigurator` of `@gravionlabs/helix-app/web`. */
  HxFloatingConfigurator as HelixFloatingConfigurator,
  /** @deprecated Use `HxFooter` of `@gravionlabs/helix-app/web`. */
  HxFooter as HelixFooter,
  /** @deprecated Use `HxFooterWidget` of `@gravionlabs/helix-app/web`. */
  HxFooterWidget as HelixFooterWidget,
  /** @deprecated Use `HxHeroWidget` of `@gravionlabs/helix-app/web`. */
  HxHeroWidget as HelixHeroWidget,
  /** @deprecated Use `HxHighlightsWidget` of `@gravionlabs/helix-app/web`. */
  HxHighlightsWidget as HelixHighlightsWidget,
  /** @deprecated Use `HxLanding` of `@gravionlabs/helix-app/web`. */
  HxLanding as HelixLanding,
  /** @deprecated Use `HxLogin` of `@gravionlabs/helix-app/web`. */
  HxLogin as HelixLogin,
  /** @deprecated Use `hxMenuLinksFrom` of `@gravionlabs/helix-app/web`. */
  hxMenuLinksFrom as helixMenuLinksFrom,
  /** @deprecated Use `HxMobileMenuAction` of `@gravionlabs/helix-app/web`. */
  HxMobileMenuAction as HelixMobileMenuAction,
  /** @deprecated Use `hxNavGroupsFromMenu` of `@gravionlabs/helix-app/web`. */
  hxNavGroupsFromMenu as helixNavGroupsFromMenu,
  /** @deprecated Use `HxNavRail` of `@gravionlabs/helix-app/web`. */
  HxNavRail as HelixNavRail,
  /** @deprecated Use `HxNavRailItem` of `@gravionlabs/helix-app/web`. */
  HxNavRailItem as HelixNavRailItem,
  /** @deprecated Use `HxNotfound` of `@gravionlabs/helix-app/web`. */
  HxNotfound as HelixNotfound,
  /** @deprecated Use `HxPricingWidget` of `@gravionlabs/helix-app/web`. */
  HxPricingWidget as HelixPricingWidget,
  /** @deprecated Use `hxRoutesFrom` of `@gravionlabs/helix-app/web`. */
  hxRoutesFrom as helixRoutesFrom,
  /** @deprecated Use `HxSearchAction` of `@gravionlabs/helix-app/web`. */
  HxSearchAction as HelixSearchAction,
  /** @deprecated Use `HxTopbar` of `@gravionlabs/helix-app/web`. */
  HxTopbar as HelixTopbar,
  /** @deprecated Use `HxTopbarWidget` of `@gravionlabs/helix-app/web`. */
  HxTopbarWidget as HelixTopbarWidget,
} from '@gravionlabs/helix-app/web';
/** @deprecated Use `HxAlertItem` of `@gravionlabs/helix-app/web`. */
export type AlertItem = web.HxAlertItem;
/** @deprecated Use `HxBreadcrumb` of `@gravionlabs/helix-app/web`. */
export type HelixBreadcrumb = web.HxBreadcrumb;
/** @deprecated Use `HxFeature` of `@gravionlabs/helix-app/web`. */
export type HelixFeature = web.HxFeature;
/** @deprecated Use `HxFooterColumn` of `@gravionlabs/helix-app/web`. */
export type HelixFooterColumn = web.HxFooterColumn;
/** @deprecated Use `HxFooterLink` of `@gravionlabs/helix-app/web`. */
export type HelixFooterLink = web.HxFooterLink;
/** @deprecated Use `HxHighlight` of `@gravionlabs/helix-app/web`. */
export type HelixHighlight = web.HxHighlight;
/** @deprecated Use `HxLoginCredentials` of `@gravionlabs/helix-app/web`. */
export type HelixLoginCredentials = web.HxLoginCredentials;
/** @deprecated Use `HxNavGroup` of `@gravionlabs/helix-app/web`. */
export type HelixNavGroup = web.HxNavGroup;
/** @deprecated Use `HxNavLink` of `@gravionlabs/helix-app/web`. */
export type HelixNavLink = web.HxNavLink;
/** @deprecated Use `HxNavStyle` of `@gravionlabs/helix-app/web`. */
export type HelixNavStyle = web.HxNavStyle;
/** @deprecated Use `HxNotfoundSuggestion` of `@gravionlabs/helix-app/web`. */
export type HelixNotfoundSuggestion = web.HxNotfoundSuggestion;
/** @deprecated Use `HxPricingPlan` of `@gravionlabs/helix-app/web`. */
export type HelixPricingPlan = web.HxPricingPlan;
/** @deprecated Use `HxRouteMenuItem` of `@gravionlabs/helix-app/web`. */
export type HelixRouteMenuItem = web.HxRouteMenuItem;
/** @deprecated Use `HxTestimonial` of `@gravionlabs/helix-app/web`. */
export type HelixTestimonial = web.HxTestimonial;
/** @deprecated Use `HxTopbarActionConfig` of `@gravionlabs/helix-app/web`. */
export type HelixTopbarActionConfig = web.HxTopbarActionConfig;
/** @deprecated Use `HxTopbarActionPosition` of `@gravionlabs/helix-app/web`. */
export type HelixTopbarActionPosition = web.HxTopbarActionPosition;
/** @deprecated Use `HxTopbarBuiltInAction` of `@gravionlabs/helix-app/web`. */
export type HelixTopbarBuiltInAction = web.HxTopbarBuiltInAction;
/** @deprecated Use `HxTopbarCustomAction` of `@gravionlabs/helix-app/web`. */
export type HelixTopbarCustomAction = web.HxTopbarCustomAction;

// Page header, stat card, empty state and environment badge
export {
  /** @deprecated Use `HxEmptyState` of `@gravionlabs/helix-ui`. */
  HxEmptyState as HelixEmptyState,
  /** @deprecated Use `HxEnvironmentBadge` of `@gravionlabs/helix-ui`. */
  HxEnvironmentBadge as HelixEnvironmentBadge,
  /** @deprecated Use `HxPageHeader` of `@gravionlabs/helix-ui`. */
  HxPageHeader as HelixPageHeader,
  /** @deprecated Use `HxStatCard` of `@gravionlabs/helix-ui`. */
  HxStatCard as HelixStatCard,
} from '@gravionlabs/helix-ui';
/** @deprecated Use `HxCustomEnvironment` of `@gravionlabs/helix-ui`. */
export type CustomEnvironment = ui.HxCustomEnvironment;
/** @deprecated Use `HxEnvironment` of `@gravionlabs/helix-ui`. */
export type Environment = ui.HxEnvironment;
/** @deprecated Use `HxEnvironmentValue` of `@gravionlabs/helix-ui`. */
export type EnvironmentValue = ui.HxEnvironmentValue;
/** @deprecated Use `HxEmptyStateSize` of `@gravionlabs/helix-ui`. */
export type HelixEmptyStateSize = ui.HxEmptyStateSize;
/** @deprecated Use `HxStatSeverity` of `@gravionlabs/helix-ui`. */
export type HelixStatSeverity = ui.HxStatSeverity;
