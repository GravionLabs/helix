# Migrating from helix-shell

`@gravionlabs/helix-shell` is obsolete ([ADR 0041](adr/0041-helix-app-takes-over-helix-shell.md)). Since v23.17.0 it only
forwards to `@gravionlabs/helix-app/web` and `@gravionlabs/helix-ui`, and keeps the old version of the parts that were
merged. An app compiles without a change. The package goes after release v23.22.0, five minor or major releases later;
patch releases do not count. After that an app keeps the last `helix-shell` it installed.

## Names

Selectors follow the names: `helix-topbar` is `hx-topbar`, `[helix-nav-rail-item]` is `[hx-nav-rail-item]`, and so on.
`helix-app-layout` is `hx-web-layout`, and `helixPageActions` is `hxPageActions`. The successors of the aliases answer to
the old selectors as long as `helix-shell` exists. The CSS variables `--helix-*` stay.

| helix-shell                    | New                                                                                        | From                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `AlertItem`                    | `HxAlertItem`                                                                              | `helix-app/web`                          |
| `authRoutes`                   | `hxAuthRoutes`                                                                             | `helix-app/web`                          |
| `CustomEnvironment`            | `HxCustomEnvironment`                                                                      | `helix-ui`                               |
| `defineTopbarActions`          | `defineTopbarActions`                                                                      | `helix-app/web`                          |
| `Environment`                  | `HxEnvironment`                                                                            | `helix-ui`                               |
| `EnvironmentValue`             | `HxEnvironmentValue`                                                                       | `helix-ui`                               |
| `HELIX_BREADCRUMB`             | `HX_BREADCRUMB`                                                                            | `helix-app/web`                          |
| `HELIX_DEFAULT_TOPBAR_ACTIONS` | `HX_DEFAULT_TOPBAR_ACTIONS`                                                                | `helix-app/web`                          |
| `HelixAccess`                  | `HxAccess`                                                                                 | `helix-app/web`                          |
| `HelixAlertAction`             | `HxAlertAction`                                                                            | `helix-app/web`                          |
| `HelixAppLayout`               | `HxWebLayout`                                                                              | `helix-app/web`                          |
| `HelixBreadcrumb`              | `HxBreadcrumb`                                                                             | `helix-app/web`                          |
| `helixBreadcrumbsFromRoutes`   | `hxBreadcrumbsFromRoutes`                                                                  | `helix-app/web`                          |
| `HelixConfigurator`            | `HxConfigurator`                                                                           | `helix-app/web`                          |
| `HelixConfiguratorAction`      | `HxConfiguratorAction`                                                                     | `helix-app/web`                          |
| `HelixDarkModeAction`          | `HxDarkModeAction`                                                                         | `helix-app/web`                          |
| `HelixEmpty`                   | `HxEmpty`                                                                                  | `helix-app/web`                          |
| `HelixEmptyState`              | `HxEmptyState`                                                                             | `helix-ui`                               |
| `HelixEmptyStateSize`          | `HxEmptyStateSize`                                                                         | `helix-ui`                               |
| `HelixEnvironmentBadge`        | `HxEnvironmentBadge`                                                                       | `helix-ui`                               |
| `HelixError`                   | `HxError`                                                                                  | `helix-app/web`                          |
| `HelixFeature`                 | `HxFeature`                                                                                | `helix-app/web`                          |
| `HelixFeaturesWidget`          | `HxFeaturesWidget`                                                                         | `helix-app/web`                          |
| `HelixFloatingConfigurator`    | `HxFloatingConfigurator`                                                                   | `helix-app/web`                          |
| `HelixFooter`                  | `HxFooter`                                                                                 | `helix-app/web`                          |
| `HelixFooterColumn`            | `HxFooterColumn`                                                                           | `helix-app/web`                          |
| `HelixFooterLink`              | `HxFooterLink`                                                                             | `helix-app/web`                          |
| `HelixFooterWidget`            | `HxFooterWidget`                                                                           | `helix-app/web`                          |
| `HelixHeroWidget`              | `HxHeroWidget`                                                                             | `helix-app/web`                          |
| `HelixHighlight`               | `HxHighlight`                                                                              | `helix-app/web`                          |
| `HelixHighlightsWidget`        | `HxHighlightsWidget`                                                                       | `helix-app/web`                          |
| `HelixLanding`                 | `HxLanding`                                                                                | `helix-app/web`                          |
| `HelixLogin`                   | `HxLogin`                                                                                  | `helix-app/web`                          |
| `HelixLoginCredentials`        | `HxLoginCredentials`                                                                       | `helix-app/web`                          |
| `helixMenuLinksFrom`           | `hxMenuLinksFrom`                                                                          | `helix-app/web`                          |
| `HelixMobileMenuAction`        | `HxMobileMenuAction`                                                                       | `helix-app/web`                          |
| `HelixNavGroup`                | `HxNavGroup`                                                                               | `helix-app/web`                          |
| `helixNavGroupsFromMenu`       | `hxNavGroupsFromMenu`                                                                      | `helix-app/web`                          |
| `HelixNavLink`                 | `HxNavLink`                                                                                | `helix-app/web`                          |
| `HelixNavRail`                 | `HxNavRail`                                                                                | `helix-app/web`                          |
| `HelixNavRailItem`             | `HxNavRailItem`                                                                            | `helix-app/web`                          |
| `HelixNavStyle`                | `HxNavStyle`                                                                               | `helix-app/web`                          |
| `HelixNotfound`                | `HxNotfound`                                                                               | `helix-app/web`                          |
| `HelixNotfoundSuggestion`      | `HxNotfoundSuggestion`                                                                     | `helix-app/web`                          |
| `HelixPageHeader`              | `HxPageHeader`                                                                             | `helix-ui`                               |
| `HelixPricingPlan`             | `HxPricingPlan`                                                                            | `helix-app/web`                          |
| `HelixPricingWidget`           | `HxPricingWidget`                                                                          | `helix-app/web`                          |
| `HelixRouteMenuItem`           | `HxRouteMenuItem`                                                                          | `helix-app/web`                          |
| `helixRoutesFrom`              | `hxRoutesFrom`                                                                             | `helix-app/web`                          |
| `HelixSearchAction`            | `HxSearchAction`                                                                           | `helix-app/web`                          |
| `HelixStatCard`                | `HxStatCard`                                                                               | `helix-ui`                               |
| `HelixStatSeverity`            | `HxStatSeverity`                                                                           | `helix-ui`                               |
| `HelixTestimonial`             | `HxTestimonial`                                                                            | `helix-app/web`                          |
| `HelixTopbar`                  | `HxTopbar`                                                                                 | `helix-app/web`                          |
| `HelixTopbarActionConfig`      | `HxTopbarActionConfig`                                                                     | `helix-app/web`                          |
| `HelixTopbarActionPosition`    | `HxTopbarActionPosition`                                                                   | `helix-app/web`                          |
| `HelixTopbarBuiltInAction`     | `HxTopbarBuiltInAction`                                                                    | `helix-app/web`                          |
| `HelixTopbarCustomAction`      | `HxTopbarCustomAction`                                                                     | `helix-app/web`                          |
| `HelixTopbarWidget`            | `HxTopbarWidget`                                                                           | `helix-app/web`                          |
| `HelixStatusBar`               | `HxStatusBar` with items, see [the status bar](#the-status-bar-as-items)                   | `helix-app`                              |
| `HelixStatusBarTone`           | `HxStatusBarTone`                                                                          | `helix-app`                              |
| `HelixStatusBarVersion`        | an `hx-status-version` item; in the layout `HxStatusBarVersion`                            | `helix-app`, `helix-app/web`             |
| `HelixFormField`               | `HxField`                                                                                  | `helix-ui`                               |
| `HelixSelect`                  | `HxSelect`                                                                                 | `helix-ui`                               |
| `HelixBadge`                   | `HxTag`                                                                                    | `helix-ui`                               |
| `BadgeSeverity`                | `HxTagSeverity`; `error` is `danger`                                                       | `helix-ui`                               |
| `LayoutStore`                  | `HxNavigationState`, `HxLayoutState`, `HxTheme`, see [the layout state](#the-layout-state) | `helix-app/web`, `helix-app`, `helix-ui` |
| `MenuMode`, `LayoutConfig`     | `HxMenuMode`, `HxNavigationState.setMenuMode`                                              | `helix-app/web`                          |
| `LayoutState`                  | `HxNavigationState` and `HxLayoutState`                                                    | `helix-app/web`, `helix-app`             |

The merged parts (`HelixStatusBar`, `HelixFormField`, `HelixSelect`, `HelixBadge`) have other inputs than their
successors, so their templates change with the name. A validator message that is a string shows in `hx-field` as it did
in `helix-form-field`.

## Stylesheets

| helix-shell               | helix-app                                                                  |
| ------------------------- | -------------------------------------------------------------------------- |
| `helix-shell/styles.css`  | `helix-app/styles.css` (status bar) and `helix-app/web.css`, in this order |
| `helix-shell/globals.css` | `helix-app/web-globals.css`                                                |

```json
"styles": [
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/styles.css",
  "node_modules/@gravionlabs/helix-app/styles.css",
  "node_modules/@gravionlabs/helix-app/web.css",
  "node_modules/@gravionlabs/helix-app/web-globals.css"
]
```

## Peers an app can drop

| Peer                       | When                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `@gravionlabs/helix-shell` | once nothing imports it or loads its stylesheets                                                                 |
| `@ngrx/signals`            | with this release: `helix-shell` no longer needs it. Keep it if the app has stores of its own                    |
| `primeicons`               | when the app passes no `pi pi-*` class as an icon and uses no `helix-select`: the icons of `/web` are inline SVG |

Install `@gravionlabs/helix-app` next to `@gravionlabs/helix-ui`.

## The status bar as items

`hx-web-layout` keeps the `statusBar*` inputs, so an app that uses the layout changes nothing here. An app that places
`helix-status-bar` itself puts one item per part into `hx-status-bar` of `@gravionlabs/helix-app`.

Before:

```ts
import { HelixStatusBar } from '@gravionlabs/helix-shell';
```

```html
<helix-status-bar
  brand="Trader"
  environment="staging"
  note="Read only"
  tone="staging"
  [versions]="[{ label: 'API', value: '3.0.1' }]"
>
  <button hxStatusBarEnd type="button">Reload</button>
</helix-status-bar>
```

After:

```ts
import { HxStatusBar, HxStatusItem, HxStatusVersion } from '@gravionlabs/helix-app';
import { HxEnvironmentBadge } from '@gravionlabs/helix-ui';
```

```html
<hx-status-bar tone="staging">
  <hx-status-item slot="start"><strong>Trader</strong></hx-status-item>
  <hx-environment-badge slot="start" environment="staging" />
  <hx-status-item slot="start">Read only</hx-status-item>
  <hx-status-version slot="end" label="API" version="3.0.1" />
  <button slot="end" type="button">Reload</button>
</hx-status-bar>
```

## The layout state

| `LayoutStore`                                                                                      | Now                                                                |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `menuMode`, `setMenuMode`, `isStatic`                                                              | `HxNavigationState`                                                |
| `updateConfig({ menuMode })`                                                                       | `HxNavigationState.setMenuMode(menuMode)`                          |
| `isOverlay`                                                                                        | `HxNavigationState`: `menuMode() === 'overlay'`                    |
| `overlayMenuActive`, `mobileMenuActive`, `onMenuToggle`, `closeMobileMenu`                         | `HxNavigationState`                                                |
| `isSidebarActive`                                                                                  | `HxNavigationState`: `overlayMenuActive() \|\| mobileMenuActive()` |
| `activePath`, `setActivePath`, `expandedKeys`, `setExpanded`, `desktop`, `setDesktop`, `isDesktop` | `HxNavigationState`                                                |
| `sidebarCollapsed`                                                                                 | `HxLayoutState.collapsed`                                          |
| `isCollapsed`, `toggleSidebar`                                                                     | `HxNavigationState`                                                |
| `darkTheme`, `isDarkTheme`, `toggleDarkMode`                                                       | `HxTheme`: `dark()`, `toggleDark()`                                |
| `primary`, `surface`, `density`, `preset`, their setters                                           | `HxTheme`                                                          |
| `configSidebarVisible`, `menuHoverActive`, `staticMenuDesktopInactive`, `reset`                    | no successor                                                       |

While the app uses both, they agree: `LayoutStore` holds no state that the new parts hold. The collapsed rail is now
remembered by `HxLayoutState` in `HX_STORAGE_BACKEND`; the value of `helix.nav-rail.collapsed` is taken over once. Add
`provideHxLayoutState()` to have it from the first render.
