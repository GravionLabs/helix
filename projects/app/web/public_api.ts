/*
 * Public API Surface of @gravionlabs/helix-app/web
 *
 * The layout of a web app (ADR 0041): navigation by routes, top bar and footer, with the route menu and the
 * breadcrumb helpers, the login, access, error, not-found and empty pages, the landing page and the configurator. This entry imports the main entry `@gravionlabs/helix-app` by its package name, and
 * nothing of `/workbench`. Its rules are in the stylesheet `web.css`.
 */

export * from './breadcrumb';
export * from './configurator/configurator';
export * from './configurator/floating-configurator';
export { hxBreadcrumbsFromRoutes } from './breadcrumb-utils';
export * from './footer/footer';
export * from './footer/footer-model';
export * from './nav-rail/nav-rail';
export * from './nav-rail/nav-rail-item';
export * from './nav-rail/nav-rail-model';
export * from './navigation-state';
export * from './pages/auth/access/access';
export * from './pages/auth/auth-routes';
export * from './pages/auth/error/error';
export * from './pages/auth/login/login';
export * from './pages/empty/empty';
export * from './pages/landing/components/features-widget/features-widget';
export { HxFooterWidget } from './pages/landing/components/footer-widget/footer-widget';
export * from './pages/landing/components/hero-widget/hero-widget';
export * from './pages/landing/components/highlights-widget/highlights-widget';
export * from './pages/landing/components/pricing-widget/pricing-widget';
export * from './pages/landing/components/topbar-widget/topbar-widget';
export * from './pages/landing/landing';
export type * from './pages/landing/landing-model';
export * from './pages/notfound/notfound';
export * from './route-menu';
export { type HxAlertItem, HxAlertAction } from './topbar/alert-action';
export * from './topbar/configurator-action';
export * from './topbar/dark-mode-action';
export * from './topbar/mobile-menu-action';
export * from './topbar/search-action';
export { HxTopbar } from './topbar/topbar';
export { defineTopbarActions, HX_DEFAULT_TOPBAR_ACTIONS } from './topbar/topbar-model';
export type {
  HxTopbarActionConfig,
  HxTopbarActionPosition,
  HxTopbarBuiltInAction,
  HxTopbarCustomAction,
} from './topbar/topbar-model';
export * from './web-layout/web-layout';
