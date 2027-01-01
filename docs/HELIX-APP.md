# Helix App

`@gravionlabs/helix-app` is what an app has exactly once: the view contract, the platform switch, the settings view, the update service, the release notes, the app info and the status bar; in the `/workbench` entry, the desktop frame (an activity bar with views, a sidebar or tab area and a status bar) and, in the `/web` entry, the layout of a web app (see [Web apps](#web-apps)). The decision is [ADR 0036](https://github.com/GravionLabs/helix/blob/main/docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md). The package was named differently before; see the [migration note](MIGRATION-helix-app.md).

The package builds, is tested and is published with the other packages. Components in `/workbench`: `HxAppShell`, `HxAppToolbar`, `HxActivityBar`, `HxMobileShell`, `HxBottomBar`. Components in the main entry: `HxStatusBar` with the status items `HxStatusItem`, `HxStatusVersion`, `HxStatusAppVersion`, `HxStatusUpdate` and `HxStatusZoom`, `HxViewOutlet`, `HxCommandPalette`, `HxPaletteButton`, `HxEditorArea` and `HxSettingsView` (with the settings model and `HxSettingsRegistry`). The Tauri bindings are in [`@gravionlabs/helix-tauri`](HELIX-TAURI.md).

## Entry points

| Entry                              | Exported symbols                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@gravionlabs/helix-app`           | `HelixView`, `HelixViewPlacement`, `HelixViewPosition`; `getHxPlatform`, `setHxPlatform`, `getHxPlatformKind`, `HxPlatform`, `HxOs`; `HX_WINDOW_MIN_WIDTH`, `HX_WINDOW_MIN_HEIGHT`; the update service (`HxUpdateService`, `HxUpdateBackend`, `HX_UPDATE_AUTO_CHECK`, `HX_UPDATE_BACKEND`, `HX_UPDATE_BEFORE_INSTALL`, `noopUpdateBackend`) and the app info (`provideHxAppInfo`, `HX_APP_INFO`); the [release notes](#release-notes) (`HxReleaseNotesService`, `provideHxReleaseNotes`, `HxReleaseNotesBackend`, `HX_RELEASE_NOTES_BACKEND`, `HX_RELEASE_NOTES_LINK_OPENER`, `noopReleaseNotesBackend`); the settings: `provideHxSettings`, `HxSettingsRegistry`, `HxSettingsView`, `hxFilterSettings`, `HX_SETTINGS_GROUP_*`, `HX_SETTINGS_PAGE_APPEARANCE`, `provideHxUpdateSettings`, `HX_SETTINGS_PAGE_UPDATES` and the settings model types; `HxStatusBar`, `HxStatusItem`, `HxStatusPopover`, `HxStatusVersion`, `HxStatusZoom`, `HxStatusUpdate`, `HxStatusAppVersion`, `HxStatusBarTone`, `HxStatusTone` |
| `@gravionlabs/helix-app/workbench` | `HxAppShell`, `HxAppToolbar`, `HxActivityBar`, `HxMobileShell`, `HxBottomBar` and their types and constants; the status bar of the main entry as well                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

- `@gravionlabs/helix-app/web` exports the layout of a web app; see [Web apps](#web-apps).
- The main entry imports nothing from `@tauri-apps/*` and nothing of the frame components, so an app that uses only the view contract, the platform switch and the settings does not load the frames.
- `/workbench` imports the main entry by its package name.
- The Tauri bindings (`providePlatform()`, the updater backend, the app version) are not in this package: see [Helix Tauri](HELIX-TAURI.md). Outside Tauri the update backend is `noopUpdateBackend`.

## Peer dependencies

`@angular/core`, `@angular/common`, `@angular/cdk` and `@gravionlabs/helix-ui`; for `/web` also `@angular/forms`, `@angular/router`, `@angular/platform-browser` and `rxjs`, which an Angular app has.

## Styles

The package has these stylesheets besides those of [web apps](#web-apps). `styles.css` is the one of the main entry; `workbench.css` holds the CSS of the frame and goes with the `/workbench` entry. The `/workbench` entry and its stylesheet had another name before: see [the new names](MIGRATION-helix-app.md#the-workbench-names).

```css
@import "@gravionlabs/helix-ui/tokens.css";
@import "@gravionlabs/helix-app/styles.css";
@import "@gravionlabs/helix-app/workbench.css";
```

- `styles.css`: the UI font chosen in the settings (`--hx-font-family`), the status bar and the other rules the main entry needs. It has no CSS of the frame, so a web app that loads only this file gets none.
- `workbench.css`: the shell, activity bar and mobile shell, the touch-target and scrollbar rules of the frame. An app that imports from `/workbench` loads it next to `styles.css`.

The shell's resizers are `hx-splitter` of helix-ui, styled by the helix-ui component CSS. Load `@gravionlabs/helix-ui/core.css` (or `styles.css`) as well, or the resizers collapse and cannot be dragged.

Only `--h-*` tokens are read, so light and dark follow `HxTheme`.

## Web apps

`@gravionlabs/helix-app/web` is the layout of a web app: navigation by routes, a top bar, a status bar and a footer, with the route menu and the breadcrumb helpers ([ADR 0041](https://github.com/GravionLabs/helix/blob/main/docs/adr/0041-helix-app-takes-over-helix-shell.md)). It replaces the obsolete [`helix-shell`](HELIX-SHELL.md) ([migration](MIGRATION-helix-shell.md)) with the [layout and routes](#layout-and-routes) and the [pages and the configurator](#pages-and-configurator). An app takes `/web` or `/workbench`, not both: the two never import each other.

```ts
// app.config.ts
providers: [
  provideRouter(routes),
  provideHxTheme(),
  provideHxLayoutState(), // reads the collapsed rail before the first render
];
// app.routes.ts
export const routes: Routes = [{ path: "", component: HxWebLayout, data: { menu }, children: hxRoutesFrom(menu) }];
```

Load the stylesheets; `web-globals.css` (14px base size and the look of the page) is opt-in:

```css
@import "@gravionlabs/helix-ui/tokens.css";
@import "@gravionlabs/helix-ui/styles.css";
@import "@gravionlabs/helix-app/styles.css"; /* the status bar */
@import "@gravionlabs/helix-app/web.css";
@import "@gravionlabs/helix-app/web-globals.css";
```

The icons of `/web` are inline SVG, so no icon font is needed. An icon an app passes in (a menu item, a custom topbar action, a suggestion, a feature or a highlight) stays a CSS class: with [PrimeIcons](https://www.npmjs.com/package/primeicons) classes (`pi pi-home`) the app loads `primeicons/primeicons.css` itself.

### Layout and routes

#### Inset layout (frame and panels)

The layout is as a **frame** with **inset panels**. There is exactly one layout; there is no option to switch it.

- **Frame.** One ground (`--helix-surface-chrome`) sits behind everything. The status bar lies flat on it, without background or hairline, and the frame itself never scrolls.
- **Inset panels.** The nav rail and the content panel (`.layout-panel`) are panels with a 1px `--h-content-border-color` border, a `--helix-panel-radius` radius and `--helix-panel-gap` of space to each other and to the window edge.
- **Page header.** The page header ([`HxTopbar`](#hxtopbar): breadcrumb trail or page title, plus the configurable [topbar actions](#topbar-actions)) is the head of the content panel, separated from the content by one divider. `.layout-main` below it scrolls inside the panel. The gap from the page header down to the content equals the gap from the nav rail across to the content: `--helix-panel-gap` + the 1px panel border + `--helix-layout-gap` (26px comfortable), so both scale together in compact density.
- **Global actions** (search, dark mode, configurator, alerts, custom actions) live in the page header, configured by `topbarActions` (see [topbar actions](#topbar-actions)). The footer of the nav rail holds only the **collapse toggle**.
- **Below 992px** the content panel goes edge to edge (no gap, radius or border) and the nav rail is an overlay drawer opened by the menu toggle in the page header.

![The demo shell in the light theme: frame ground, inset nav rail and content panel with the page header, flat status bar](/screenshots/inset-shell-light.png)

![The demo shell in the dark theme](/screenshots/inset-shell-dark.png)

Moving an existing app from an older layout of `helix-shell`: see the [inset shell migration notes](MIGRATION-inset-shell.md).

##### Layout tokens

Declared on `:root` in `projects/app/styles/web.css`; override them in the app stylesheet.

| Token                       | Default                      | Used for                                                                   |
| --------------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| `--helix-panel-radius`      | `6px`                        | Corner radius of the nav rail and the content panel                        |
| `--helix-panel-gap`         | `4px`                        | Gap between the panels and between the panels and the window edge          |
| `--helix-topbar-height`     | `3rem` (48px)                | Page header, the head of the content panel                                 |
| `--helix-status-bar-height` | `28px`                       | Status bar; the rail and the container end above it                        |
| `--helix-control-height`    | `32px`                       | Chrome controls: icon buttons (squares) and the rail search / header field |
| `--helix-surface-chrome`    | theme-aware (light and dark) | Frame ground behind the panels and the status bar                          |
| `--helix-nav-width`         | `17rem`                      | Nav rail width; `--helix-nav-width-collapsed` (`4.75rem`) when collapsed   |

`--helix-control-height` is also exposed as the `control-height` spacing token of the design system.

#### HxWebLayout

**Selector:** `<hx-web-layout>`  
Top-level component that composes the nav rail, the content panel (page header plus router outlet) and the status bar into a full application layout. Forwards `appTitle` to `HxTopbar` and `HxNavRail`. See the [inset layout](#inset-layout-frame-and-panels) for the frame/panel model.

##### Inputs

| Name                | Type                     | Default         | Description                                                                                                                                                                                      |
| ------------------- | ------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `appTitle`          | `string`                 | `'Helix'`       | Application title forwarded to `HxTopbar`                                                                                                                                                        |
| `menu`              | `HxRouteMenuItem[]`      | `[]`            | Navigation menu model. Overrides route data when provided                                                                                                                                        |
| `pageTitle`         | `string`                 | route title     | Title of the page header where there is no breadcrumb trail. Defaults to the title of the deepest route that has a title (`title` or `data['title']`), then the last breadcrumb, then `appTitle` |
| `topbarActions`     | `HxTopbarActionConfig[]` | default toolbar | Actions of the page header with their zone. Without input the [default toolbar](#topbar-actions) renders; `[]` renders no actions                                                                |
| `alerts`            | `HxAlertItem[]`          | `[]`            | Items of the `alerts` action; the default toolbar shows alerts when there are any                                                                                                                |
| `searchPlaceholder` | `string`                 | `'Search'`      | Placeholder of the `search` action                                                                                                                                                               |
| `brandIcon`         | `string`                 | —               | Nav-rail brand icon: inline SVG (`<svg>…</svg>`) or URL to an SVG file. Falls back to the Helix mark                                                                                             |
| `navStyle`          | `'sections' \| 'tree'`   | `'sections'`    | How `menu` maps onto the rail: top-level items with children as always-open section headings (`'sections'`), or as expandable folders (`'tree'`). See [`hxNavGroupsFromMenu`](#hxnavgroup)       |
| `navGroups`         | `HxNavGroup[]`           | —               | Explicit nav groups; win over the mapped `menu`                                                                                                                                                  |

##### Outputs

| Name     | Type     | Description                                 |
| -------- | -------- | ------------------------------------------- |
| `search` | `string` | Text of the `search` action, on every input |

##### Content slots

| Selector           | Description                                                                  |
| ------------------ | ---------------------------------------------------------------------------- |
| `[hxStatusBarEnd]` | Projected at the right end of the status bar. See [status bar](#hxstatusbar) |

##### Example

```html
<hx-web-layout
  appTitle="Gravion Portal"
  [menu]="myMenu"
  [topbarActions]="myActions"
  brandIcon="/assets/logo.svg"
>
  <button hxStatusBarEnd type="button">Reload</button>
</hx-web-layout>
```

#### HxTopbar

**Selector:** `<hx-topbar>`  
Page header: the head of the content panel (`.layout-panel` of `HxWebLayout`), 48px (`--helix-topbar-height`) with one divider below it. It is not a bar across the window. A three-column grid: `start` holds the menu toggle and the breadcrumb trail (or the page title where there is no trail), `center` and `end` hold the [topbar actions](#topbar-actions).

##### Inputs

| Name                | Type                     | Default                 | Description                                                                                                                                           |
| ------------------- | ------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `appTitle`          | `string`                 | `'Helix'`               | Last-resort title, so the start of the header is never empty                                                                                          |
| `breadcrumbs`       | `HxMenuItem[]`           | Derived from route data | Breadcrumb trail. Falls back to route `data['breadcrumb']` resolution. A trail of two or more items replaces the page title                           |
| `pageTitle`         | `string`                 | route title             | Page title shown without a trail. Default: `title` / `data['title']` of the deepest route that has a title, else the last breadcrumb, else `appTitle` |
| `actions`           | `HxTopbarActionConfig[]` | default toolbar         | Action list, see [topbar actions](#topbar-actions)                                                                                                    |
| `alerts`            | `HxAlertItem[]`          | `[]`                    | Items of the `alerts` action                                                                                                                          |
| `searchPlaceholder` | `string`                 | `'Search'`              | Placeholder of the `search` action                                                                                                                    |

Output `search` emits the text of the `search` action.

##### Topbar actions

One list configures all global actions. Each entry is a `HxTopbarActionConfig`:

- `action`: `'search'`, `'darkMode'`, `'configurator'`, `'alerts'`, or a custom action `{ id: string; template: TemplateRef }` rendered from a template.
- `position`: `'start'`, `'center'` or `'end'` (default `'end'`). `start` follows the toggle and the breadcrumb or title.
- `order`: sort key within a position (default `0`); equal values keep list order.
- `hidden`: skips the entry.

**Defaults.** Without input the header shows `HX_DEFAULT_TOPBAR_ACTIONS`: `search` in `center`, `darkMode` and `configurator` in `end`, and `alerts` in `end` only when `alerts` has items. `[]` renders no actions (and no center or end zone). An explicit list is used as given; an explicit `alerts` entry always renders.

**Changing single entries.** `defineTopbarActions(defaults, overrides)` returns a copy of `defaults` where each override replaces the fields it sets on the entry with the same action id (built-in id or custom `id`); an override without a match is appended.

```ts
protected actions = defineTopbarActions(HX_DEFAULT_TOPBAR_ACTIONS, [
  { action: 'configurator', hidden: true },
  { action: { id: 'help', template: this.helpTpl() }, position: 'end', order: 5 },
]);
```

```html
<ng-template #help><button type="button" aria-label="Help">?</button></ng-template>
<hx-web-layout [topbarActions]="actions" />
```

The menu toggle (mobile) and the breadcrumb trail or page title are fixed in `start`; they are not configurable actions.

**Narrow screens.** Up to 991px the `center` zone is dropped and its actions render in the `end` zone, sorted together with the `end` actions by `order`. The header keeps its fixed height; zones never wrap.

##### Menu toggle

The toggle stays in the header start. In `static` menu mode it is mobile-only (hidden above 991px, where the rail has its own collapse toggle); below 992px, or in `overlay` mode, it opens the rail. The header is not part of the content that goes `inert` while the mobile menu is open.

##### Example

```html
<hx-topbar appTitle="My App" pageTitle="Reports" [actions]="actions" />
```

#### HxFooter

**Selector:** `<hx-footer>`  
Application footer with optional multi-column link layout and a branded copyright line.

##### Inputs

| Name        | Type               | Default                                  | Description                                                                                          |
| ----------- | ------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `brandName` | `string`           | `'SAKAI'`                                | Brand name shown in the copyright line                                                               |
| `brandUrl`  | `string`           | `'https://gravionlabs.github.io/helix/'` | URL the brand name links to                                                                          |
| `columns`   | `HxFooterColumn[]` | `[]`                                     | Optional link columns rendered side-by-side. Uses the same [`HxFooterColumn`](#hxfootercolumn) model |

##### Content Slots

| Slot  | Selector          | Description                                     |
| ----- | ----------------- | ----------------------------------------------- |
| Start | `[hxFooterStart]` | Custom content rendered before the link columns |

##### Example

```html
<hx-footer
  brandName="Gravion"
  brandUrl="https://gravion.io"
  [columns]="footerColumns">
  <span hxFooterStart>© 2024 Gravion GmbH</span>
</hx-footer>
```

```ts
footerColumns: HxFooterColumn[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', url: '/features' },
      { label: 'Pricing',  url: '/pricing' },
    ],
  },
];
```

#### HxNavRail

**Selector:** `<hx-nav-rail>`  
Branded side-navigation rail: gradient surface (theme-aware — "Harbor Tint" light
/ a neutral dark gradient that aliases the app's own dark-mode surface tokens
(`--surface-card`/`--surface-ground`), so the rail matches the panels and body
around it instead of an invented hue), a pill active state with a teal accent
bar, expandable submenus, and collapse-to-icons. Wired into `HxWebLayout` in
place of a
sidebar/menu pair. Items reuse `HxRouteMenuItem` (the same shape
consumed by `hxMenuLinksFrom`/`hxRoutesFrom`) — route-driven active state
and breadcrumbs keep working unchanged.

Expandable items (any item with children that is not lifted into a section — every top-level
folder in `navStyle="tree"`, deeper levels in `'sections'`) render as a clickable row with a
chevron (right when closed, down when open) and a subtle indent guide for the children.
Several items can be open at once (`HxNavigationState.expandedKeys()`); the group holding the
active route opens automatically on navigation and can still be collapsed by the user.

Keyboard: Tab reaches every link; `ArrowDown`/`ArrowUp` move between visible links;
`Enter`/`Space` toggle an expandable item (also `ArrowRight` to open, `ArrowLeft` to
close). Expandable items expose `aria-expanded`; the active link has `aria-current="page"`.

**Chrome controls.** Icon buttons (the topbar actions, the rail's collapse toggle) are squares of `--helix-control-height` (32px) with `border.radius.md`. The rail search uses the `hx-input` look (`--h-inputtext-*` tokens) at the same height. The `search` action uses the `hx-input` look at the same height.

**Collapsing.** On desktop (> 991px) the rail's own toggle (bottom of the rail) collapses it to
icons and back — it is the only collapse control; the topbar hamburger is hidden there in
`static` menu mode. At ≤ 991px the rail is a drawer: the hamburger opens it with a mask, and
a click outside or a navigation closes it (the drawer always shows labels).

The footer holds the collapse toggle. The collapsed
state is remembered in `localStorage` (reads/writes are guarded, so it works without storage).

**Collapsed rail.** Links show a tooltip with their label. A section that has an `icon`
(`hxNavGroupsFromMenu` copies it from the top-level item) becomes a single icon, and any
expandable item opens its children in a flyout on hover and on keyboard focus (also `Enter`,
`Space` or `ArrowRight`); `Escape`, leaving the item, or navigating closes it, and it is
kept inside the viewport. Sections without an icon list their items directly.

The rail's brand icon is customizable via the `brandIcon` input — pass an inline SVG
(`<svg>…</svg>`) or a URL to an SVG file. Falls back to the Helix mark when
not provided. The app title (`appTitle`) renders alongside regardless.

##### Inputs

| Name        | Type           | Default   | Description                                                                                                        |
| ----------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------------------ |
| `model`     | `HxNavGroup[]` | `[]`      | Grouped navigation model — each group has an optional uppercase `section` label and a `HxRouteMenuItem[]` of items |
| `appTitle`  | `string`       | `'Helix'` | Application title shown in the brand area. Hidden when nav is collapsed                                            |
| `brandIcon` | `string`       | —         | Brand icon: inline SVG (`<svg>…</svg>`) or URL to an SVG file. Falls back to the Helix mark                        |

##### `HxNavGroup`

```ts
interface HxNavGroup {
  section?: string;             // uppercase group label; omit for an unlabeled group
  items: HxRouteMenuItem[];
}
```

Use `hxNavGroupsFromMenu(items: HxRouteMenuItem[], style: 'sections' | 'tree' = 'sections'): HxNavGroup[]`
to adapt an existing flat `HxRouteMenuItem[]` tree (as used by `HxWebLayout`'s `menu`
input) into the shape `HxNavRail` expects:

- **`'sections'`** (default) — every top-level item with children becomes an uppercase
  section heading (its icon is not shown) with its children listed directly beneath it,
  always visible. Consecutive top-level items without children form one unlabeled group.
  Deeper levels (a child that itself has children) still expand inline.
- **`'tree'`** — the whole list is one unlabeled group, so each top-level item with
  children renders as an expandable folder.

> **Changed default:** menus with nested items used to render as collapsed folders. Pass
> `navStyle="tree"` to keep that look.

Construct `HxNavGroup[]` by hand (and pass it as `navGroups`) for full control.

##### Example

```ts
import { hxNavGroupsFromMenu, type HxRouteMenuItem } from '@gravionlabs/helix-app/web';

const menu: HxRouteMenuItem[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: 'pi pi-fw pi-home', routerLink: ['/'] },
      { label: 'Analytics', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/analytics'] },
    ],
  },
];

const navGroups = hxNavGroupsFromMenu(menu); // 'sections': OVERVIEW → Dashboard, Analytics
const treeGroups = hxNavGroupsFromMenu(menu, 'tree'); // Overview folder
```

```html
<hx-web-layout [menu]="menu" navStyle="sections" brandIcon="/assets/logo.svg" />
```

#### Internal Layout Components

The following components are exported for completeness but have **no public inputs**
beyond what's listed here. They are orchestrated internally by `HxWebLayout`.

| Component                | Selector                     | Purpose                                     |
| ------------------------ | ---------------------------- | ------------------------------------------- |
| `HxNavRailItem`          | `[hx-nav-rail-item]`         | Recursive item renderer used by `HxNavRail` |
| `HxConfigurator`         | `<hx-configurator>`          | Theme/layout configuration panel            |
| `HxFloatingConfigurator` | `<hx-floating-configurator>` | Floating toggle button for the configurator |

#### Topbar action components

The built-in [topbar actions](#topbar-actions) are standalone components. `HxTopbar` renders the first four
for the action ids `search`, `darkMode`, `configurator` and `alerts`; an app normally configures them through
`topbarActions` and does not place them itself. They are exported so that a custom page header, or a custom
template action, can reuse them.

| Component              | Selector                   | Action id      | Inputs                                              | Outputs          |
| ---------------------- | -------------------------- | -------------- | --------------------------------------------------- | ---------------- |
| `HxSearchAction`       | `<hx-search-action>`       | `search`       | `placeholder` (`'Search'`), `label` (`'Search'`)    | `search: string` |
| `HxDarkModeAction`     | `<hx-dark-mode-action>`    | `darkMode`     | —                                                   | —                |
| `HxConfiguratorAction` | `<hx-configurator-action>` | `configurator` | `label` (`'Configure theme'`)                       | —                |
| `HxAlertAction`        | `<hx-alert-action>`        | `alerts`       | `count: number` (required), `alerts: HxAlertItem[]` | —                |
| `HxMobileMenuAction`   | `<hx-mobile-menu-action>`  | —              | `label` (`'More actions'`)                          | —                |

- **`HxSearchAction`**: a `type="search"` field (`hx-input` of helix-ui) that fills the free width of its zone.
  `label` is its `aria-label`; `search` emits the typed text on every input.
- **`HxDarkModeAction`**: an icon button that calls `toggleDark()` of `HxTheme` and shows a sun in the
  light theme and a moon in the dark theme.
- **`HxConfiguratorAction`**: an icon button (a palette, `aria-label` from `label`) that opens and closes the
  `HxConfigurator` panel next to it; a click outside closes it, and so does Escape while the focus is on the
  button (not from inside the panel).
- **`HxAlertAction`**: a bell button with the `count` as a badge (hidden at `0`). A click opens a list of the
  `alerts`, each a link to its `route`, coloured by `severity` (`'warn'`, `'error'`, `'success'`); leaving the
  button closes it.
- **`HxMobileMenuAction`**: an ellipsis icon button (`aria-label` from `label`). `HxTopbar`
  does not render it; it draws the trigger only, has no panel of its own and no output, so a click opens nothing.
  An app that uses it listens to `(click)` on the element and opens its own menu.

`HxAlertItem`:

```ts
interface HxAlertItem {
  id: string;
  label: string;
  severity: string;
  route?: string;
}
```

##### Example

A custom page header that reuses all five actions. `HxMobileMenuAction` opens nothing by itself, so the
header toggles its own menu on `(click)`:

```ts
import { Component, signal } from '@angular/core';
import {
  type HxAlertItem,
  HxAlertAction,
  HxConfiguratorAction,
  HxDarkModeAction,
  HxMobileMenuAction,
  HxSearchAction,
} from '@gravionlabs/helix-app/web';

@Component({
  selector: 'app-header',
  imports: [
    HxSearchAction,
    HxDarkModeAction,
    HxConfiguratorAction,
    HxAlertAction,
    HxMobileMenuAction,
  ],
  template: `
    <header class="app-header">
      <hx-search-action placeholder="Search orders" (search)="query.set($event)" />
      <hx-dark-mode-action />
      <hx-configurator-action label="Theme settings" />
      <hx-alert-action [count]="alerts.length" [alerts]="alerts" />
      <hx-mobile-menu-action label="More" (click)="menuOpen.set(!menuOpen())" />
    </header>
    @if (menuOpen()) {
      <nav class="app-header-menu">…</nav>
    }
  `,
})
export class AppHeader {
  protected readonly query = signal('');
  protected readonly menuOpen = signal(false);
  protected readonly alerts: HxAlertItem[] = [
    { id: 'disk', label: 'Disk almost full', severity: 'warn', route: '/admin/storage' },
  ];
}
```

### Routing Utilities

Built-in helpers for deriving Angular routes, menu link models, and breadcrumbs from a single `HxRouteMenuItem[]` tree — keeping route configuration and navigation menus in sync.

#### hxRoutesFrom

Converts a `HxRouteMenuItem` tree into Angular `Routes` for use with the Router.

```ts
import { hxRoutesFrom, type HxRouteMenuItem } from '@gravionlabs/helix-app/web';

const menu: HxRouteMenuItem[] = [
  {
    label: 'Dashboard',
    icon: 'pi pi-home',
    path: 'dashboard',
    component: DashboardComponent,
  },
  {
    label: 'Settings',
    icon: 'pi pi-cog',
    path: 'settings',
    breadcrumb: 'Settings',
    component: SettingsComponent,
  },
];

export const appRoutes: Routes = hxRoutesFrom(menu);
```

Behaviour:

- Items with `path` + `component` or `loadChildren` generate a route entry.
- Items without `path` (visual-only section headers) are skipped, but their children are still recursed.
- The `breadcrumb` value is injected into `route.data['breadcrumb']`.
- Nested `items` under a routable item become child routes.
- Route guards (`canActivate`) and lazy loading (`loadChildren`) are carried through.

**Returns:** `Routes`

#### hxMenuLinksFrom

Recursively copies a `HxRouteMenuItem[]` tree and auto-populates `routerLink` from each item's `path`, relative to a `basePath`.

```ts
import { hxMenuLinksFrom, type HxRouteMenuItem } from '@gravionlabs/helix-app/web';

const menu: HxRouteMenuItem[] = [
  { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', path: 'formlayout' },
  { label: 'Input',       icon: 'pi pi-fw pi-check-square', path: 'input' },
];

const links = hxMenuLinksFrom(menu, '/uikit');
// → routerLink: ['/uikit/formlayout'], routerLink: ['/uikit/input']
```

**Parameters:**

| Param      | Type                | Description               |
| ---------- | ------------------- | ------------------------- |
| `items`    | `HxRouteMenuItem[]` | Source menu items         |
| `basePath` | `string`            | Absolute base path prefix |

**Returns:** `HxRouteMenuItem[]`

#### hxBreadcrumbsFromRoutes

Builds a breadcrumb trail from the current Angular `ActivatedRoute` tree. Reads the `breadcrumb` key from each route's `data` and accumulates URL segments.

```ts
import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { hxBreadcrumbsFromRoutes } from '@gravionlabs/helix-app/web';

const route = inject(ActivatedRoute);
const crumbs = hxBreadcrumbsFromRoutes(route);
```

Where `breadcrumb` can be a static string or a function:

```ts
{
  path: 'users/:id',
  data: { breadcrumb: (snapshot) => `User #${snapshot.params['id']}` },
}
```

**Returns:** `HxMenuItem[]`

#### HX_BREADCRUMB

An `InjectionToken<HxBreadcrumb[]>` for a static breadcrumb trail. Without a provider it resolves to `[]`.
The components of `/web` do not read it: `HxTopbar` takes its trail from the `breadcrumbs` input or the route
data (see [`hxBreadcrumbsFromRoutes`](#hxbreadcrumbsfromroutes)). An app provides the token and injects it
in its own components.

```ts
interface HxBreadcrumb {
  label: string;
  route?: string;
}
```

```ts
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HX_BREADCRUMB, type HxBreadcrumb } from '@gravionlabs/helix-app/web';

const ADMIN_TRAIL: HxBreadcrumb[] = [{ label: 'Admin', route: '/admin' }, { label: 'Users' }];

@Component({
  selector: 'app-users',
  imports: [RouterLink],
  providers: [{ provide: HX_BREADCRUMB, useValue: ADMIN_TRAIL }],
  template: `
    @for (crumb of trail; track crumb.label) {
      <a [routerLink]="crumb.route">{{ crumb.label }}</a>
    }
  `,
})
export class AppUsers {
  protected readonly trail = inject(HX_BREADCRUMB);
}
```

### Route and footer models

`HxRouteMenuItem` is the menu and route model of the layout's `menu`, of `HxNavRail`, `hxRoutesFrom` and
`hxMenuLinksFrom`. It extends `HxMenuItem` of helix-ui (`label`, `icon`, `routerLink`, `visible`, `disabled`, `badge`,
`target`, `command`, `url`, …) with `path`, `breadcrumb`, `component`, `loadChildren`, `canActivate`, `data` and typed
`items`.

#### HxFooterColumn

```ts
interface HxFooterColumn {
  title: string;
  links: HxFooterLink[]; // { label: string; url?: string; route?: string }
}
```

### Pages and configurator

| Component                   | What it is                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `HxLogin` (`hx-login`)      | Login card with `hx-field`s; `login` emits `HxLoginCredentials`, `forgotPassword` on the link  |
| `HxAccess`, `HxError`       | "Access denied" and error page with a button to `buttonRoute`                                  |
| `hxAuthRoutes`              | The routes `access`, `error` and `login` of these three                                        |
| `HxNotfound`                | 404 page with `suggestions` (`HxNotfoundSuggestion[]`)                                         |
| `HxEmpty`                   | A card with title and description to start a page from                                         |
| `HxLanding` and its widgets | Landing page: top bar, hero, features, highlights, pricing and footer widget, each with inputs |
| `HxConfigurator`            | Theme panel: preset, primary colour, density, surface and menu mode                            |
| `HxFloatingConfigurator`    | Dark mode button and the panel, fixed at the top right (`float`) or in place                   |
| `HxConfiguratorAction`      | The panel behind a topbar button; the built-in action `configurator` of `HxTopbar`             |

```ts
export const routes: Routes = [
  { path: "auth", children: hxAuthRoutes },
  { path: "landing", component: HxLanding },
  { path: "**", component: HxNotfound },
];
```

The pages need `web.css`; `HxLanding` and the default texts are samples to replace through the inputs.

### Coming from helix-shell

The table of old and new names, the stylesheets, the peers and the status bar as items are in the [migration guide](MIGRATION-helix-shell.md). The old selectors keep working.

### What is remembered

`HxNavigationState` (`toggleSidebar()`, `setCollapsed()`) keeps the collapsed rail in `HxLayoutState` and the closed sections under the key `nav-groups`, both on `HX_STORAGE_BACKEND` ([Storage backends](#storage-backends)). The values helix-shell wrote to `localStorage` (`helix.nav-rail.collapsed`, `helix.nav-rail.collapsed-groups`) are taken over once; each is removed as soon as a write of that state succeeds.

### Content security policy

The components of `/web` have no component styles and no `style` attribute in their templates, and the layout with its default topbar, the configurator included, writes none; the rules all come from `web.css`. The landing page sets the card gradient of a feature and the columns of the footer through the style object, which such a policy allows. What still needs a nonce under a `style-src` without `'unsafe-inline'` is what Angular adds as `<style>` elements for other components, of the app or of helix-ui: see [Content security policy of a web app](#content-security-policy-of-a-web-app). An inline SVG passed as `brandIcon` must not use `style` attributes or `<style>`.

## Tauri content security policy

A Tauri app on Helix needs this `app.security` block in `src-tauri/tauri.conf.json`; without `dangerousDisableAssetCspModification` the release build renders without its component and grid styles:

```json
"security": {
  "csp": {
    "default-src": "'self'",
    "script-src": "'self'",
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' data:",
    "font-src": "'self' data:",
    "connect-src": "ipc: http://ipc.localhost"
  },
  "devCsp": {
    "default-src": "'self'",
    "script-src": "'self'",
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' data:",
    "font-src": "'self' data:",
    "connect-src": "ipc: http://ipc.localhost ws://localhost:1420"
  },
  "dangerousDisableAssetCspModification": ["style-src"]
}
```

`helix-lint tauri` checks both policies and the `dangerousDisableAssetCspModification` setting; see [Tauri config](LINT.md#tauri-config).

**Why:** when Tauri serves the bundled assets it adds hashes and nonces to `script-src` and `style-src`, for example for the critical CSS Angular inlines into `index.html`. Once a directive carries a hash or a nonce, browsers ignore `'unsafe-inline'` in it. Every `<style>` element inserted at runtime is then blocked: the Angular component styles and the CSS that the AG Grid Theming API (`helixGridTheme` of `@gravionlabs/helix-ag-grid`) injects. Turning the rewriting off for `style-src` only keeps the automatic hashes of `script-src`, so inline scripts stay blocked. Tauri only rewrites `style-src` when `index.html` holds a `<style>` element, so an app that builds with `"inlineCritical": false` works without the setting by accident; set it anyway, the next inline style breaks the app.

**Symptoms:** the global styles still load (tokens, fonts, background), but the views lose their padding and gaps, and the grids show their column headers as stacked text without rows, so the lists look empty.

**Why it shows only in installers:** with `"devCsp": null`, `tauri dev` runs without any policy. Set `devCsp` to the same policy, plus what the dev server needs (for example `ws://localhost:<port>` in `connect-src` for live reload), so a CSP problem shows during development. Passing nonces through instead (Angular `CSP_NONCE`, AG Grid `styleNonce`) does not work, because Tauri does not hand its nonces to the app.

## Window size

`HX_WINDOW_MIN_WIDTH` (720) and `HX_WINDOW_MIN_HEIGHT` (480) are the smallest size of a desktop window in CSS px. From that size up `hx-app-shell`, with the sidebar at its default width, lays out without horizontal scroll: its main column shrinks, and only an inner scroll region (a table, a code view) scrolls sideways. A JSON file cannot import a constant, so a Tauri app writes the values into the main window of `src-tauri/tauri.conf.json`:

```json
"app": {
  "windows": [
    {
      "label": "main",
      "minWidth": 720,
      "minHeight": 480
    }
  ]
}
```

The rule for apps is in the [style guide](styleguide/platform.md#window-size). `helix-lint tauri` checks the values; see [Tauri config](LINT.md#tauri-config).

To restore the size and position the user left, see [Window size and position](HELIX-TAURI.md#window-size-and-position).

## HxActivityBar

The 48 px icon rail at the far left. It selects the sidebar view, opens tab views and holds actions.

```html
<hx-activity-bar [items]="items" [activeId]="activeId()" [expanded]="open()" (selected)="select($event)" />
```

- Inputs: `items` (`HxActivityBarItem[]`: `id`, `label`, `icon`, `position` `'top'` or `'bottom'`, optional `kind` `'view'` (default, `aria-pressed`) or `'action'` (plain button), optional `badge` as a count or `true` for a dot), `activeId`, `expanded`, `label`. Output: `selected` (the id).
- The active view is marked only while `expanded` is true.
- The rail is one tab stop; arrow keys, Home and End move the focus.
- `icon` is a `TemplateRef` (inline SVG) or an icon name used as a CSS class; both are drawn in a 20 px box. Each item has a tooltip (`title`) and an `aria-label`.

## HxStatusBar

The 22 px bottom bar with a start and an end group, for a desktop app and a web app. It is in the main entry `@gravionlabs/helix-app` and its rules are in `styles.css`; `/workbench` exports it as well. Items are projected, not configured by inputs.

```html
<hx-status-bar>
  <hx-status-item slot="start" [announce]="true">Synced</hx-status-item>
  <hx-status-item slot="end" kind="button" ariaLabel="Update details" [(popoverOpen)]="open">
    Update 1.5.0
    <div hxStatusPopover>Release notes</div>
  </hx-status-item>
  <hx-status-zoom slot="end" [(value)]="zoom" [min]="50" [max]="200" />
  <hx-status-version slot="end" version="1.4.0" channel="RC" />
</hx-status-bar>
```

- `HxStatusItem`: `kind` `'text'` (default) or `'button'`, `title`, `ariaLabel`, `disabled`, `tone` (`neutral`, `warn`, `error`, `accent`), `announce`, `popoverOpen` (two-way). Output `pressed` fires when a button item is activated (click, Enter, Space), not for a disabled or text item or a click inside the popover.
- `announce` sets `role="status"` on that item only; the bar is not a live region. Use it for values that change on their own.
- An element with `hxStatusPopover` inside a button item opens above the bar; Escape and a click outside close it. It ends at the end edge of the item and shifts as far as needed to stay inside the window; content larger than the window scrolls.
- Conditional items: an `@if` block projects only when it has one root node and a `slot` attribute on it. For a group of items in one slot, wrap them in `<ng-container ngProjectAs="[slot=end]">` (without it Angular reports NG8011 and the items are not projected). The wrapper adds no element.

  ```html
  <hx-status-bar>
    @if (activePane()) {
    <ng-container ngProjectAs="[slot=end]">
      <hx-status-item>Input</hx-status-item>
      <hx-status-item>119×46</hx-status-item>
    </ng-container>
    }
    <hx-status-version slot="end" version="1.4.0" />
  </hx-status-bar>
  ```

- `HxStatusZoom`: `value` (two-way, percent), `min`, `max`, `step`, `reset`. The percentage resets. With `bound` it uses `HxZoom` instead (see [Zoom](#zoom)).
- `HxStatusVersion`: `version` and an optional `channel` badge; it reads `v1.4.0`. With `label` it names the version of a part and writes the value as it is: `API: 3.0.1`.
- `HxStatusBar`: `tone` is `neutral` (default, flat on the frame), `staging`, `production`, `success` or `danger`. Every tone but `neutral` fills the bar as a strip with white text; item tones (`warn`, `error`, `accent`) then take the color of the bar, and the channel and environment badges are inverted. Text and items have a contrast of 4.5:1 or more in each tone, light and dark.
- The bar holds one line. A text item that does not fit ends in an ellipsis, the last one at the start (where a note stands) first.

### The bar of a web app

A web app without a frame shows its name, its environment, a note and its versions as items. It needs `styles.css` only, next to the CSS of helix-ui (`hx-environment-badge` is a component of helix-ui).

```html
<hx-status-bar tone="staging">
  <hx-status-item slot="start"><strong>Orders</strong></hx-status-item>
  <hx-environment-badge slot="start" environment="staging" />
  <hx-status-item slot="start">Data is reset every night</hx-status-item>
  <hx-status-version slot="end" label="UI" version="2.1.0" />
  <hx-status-version slot="end" label="API" version="3.0.1" />
</hx-status-bar>
```

## HxAppShell

The layout: toolbar, activity bar, one sidebar, content, an optional right panel and the status bar. Project each part with a `slot` attribute; unslotted content is the main area and takes the app's tab layout (the shell has no tab logic; see [Editor area](#editor-area)).

```html
<hx-app-shell #shell [views]="VIEWS" [(sidebarWidth)]="width" [(collapsed)]="collapsed" [(activeId)]="viewId" (sidebarChange)="store($event)">
  <hx-app-toolbar slot="toolbar">...</hx-app-toolbar>
  <hx-activity-bar slot="activity" [items]="hxViewsFor(VIEWS)" [activeId]="shell.activeId()" [expanded]="!shell.collapsed()" (selected)="shell.selectView($event)" />
  <nav slot="sidebar">...</nav>
  <hx-tab-bar>...</hx-tab-bar>
  <aside slot="panel">...</aside>
  <section slot="bottom">...</section>
  <hx-status-bar slot="status">...</hx-status-bar>
</hx-app-shell>
```

- Slots: `toolbar`, `activity`, `sidebar`, `panel`, `activity-end`, `bottom`, `status`, and the default slot for content.
- Right activity bar: `slot="activity-end"` renders an `hx-activity-bar` at the right window edge, right of `slot="panel"`, visible with or without the panel. Give the bar `side="right"` (marker on the right edge, border facing the content) and, for a narrow rail, `size="small"`. Sizes come from the `--hx-activity-bar-*` variables (width, item width and height, icon size, marker offset) in `workbench.css`.
- One sidebar: the app shows the view of `activeId` in it. `selectView(id)` collapses the sidebar when `id` is the active view, and otherwise makes it active and expands the sidebar. `showView(id)` never collapses: it activates the view and expands the sidebar, for links from outside the activity bar (status bar, notifications, commands). Both report through `sidebarChange`.
- Models: `sidebarWidth` (px), `collapsed`, `activeId`. Inputs: `minWidth` (160), `maxWidth` (480), `step` (16), `resizerLabel`, `fixedWidth`. Output `sidebarChange` emits `{ width, collapsed }` so the app can store them.
- The splitter is `role="separator"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`. Drag it, or use Left/Right (Shift: 4 times the step), Home and End.
- Bottom panel: `slot="bottom"` lies below the content, next to the sidebar and not under the activity bar. Models: `bottomOpen` (closed hides the slot and its splitter; `toggleBottom()` flips it) and `bottomHeight` (px). Inputs: `minBottomHeight` (80), `maxBottomHeight` (480), `bottomResizerLabel`. Its splitter is a horizontal `role="separator"`: drag it, or use Up/Down (Shift: 4 times the step), Home and End.
- Right panel: `slot="panel"` renders as it is unless the boolean input `panelResizable` is set. Then the shell wraps it in an element of `panelWidth` px with an `inverse` splitter at its left edge. Models: `panelOpen` (default `true`; closed hides the panel and its splitter; `togglePanel()` flips it) and `panelWidth` (default 320, px). Inputs: `minPanelWidth` (180), `maxPanelWidth` (640), `panelResizerLabel` (`'Resize panel'`), `panelResizable` (`false`). `resizePanelTo(width)` clamps. Dragging the splitter to the left widens the panel; Left/Right (Shift: 4 times the step), Home and End work, and RTL is respected. `fixedWidth` disables it too.
- Views of the right panel: the model `panelId` (`string | null`, default `null`) is the view the app shows in `slot="panel"`. `selectPanel(id)` opens the panel on that view when it is closed, switches the view when another one is open, and closes the panel when `id` is the open view (`panelId` is kept). `showPanel(id)` never closes: it activates the view and opens the panel, for links from outside the activity bar. `panelId` changes before `panelOpen`. `views` does not restrict these ids: the views of the right panel are the app's. Both work without `panelResizable` too: they only change the models, and the app shows or hides its panel.

  ```html
  <hx-app-shell #shell panelResizable [(panelId)]="panelId" [(panelOpen)]="panelOpen">
    <aside slot="panel">...the view of panelId...</aside>
    <hx-activity-bar slot="activity-end" side="right" size="small" [items]="items" [activeId]="shell.panelId()" [expanded]="shell.panelOpen()" (selected)="shell.selectPanel($event)" />
  </hx-app-shell>
  ```

### Inset layout (frame and panels)

The shell uses the inset layout of the web layout (see [Inset layout](#inset-layout-frame-and-panels)). There is one layout and no option to switch it.

- **Frame.** `--h-surface-frame` sits behind everything. The toolbar and the status bar lie flat on it; inside the shell the status bar has no top hairline.
- **Inset panels.** The activity bar, the sidebar, the content and the `panel` slot each have a 1px `--h-content-border-color` border, the panel radius and `--h-content-background`, with the panel gap to each other and to the window edge.
- **Splitter.** The sidebar splitter fills the gap between the sidebar and the content. Its hit area is a few pixels wider than the gap, so it stays usable with a gap of 0. A collapsed sidebar leaves one gap between the activity bar and the content.

| Token                  | Default | Used for                                                          |
| ---------------------- | ------- | ----------------------------------------------------------------- |
| `--helix-panel-radius` | `6px`   | Corner radius of the panels                                       |
| `--helix-panel-gap`    | `4px`   | Gap between the panels and to the window edge; `0` makes it flush |

They are the tokens of the web layout, so one value in the app stylesheet sets both. The workbench has its own fallbacks and does not need `web.css`.

## HxAppToolbar

The 26 px bar at the top with `start`, `centre` (title) and `end` slots. It carries `data-tauri-drag-region` (also on the centre), so it drags a Tauri window; buttons in the start and end slot do not. `windowButtonsInset` reserves 78 px at the start for the macOS window buttons when the title bar is hidden.

## HxMobileShell and HxBottomBar

The phone layout: the same views, a different shell. A top bar with the menu button, the content, a bottom bar (optional) and a drawer (`HxDrawer` of helix-ui) for the sidebar views. There is no status bar and no hover tooltip; every touch target is at least 44 pt (`--h-target-size-min`, [Theming](THEMING.md#target-size)).

```html
<hx-mobile-shell #shell [items]="items" [(activeId)]="viewId" [(drawerOpen)]="drawer" heading="Helix">
  <nav slot="drawer"><button (click)="shell.chooseView('files')">Files</button></nav>
  ...the view of viewId...
</hx-mobile-shell>
```

- `views` (a list of `HelixView`) and `platform` (default `getHxPlatform()`) are optional. With `views`, `showView(id)` and `selectView(id)` change nothing (no `activeId`, no `collapsed`, no `sidebarChange`) for an id that is not a view of the platform, the same rule as in `HxMobileShell`; without `views` any id is accepted. The activity bar stays a slotted component: bind `hxViewsFor(VIEWS)` to its `items`, and pass the same `VIEWS` to `HxMobileShell` as `[views]`, so one list serves both shells.
- `HxBottomBar` (`items`, `activeId`, `label`, output `selected`) shows the first five items (`HX_BOTTOM_BAR_MAX_ITEMS`) of the list it is given (the shell hands it the bar views when `views` is used); an item has the shape of an activity bar item.
- `HxMobileShell`: `views` (a list of `HelixView`) and `platform` (default `getHxPlatform()`), or `items`; models `activeId` and `drawerOpen`, inputs `bottomBar` (default `true`), `menuButton` (default `true`), `largeTitle` and `edgeSwipe` (default `false`), output `back`, `heading`, `menuLabel`, `closeLabel`, `barLabel`, `drawerWidth` (default `min(20rem, 85vw)`). See the slots below. With `views`, the bottom bar shows the views with `mobilePlacement: 'bar'` in `barOrder` (`hxMobileViews`, at most five) and the drawer lists the others (icon and label, the active one with `aria-current`) above the `drawer` slot; `views` wins over `items`, and a view that does not exist on the platform is in neither. `showView(id)` activates a view of the platform and closes the drawer, and does nothing for another id; without `views` it behaves like `chooseView(id)`, which delegates to it. The output `selected` emits the id of every tap on a bar or drawer entry; an entry with `kind: 'action'` never becomes the active view.
- Slots, by the `slot` attribute:

  | Slot        | Place                                                                                                          |
  | ----------- | -------------------------------------------------------------------------------------------------------------- |
  | `menu-icon` | the icon of the menu button, in place of the default `☰`                                                      |
  | `start`     | the top bar, between the menu button and the title                                                             |
  | `title`     | the title of the top bar, in place of the `heading` text                                                       |
  | `end`       | the top bar, after the title                                                                                   |
  | `drawer`    | the drawer, below the listed views: the sidebar views                                                          |
  | `bottom`    | below the content, above the bottom bar or, without one, above `env(safe-area-inset-bottom)`: a contextual bar |

  An empty `bottom` slot takes no space; without a bottom bar the content then keeps the safe area itself.

- `[bottomBar]="false"` renders no `hx-bottom-bar`, for an app that navigates with the drawer alone. `items` are not shown then, and with `views` the drawer lists all views of the platform, the ones with `mobilePlacement: 'bar'` too.
- `[menuButton]="false"` renders no menu button, for example on a sub-page that shows a back button in the `start` slot; the app still opens the drawer through `drawerOpen`.
- A projected title gets the space between `start` and `end`; an app centres or truncates it in its own element. An `@if` around the `slot="title"` (or `slot="menu-icon"`) element replaces the default even while its condition is false: keep the element and put the `@if` inside it.
- `largeTitle` starts the content with `heading` in large type (an `h1`); once it scrolled out (`IntersectionObserver`) the title of the top bar fades in, without animation with `prefers-reduced-motion`. A `title` slot keeps its place in the top bar and follows the same rule; the large title is always the `heading` text, and without a `heading` nothing changes.
- `edgeSwipe` emits `back` once for a swipe (touch or pen) that starts in the first 20 px from the left edge of the shell and moves right by more than a third of its width; a vertical scroll does not, and nothing is emitted while the drawer is open. The shell navigates nowhere itself: bind the handler of the back button of the app, and do nothing on a top page.

  ```html
  <hx-mobile-shell heading="Files" largeTitle [edgeSwipe]="canGoBack()" (back)="goBack()">
    <button slot="start" type="button" (click)="goBack()">Back</button>
    ...
  </hx-mobile-shell>
  ```

- `drawerWidth` is the CSS width of the drawer, read when it opens.
- The body of the drawer is a column of the full height of the sheet, below the close button. Give the element in the `drawer` slot `flex: 1; min-height: 0` (a flex column itself), its scrolling part `flex: 1; min-height: 0; overflow: auto` and the footer follows at the bottom.
- With an [`hx-grouped-list`](#hxgroupedlist) in the drawer, sheet and safe areas have the surface of the list and the sheet has no padding beside the content; the active entry of the view list takes the card surface. The rows are inset through the `inset` input of the list.

  ```html
  <div slot="drawer" style="display: flex; flex: 1; flex-direction: column; min-height: 0">
    <hx-grouped-list aria-label="Menu" style="flex: 1; min-height: 0; overflow: auto">…</hx-grouped-list>
    <footer>Signed in as Jane</footer>
  </div>
  ```

- The drawer opens with the menu button or through `drawerOpen`; it closes with a tap outside, a swipe toward its edge, Escape and after a view was chosen.
- Safe areas: the top bar, the bottom bar and the drawer pad with `env(safe-area-inset-*)`, the content with `env(keyboard-inset-height)`. Use `viewport-fit=cover` and `interactive-widget=resizes-content` in the viewport meta tag.
- Pick the shell by platform, not by width: `getHxPlatform()` reads `data-platform` of the root element (`desktop`, `mobile` or `web`), `setHxPlatform()` sets it. A narrow desktop window keeps the desktop shell.

```html
@if (platform === 'mobile') { <hx-mobile-shell ...> } @else { <hx-app-shell ...> }</hx-app-shell></hx-mobile-shell>
```

## HxGroupedList

The grouped list of the phone ([ADR 0038](https://github.com/GravionLabs/helix/blob/main/docs/adr/0038-grouped-list-for-the-phone-in-helix-app.md)), in the main entry: rows in labelled groups, like the iOS Settings app. It is an `hx-list`, so the rows are native buttons or links, the list is one tab stop and Arrow Up and Down, Home and End move across all groups. `hx-settings-view` in narrow mode renders with it.

```html
<hx-grouped-list aria-label="Menu">
  <section hxGroupedGroup>
    <h2 hxGroupedHeader>Account</h2>
    <button hx-list-row type="button" hxGroupedRow (click)="openProfile()">
      <span hxGroupedIcon>…svg…</span>
      Profile
      <span hxGroupedValue>Jane</span>
    </button>
    <a hx-list-row routerLink="/billing" hxGroupedRow [chevron]="false">Billing</a>
    <p hxGroupedFooter>Shown on every device.</p>
  </section>
</hx-grouped-list>
```

Import `HxGroupedList`, `HxListRow` (helix-ui) and the directive of every part you use.

| Part                                      | Class                                | What it does                                                                                                                                      |
| ----------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hx-grouped-list`                         | `HxGroupedList`                      | `inset` (default `true`): the groups are rounded cards away from the edges, `false` makes them full width. Give it an `aria-label`.               |
| `[hxGroupedGroup]`                        | `HxGroupedGroup`                     | `role="group"`, labelled by the header, described by the footer. Without a header give it an `aria-label`.                                        |
| `[hxGroupedHeader]`, `[hxGroupedFooter]`  | `HxGroupedHeader`, `HxGroupedFooter` | the heading above and the note below the group                                                                                                    |
| `button[hxGroupedRow]`, `a[hxGroupedRow]` | `HxGroupedRow`                       | a row of at least 44 px; `chevron` (default `true`). The content is the label; `selected`, `current` and `disabled` are those of `[hx-list-row]`. |
| `[hxGroupedIcon]`                         | `HxGroupedIcon`                      | decorative icon before the label                                                                                                                  |
| `[hxGroupedValue]`                        | `HxGroupedValue`                     | value at the end; it is the description of the row                                                                                                |

The list has no outputs: handle `(click)` or `routerLink` on the row. The look reads Helix tokens, and the rows need the list styles of `@gravionlabs/helix-ui`, which are in `styles.css` (not in `core.css`).

## The view contract

`HelixView` declares a view once for every platform. Besides `id`, `label`, `icon`, `placement` (desktop and web) and `position`, it has optional members:

- `platforms`: the platforms the view exists on; absent means all. An entry matches the current platform when it equals it (`ios`) or its kind (`mobile` for `ios` and `android`, `desktop` for `macos`, `windows` and `linux`, `web` for `web`). `web` is its own kind: list `['desktop', 'web']` for both.
- `mobilePlacement` (`'bar'` or `'drawer'`, default drawer) and `barOrder`: where the view sits in the mobile shell and its order in the bottom bar.
- `content` and `platformContent` (`desktop`, `mobile`, `web`): a component type or a lazy loader `() => Promise<Type<unknown>>`.

Pure functions, generic over `V extends HelixView` so that fields an app adds stay on the result; the platform defaults to `getHxPlatform()`:

- `hxViewsFor(views, platform)`: the views that exist on the platform, in list order.
- `hxMobileViews(views, platform)`: `{ bar, drawer }`. `bar` holds the views with `mobilePlacement: 'bar'` sorted by `barOrder` (stable, views without one last), at most `HX_BOTTOM_BAR_MAX_ITEMS`; `drawer` holds the rest in list order.
- `hxViewContent(view, platform)`: `platformContent` of the platform's kind, else `content`, else `undefined`.

A flag like `desktopOnly` and an own `availableViews()` become `platforms: ['desktop']` and `hxViewsFor(views)`:

```ts
const views = [
  { id: "files", label: "Files", icon: "files", placement: "sidebar", position: "top", mobilePlacement: "bar", barOrder: 1 },
  { id: "terminal", label: "Terminal", icon: "terminal", placement: "tab", position: "bottom", platforms: ["desktop"] },
] satisfies HelixView[];

hxViewsFor(views); // no terminal on ios, android and web
```

### HxViewOutlet

`<hx-view-outlet [views]="views" [activeId]="id" />` (main entry) renders the content of the active view, so an app needs no `@if` or `@case` per view. Inputs: `views` (required), `activeId` (`string | null`, default `null`) and `platform` (default `getHxPlatform()`). It finds the view among `hxViewsFor(views, platform)` and renders `hxViewContent(view, platform)` with `NgComponentOutlet`.

- A component type renders directly. A lazy loader is called once per loader; the resolved type is kept for the life of the outlet. Latest wins: a loader that resolves after `activeId` moved on never renders.
- Placeholder: while a loader runs, when the view has no content, is not on the platform or `activeId` is `null`, the outlet projects its own content (`<ng-content />`).
- Output `loadFailed` (`{ id, error }`): a loader rejected. The outlet shows the placeholder; a rejection is not cached, so the next activation of the view calls the loader again.
- The rendered component gets no inputs and no outputs are wired: it takes its data from DI. The host is `display: contents`.

```html
<hx-view-outlet [views]="views" [activeId]="shell.shownView()" (loadFailed)="report($event)">
  <hx-spinner />
</hx-view-outlet>
```

## Commands

`HxCommandRegistry` (root service) holds the commands of the app: an app registers a command once, and the palette, shortcuts, the native menu and buttons run it by id.

```ts
interface HxCommand {
  id: string;
  title: string;
  group?: string; // heading in the palette, also searched there
  keywords?: string[]; // more terms the palette search finds the command by
  icon?: string; // CSS classes
  detail?: string; // a second, muted text
  enabled?: () => boolean; // absent: always
  shortcut?: string; // default key binding, an hxShortcut spec such as "Mod+S"
  run: () => unknown;
}
```

```ts
const commands = inject(HxCommandRegistry);

const unregister = commands.register({
  id: "file.save",
  title: "Save",
  group: "File",
  icon: "ti ti-device-floppy",
  enabled: () => editor.dirty(),
  run: () => editor.save(),
});

commands.execute("file.save"); // false while nothing is dirty
```

- `register(command)` replaces a command with the same id in its place and returns a function that removes it. That function does nothing when another command has taken the id since.
- `commands()` is a signal of all commands in registration order. `available()` holds those whose `enabled` returns `true`; signals read in `enabled` are tracked, so it updates when they change.
- `get(id)` returns the command or `undefined`; `isEnabled(id)` is `false` for an unknown id.
- `execute(id)` runs the command and returns `true`. For an unknown id or a false condition it returns `false` and does not run it.
- `execute` never throws and never waits: what `run` throws, and what a promise returned by `run` rejects with, goes to Angular's `ErrorHandler` once. The command stays registered and can run again.

### Command palette

`<hx-command-palette />` shows the commands in a dialog at the top of the screen. Place it once in the app, for example in the root template, and open it with `HxPaletteRegistry`.

```html
<hx-command-palette />
```

```ts
const palette = inject(HxPaletteRegistry);

palette.open(); // the commands
palette.open("#"); // opens with a query, here the mode "#"
palette.toggle(); // opens the closed palette, closes the open one
palette.close();
```

Enter or a click closes the palette and then runs the command; commands whose `enabled` returns `false` are not listed.

#### Search

The commands are searched with `hxFuzzyMatch` (see the [matching rules](components/quick-pick.md#fuzzy-matching)): by initials (`of` finds _Open file_), with the words in any order (`tab close` finds _Close tab_), and by title, `keywords` and `group`.

```ts
commands.register({ id: "app.quit", title: "Close window", keywords: ["exit", "quit"], run: () => quit() });
```

- Every command found by its title is listed above those found only by a keyword or the group. Only title matches are highlighted.
- A `scattered` match (some run of characters starts inside a word) is listed only when no command matches better, in any of its title, keywords or group.
- The modes you register are searched by the label of their items only.

#### Delay

`delay` (milliseconds, default `0`) makes the palette wait for that long after the last key before it lists again; the typed text shows at once. Whatever the `delay`, `0` included, Enter and the keys that move in the list (arrows, PageUp, PageDown, Ctrl+Home, Ctrl+End) act on the list of the typed text, even when it is not drawn yet. Opening the palette and a change of the mode do not wait. An async or costly mode gets `items(text)` only for the applied text.

```html
<hx-command-palette [delay]="150" />
```

#### Texts

Every text can be translated: the inputs `ariaLabel`, `placeholder`, `recentLabel`, `emptyMessage` (for a mode without one of its own) and `resultsLabel` of the component, and `commandsLabel` of `provideHxCommandPalette`, the name of the commands in the hint of their prefix.

```html
<hx-command-palette ariaLabel="Befehle" emptyMessage="Nichts gefunden" [resultsLabel]="results" />
```

```ts
results = (count: number) => `${count} Treffer`;
```

The palette is as high as its content, at most 60% of the window height (`dvh`, so it follows a phone's on-screen keyboard) and never higher than the window. To give it more room on a phone, set the custom property `--h-command-palette-max-height` on `:root` in the global stylesheet of the app:

```css
@media (max-width: 40rem) {
  :root {
    --h-command-palette-max-height: 85dvh;
  }
}
```

The dialog of the palette opens in the CDK overlay below `body`, so a value on the `hx-command-palette` element or on the app root has no effect. The window less 2rem stays the upper bound whatever the value.

The top edge of the palette stays where it is while the number of rows changes. Only the list scrolls: the search field and the hints stay in place, the heading of the group in view sticks to the top of the list, and the highlighted row is scrolled into view below it. An `hx-quick-pick` of your own is not affected; limit its list with `scrollHeight`.

#### Palette button

`<hx-palette-button>` is a button with the icon of the app for the bottom left of the shell. It emits `activated` on a click, Enter or Space. It knows no registry, so an app with a palette of its own opens that one from the output. An app with `HxCommandPalette` opens it through `HxPaletteRegistry`. `HxAppShell` has no slot of its own for the button: put it at the bottom left, in a flex column of the `activity` slot under the activity bar:

```html
<hx-app-shell [views]="views" platform="desktop">
  <div slot="activity" style="display: flex; flex-direction: column; height: 100%">
    <hx-activity-bar style="flex: 1" [items]="views" [activeId]="shell.activeId()" />
    <hx-palette-button
      src="assets/app-icon.svg"
      [shortcut]="['Ctrl', 'Shift', 'P']"
      ariaShortcuts="Control+Shift+P"
      (activated)="palette.open()"
    />
  </div>
  <!-- sidebar, views and status bar -->
</hx-app-shell>
<hx-command-palette />
```

```ts
protected readonly palette = inject(HxPaletteRegistry);
```

The component ships no icon: `src` is an image address, `iconPath` the path data of an SVG in a 24 × 24 box (`src` wins). `label` (default "Command palette") is the accessible name and the tooltip text; `shortcut` adds key caps to the tooltip. See [ADR 0039](adr/0039-palette-button-in-helix-app.md).

#### Modes by prefix

The first character of the query selects a mode. The built-in mode `commands` has no prefix. An app adds a mode with `registerMode`, which returns a function that removes it. A mode with a taken prefix replaces that mode; a prefix has at most one character.

```ts
const palette = inject(HxPaletteRegistry);

const remove = palette.registerMode({
  id: "headings",
  prefix: "#",
  label: "headings", // the hint "# headings" in the empty field
  placeholder: "Go to a heading",
  items: () => headings().map((h) => ({ id: h.id, label: h.title })),
  hints: () => [
    { keys: hxShortcut("Enter").keys, label: "go to the heading" },
    { keys: hxShortcut("Mod+Enter").keys, label: "open in a new tab" },
  ],
  run: (item, { mod }) => scrollTo(item.id, { newTab: mod }),
});
```

`items(text)` gets the text after the prefix and is read inside a computed, so signals it reads are tracked. The palette ranks the items by `text`; set `filter: false` when the mode ranks itself. `run(item, { mod })` is told whether Enter or the click came with Mod (⌘ on macOS and iOS, Ctrl elsewhere); a mode that does not care takes `item` only.

The foot of the palette shows the prefixes of the modes while the field is empty. A mode can bring key hints of its own with the optional `hints(text)`, for example what Enter and Mod+Enter do for its rows: a list of `{ keys, label }`, where `keys` are the labels of the key caps as `hx-kbd` takes them (`hxShortcut` gives those of the platform). While such a mode is active, its hints show in the place of the prefixes, also with text in the field; an empty list shows none. `hints` gets the same text as `items` and is read inside a computed like it, so the hints can follow the typed text and signals. The hints stay below the scrolling list, wrap when they are long, and describe the search field (`aria-describedby`).

`provideHxCommandPalette({ commandPrefix: ">" })` moves the commands to a prefix, so a mode of the app can take the empty prefix.

```ts
bootstrapApplication(App, {
  providers: [provideHxCommandPalette({ commandPrefix: ">" })],
});
```

#### Recently used

`HxPaletteRegistry.recent` is a signal of the ids of the commands run from the palette, newest first, at most `HX_PALETTE_RECENT_LIMIT` (8). While the query is empty the palette lists them first under "Recently used" (`recentLabel`). Ids of commands that are unregistered or not enabled stay in the list and are not shown. Running a command with `HxCommandRegistry.execute` does not change it.

Helix stores nothing. An app sets `recent` at start-up from its own store and saves it when it changes:

```ts
const palette = inject(HxPaletteRegistry);

palette.recent.set(JSON.parse(localStorage.getItem("recent-commands") ?? "[]"));
effect(() => localStorage.setItem("recent-commands", JSON.stringify(palette.recent())));
```

The demo page "Commands" (`/app/commands`) registers commands in two groups, one with a condition, and a mode `#` with hints.

## Keyboard shortcuts

A command's `shortcut` is its default binding, an `hxShortcut` spec of helix-ui (`Mod+K`, `Mod+Shift+ArrowLeft`, `F5`). `HxShortcutRegistry` (root service) adds the user's overrides and answers which binding a command has now and which commands collide. It reads the defaults from `HxCommandRegistry.commands()`.

```ts
const shortcuts = inject(HxShortcutRegistry);

commands.register({ id: "search", title: "Search", shortcut: "Mod+K", run: () => search() });

shortcuts.bindingOf("search"); // "Mod+K"
shortcuts.assign("search", "Mod+J"); // overrides() is { search: "Mod+J" }
shortcuts.assign("search", ""); // unbound: bindingOf is "", keysOf is []
shortcuts.reset("search"); // back to "Mod+K", the key is removed
```

- `overrides` is a writable signal of `Record<commandId, binding>` and the only state: `''` means unbound, a missing id means the default. `bindings()`, `conflicts()` and `keysOf()` are computed from it and the registered commands.
- `bindings()` holds the effective binding of every registered command (`''` without one); `bindingOf(id)` is `''` for an unknown id.
- `assign(id, binding)` stores the override; a binding equal to the default is stored as no override. `reset(id)` drops the override. Each call writes `overrides` once. `isOverridden(id)` is `true` while `overrides` has the id.
- `assign` takes the binding from no other command: two commands on one binding are a conflict. `conflicts()` lists the groups of commands whose bindings are equal by `hxCanonicalBinding`; `conflictsOf(id)` the other commands in the group of `id`. `Ctrl+K` and `Mod+K` conflict where Control is the main modifier, not on macOS.
- An override of a command that is not registered is kept and applies once the command registers (a plugin command, for example).
- `keysOf(id)` returns the labels for `hx-kbd` and `hxTooltipShortcut`, with the Apple symbols on macOS; the array stays the same instance while the binding is unchanged. `ariaOf(id)` is the value for `aria-keyshortcuts`. Both are empty without a binding or for a spec `hxShortcut` rejects.

Helix stores nothing. An app restores `overrides` at start-up and saves it when it changes; `hxSanitizeBindings` keeps only the string values of what it read:

```ts
const shortcuts = inject(HxShortcutRegistry);

shortcuts.overrides.set(hxSanitizeBindings(JSON.parse(localStorage.getItem("shortcuts") ?? "{}")));
effect(() => localStorage.setItem("shortcuts", JSON.stringify(shortcuts.overrides())));
```

### Running the commands on key presses

`provideHxShortcuts(options?)` installs one `keydown` listener on `document` that runs the command bound to the key. Without it nothing listens; an app that dispatches key events itself calls `HxShortcutRegistry.handle(event)`.

```ts
bootstrapApplication(App, {
  providers: [provideHxShortcuts({ shouldHandle: (event, command) => !inTerminal(event) })],
});
```

- `commandFor(event)` returns the enabled command whose effective binding matches the event; with a conflict the command registered first wins, and a disabled command is skipped so the next one on the binding can match. `handle(event)` runs it through `HxCommandRegistry.execute`, calls `preventDefault()` and returns `true`; otherwise it does nothing and returns `false`. The listener removes itself when the injector is destroyed.
- The listener skips an event that is `defaultPrevented`, an IME composition, a key repeat (unless the option `repeat` is `true`), and an event inside an editable target (`input`, `textarea`, `select`, `contenteditable`) whose binding has no Ctrl, Alt or Meta/Command (`Mod` counts) and is no function key. `Mod+K` and `F5` run in a text field, `?` and `Shift+A` do not.
- `shouldHandle(event, command)` lets the app veto, for example inside a terminal or for Command shortcuts the native menu already runs on macOS; `false` leaves the event untouched.

A button shows the current binding in its tooltip:

```html
<button hx-button hx-tooltip="Search" [hxTooltipShortcut]="shortcuts.keysOf('search')" [attr.aria-keyshortcuts]="shortcuts.ariaOf('search') || null"></button>
```

### Showing a shortcut

Wherever a command appears, its current binding appears with it. All of these read the effective binding, so an override changes them without a reload.

- **Palette:** `hx-command-palette` passes `keysOf(command.id)` as `keys` of each row, so a bound command ends with key caps and an unbound one has none. Items of a mode you register yourself set `keys` themselves.
- **Tooltip:** `[hxTooltipShortcut]="shortcuts.keysOf(id)"` on a button with `hx-tooltip` (the example above).
- **`aria-keyshortcuts`:** `[attr.aria-keyshortcuts]="shortcuts.ariaOf(id) || null"`; the tooltip only shows the caps.
- **Menu:** `HxMenuItem.shortcut` takes the binding spec, so feed it from `bindingOf(id)`:

```ts
const items = computed<HxMenuItem[]>(() => [{ id: "search", label: "Search", shortcut: shortcuts.bindingOf("search") || undefined }]);
```

The demo page "Commands" binds its commands by default, shows the caps in the palette and in tooltips, and opens the palette with `Mod+Shift+P`.

The pure functions behind the service are exported too:

- `hxEffectiveBindings(defaults, overrides)`: the binding per id of `defaults`; an override replaces the default, `''` removes it.
- `hxFindConflicts(bindings)`: the groups of ids with the same canonical binding; unbound ids never.
- `hxSanitizeBindings(raw)`: `{}` for `null`, an array or a non-object; drops values that are not strings.
- `hxAccelerator(binding)`: the native menu accelerator. `Mod` is `CmdOrCtrl`, `Meta` is `Super`, the arrow keys are `Left`, `Right`, `Up` and `Down`, `Ctrl`, `Alt`, `Shift` and the key stay: `Mod+Shift+ArrowLeft` gives `CmdOrCtrl+Shift+Left`, `''` gives `''`.

## Settings

The settings view ([ADR 0036](https://github.com/GravionLabs/helix/blob/main/docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)): the model, `HxSettingsRegistry`, the search and the view `HxSettingsView`.

```ts
const settings = inject(HxSettingsRegistry);

const unregister = settings.registerPage({
  id: "editor",
  group: HX_SETTINGS_GROUP_GENERAL,
  title: "Editor",
  sections: () => [
    {
      id: "text",
      title: "Text",
      items: [{ id: "wrap", kind: "toggle", label: "Word wrap", get: wrap, set: (v) => wrap.set(v) }],
    },
  ],
});
```

- `narrow` (input, default `false`) shows one column at a time: the list while `page` is `''`, else the page. The app sets it; its back button sets `page` to `''`. The narrow list is an [`hx-grouped-list`](#hxgroupedlist): one group per settings group with pages (all open, `collapsed` does not apply), or one group with the matches of a search.
- Hierarchy: `HxSettingsGroup` → `HxSettingsPage` (`group`, `title`, `order`, `wide`, `sections()`) → `HxSettingsSection` (`title`, `description`, `items`, optional `form` with `dirty()` and `save()`) → `HxSettingItem`.
- Item kinds: `toggle`, `select` and `segmented` (`options`), `text` (`placeholder`), `number` (`min`, `max`, `step`), `action` (`buttonLabel`, `run`, `severity`), `readonly` (`value()`, optional `source()` as a secondary line), `shortcut` (`commandId`) and `custom` (`template`, `keywords` required). Every item has `id`, `label` and optionally `description`, `keywords`, `disabled()`, `disabledReason()` and `error()` (see [Errors and locked rows](#errors-and-locked-rows)). The value kinds read and write through `get()` and `set(value)`; the app owns the storage.
- Shared groups: `HX_SETTINGS_GROUP_APPEARANCE` ("Appearance & Behavior", order 0) and `HX_SETTINGS_GROUP_GENERAL` ("General", order 1000) are registered from the start; apps add pages to them and register own groups in between. Without `order` an entry has order 100; equal orders sort by title.
- `registerGroup` and `registerPage` replace an entry with the same id and return an unregister function. `registerPage` throws for a group that is not registered. The pages of a removed group are not listed.
- `groups()` is a signal of the groups with their pages, including groups without pages.
- `retire(oldId, newId)` maps a retired page id; `resolve(pageId)` follows it and falls back to the first page.
- `hxFilterSettings(groups, query)`: every word must appear (ignoring case) in the group title, page title, section title, item label, description or keywords. Only matching groups, pages, sections and items are returned; a page whose title matches keeps all its items.

### Shortcut items

A `shortcut` item is the row of one command in `HxShortcutRegistry`: the recorder shows the effective binding (`Not set` without one); a recorded binding calls `assign(commandId, binding)`, clearing calls `assign(commandId, '')`. `Reset` appears while `isOverridden(commandId)` and calls `reset`. While `conflictsOf(commandId)` is not empty the row shows `Also used by <titles>` (`role="status"`), on every row of the conflict; the binding is saved anyway. `disabled()` disables the recorder and `Reset`; a `commandId` that is not registered renders a disabled recorder. The search finds the row by label, description and keywords.

`HxSettingKind` has the new member `'shortcut'`: an exhaustive `switch` over the kind needs the case.

`hxShortcutSettingsSections(commands)` builds the page from the commands: one section per command `group` (in the order the groups first appear) with one item per command in registration order (label `title`, keywords the id and the default binding); commands without a group form a first section without title.

```ts
const commands = inject(HxCommandRegistry);

settings.registerPage({
  id: "keyboard-shortcuts",
  group: HX_SETTINGS_GROUP_APPEARANCE,
  title: "Keyboard shortcuts",
  sections: () => hxShortcutSettingsSections(commands.commands()),
});
```

The app stores `HxShortcutRegistry.overrides` itself.

### HxSettingsView

The frame: a 240 px navigation with the search field and the tree of groups and pages, beside the current page with its breadcrumb (`Group › Page`). It fills its container, so it works in an editor tab or as a view or route.

```html
<hx-settings-view [(page)]="pageId" [(collapsed)]="closedGroups" />
```

- Models: `page` (the id of the current page) and `collapsed` (the ids of the closed groups). The app persists both and sets `page` to open a deep link. The id is resolved with `resolve()`, so a retired or unknown id still shows a page; the view does not overwrite it.
- Groups without pages are not listed. Each section of the page is a `<section>` with its title as `<h2>` and its description; a `wide` page raises the page width from 800 to 1200 px.
- The tree is an [`hx-tree`](components/tree.md), so it has its keyboard support. Enter, Space or a click on a group opens or closes it, on a page selects it. The current page has the look of a current list row: grey background, bold text and a bar at its start.
- Ctrl/Cmd+F inside the view focuses the search, Escape clears it. A search lists the matching pages with every group open and says "No settings match." when there is none; the current page stays.
- Items: each is an `hx-field` row with the label, the description as hint and the control of its kind: `toggle` a switch, `select` an `hx-select`, `segmented` an `hx-select-button`, `text` an input, `number` an `hx-input-number`, `action` a button, `readonly` the value and its source, `shortcut` an `hx-shortcut-recorder` (see below). The template of a `custom` item gets the item as `$implicit`. An `<ng-template hxSettingItem let-item>` inside the view renders every item instead of the rows.
- A change calls `set`; a text field calls it on change or blur, not per keystroke. `disabled()` disables the control (a `custom` template applies it itself). During a search the labels of the matching rows are highlighted.
- A section with a `form` has a Save button, enabled while `dirty()`, that calls `save()`. There `set` only stages the value, so `get` has to return the staged value. What `set` throws is shown at the row of the item, what `save` throws as a message of the section. Outside a form, what `set` throws goes to Angular's `ErrorHandler`.

### Errors and locked rows

- `error: () => string | undefined`: the row shows the text below the control while there is one, and ties it to the control (`aria-describedby`, `aria-invalid` where the control takes it). Use signals in it, so the row follows. Where `set` of a form section threw, its message is shown instead until `set` succeeds or a `save` does.
- `disabledReason: () => string | undefined`: shown below the control, and part of its description, while `disabled()` is true.
- After a `save` that throws or rejects, the focus goes to the first row of the section with an error: to its control, or to the row when the control cannot take the focus. A `save` that is refused for single fields therefore sets what their `error()` reads and throws.
- A `custom` template applies `disabled` itself. An `input` in it is wired to the error like the built-in controls.
- With `<ng-template hxSettingItem>` the app renders the items: the template shows `error()` and `disabledReason()` itself and handles what its calls of `set` throw. After a refused `save` the focus still goes to the first item whose `error()` has a text.

### Settings in a web app

The view needs no Tauri. In a web app on [`helix-app/web`](#web-apps) it is a route inside `HxWebLayout`, with the page id in the address.

```ts
// app.routes.ts
export const routes: Routes = [{ path: "settings", component: SettingsPage, providers: [provideHxSettings()] }];
// app.config.ts
provideRouter(routes, withComponentInputBinding());
```

```ts
@Component({
  selector: "app-settings-page",
  imports: [HxMessage, HxSettingsView],
  template: `@if (org.values()) {
      <hx-settings-view [narrow]="narrow()" [page]="id()" (pageChange)="open($event)" />
    } @else if (org.failed()) {
      <hx-message severity="error">The settings could not be loaded.</hx-message>
    } @else {
      <p role="status">Loading the settings…</p>
    }`,
  // the view fills its container, so the container needs a height
  styles: ":host { display: flex; height: 100%; min-height: 30rem }",
})
export class SettingsPage {
  private readonly router = inject(Router);
  protected readonly org = inject(OrganizationSettings); // the app's client of its server

  /** `?page=…`, bound by `withComponentInputBinding()`. */
  readonly page = input<string>();
  protected readonly narrow = toSignal(
    inject(BreakpointObserver)
      .observe("(max-width: 640px)")
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  /** Without a page in the address: the list on a small screen, else the first page. */
  protected readonly id = computed(() => this.page() ?? "");

  protected open(page: string): void {
    void this.router.navigate([], { queryParams: { page: page || null } });
  }
}
```

- Styles: `@gravionlabs/helix-app/styles.css` and `@gravionlabs/helix-app/web.css` beside the styles and tokens of helix-ui.
- A query parameter keeps one route for all pages, so the view is not created again when the page changes. The back button of the browser returns from a page to the list.
- `narrow`: one column at a time; `page` is `''` on the list. The app decides the width.
- Loading: show the view once the values are there, or give the items `disabled` with a `disabledReason`. Register the pages in the component or a service; `sections()` is read again when a signal in it changes.
- Refusal: outside a form, catch it in `set`, set the signal that `error()` reads and do not rethrow; `get()` still returns the old value, so the control goes back. In a form, set those signals in `save` and throw.
- A change by someone else: write what the server reports into the signals `get()` reads. Let `get()` of a form item return the staged value if there is one, else the server's (`draft() ?? server().name`), so that untouched fields follow.
- A right the user lacks: `disabled` with `disabledReason`. The server still has to check it.

The demo page "Settings from a server" (route `/app/settings-server`) does this with a sample server.

Which parts need Tauri: none of the view, its model, the registry, the search, the appearance and shortcut pages or `HxSettingsStore`, which keeps its document in `localStorage` in a browser. Only [helix-tauri](HELIX-TAURI.md) needs Tauri, for what touches the desktop: the settings file (`provideHxTauriStorage()`), the webview zoom, window size and position, installing updates and reading the app version. A web app leaves it out.

#### Content security policy of a web app

The view writes no `style` attributes. Angular adds its component styles as `<style>` elements, so a policy without `'unsafe-inline'` in `style-src` needs a nonce, new for each answer:

- in the header: `style-src 'self' 'nonce-<value>'`,
- for Angular: `<app-root ngCspNonce="<value>">` (or the `CSP_NONCE` token),
- on the `<style>` element the build inlines into `index.html` (critical CSS): the server adds `nonce="<value>"`, or the app builds with `"inlineCritical": false`.

`apps/helix-demo/e2e/settings-csp.e2e.ts` runs the demo page under such a policy in Chromium and WebKit.

### Appearance settings

`provideHxSettings(options?)` registers the shared page "Appearance" (id `appearance`,
`HX_SETTINGS_PAGE_APPEARANCE`) in "Appearance & Behavior" and applies the remembered values at start-up. "General" gets
no page from Helix; apps add pages to it. Add it next to `provideHxTheme`.

```ts
providers: [provideHxTheme({ storageKey: "my-app-theme" }), provideHxSettings()];
```

- Section "Theme": `Light` / `Dark` / `System` (`HxTheme.mode`) and the density `Comfortable` / `Compact`
  (`HxTheme.density`). `appearance.density: false` hides the density.
- Section "Fonts": the UI font family (empty: the font of the app) and the root font size, 10 to 24 px. They are
  written to `<html>` as `--hx-font-family` and `font-size`; the desktop `styles.css` gives the `body` that family instead of `--h-font-family-sans`, its default. While no
  size is chosen, nothing is written and the field shows the size of the density (14 or 13). A chosen size wins over the
  13 px root of `compact`.
- The fonts are remembered under the `storageKey` of `HxTheme`, or under `fontStorageKey`. Without either, they are not
  remembered.
- `appearance.extraSections` (`() => HxSettingsSection[]`) adds sections of the app after the built-in ones.

An app whose settings live in an `HxSettingsStore` (see "Settings store") gets the page on that store with
`hxAppearanceStore(store, keys?)`. `appearance.store` also takes a function, called in the injection context of the
setup, so the store can be injected:

```ts
// app.config.ts: the store is loaded by an app initializer (root injector only)
provideHxSettingsStore({ token: AppSettings, defaults, sanitize });

// the route or the config
provideHxSettings({
  appearance: { store: () => hxAppearanceStore(inject(AppSettings)) },
});
```

- The keys default to `mode`, `uiFontFamily`, `uiFontSize` and `density` of `T`; `keys` maps them to other names:
  `hxAppearanceStore(settings, { mode: 'theme' })`. They are type-checked: `mode` holds an `HxColorMode`,
  `uiFontSize` a number, `uiFontFamily` a string, `density` an `HxDensity | null`.
- A `T` without a density key gives a store without `density`, so the page has no density item.
- The stored mode is applied when the app initializer has finished, so the first render has it; a change of the store
  from outside (the backend reports it) is applied without a reload.

An app that keeps these values elsewhere writes the store by hand and passes it as an object (or a function):

```ts
provideHxSettings({
  appearance: {
    store: {
      mode, // signals
      setMode: (value) => save({ mode: value }),
      uiFontFamily,
      setUiFontFamily: (value) => save({ uiFontFamily: value }),
      uiFontSize,
      setUiFontSize: (value) => save({ uiFontSize: value }),
      density, // optional, together with setDensity
      setDensity: (value) => save({ density: value }),
    },
  },
});
```

- The page reads and writes only the store. Its values are applied to `HxTheme` and `<html>` in effects, so a settings
  file that is loaded again updates both. `HxTheme` writes nothing to its `storageKey` (`stopRemembering()`), also not
  primary colour, surface or preset: an app with a store keeps those itself too.
- Without `density` and `setDensity` the page has no density item. `uiFontSize` is always applied, so it sets the root
  size also in `compact`.
- A color scheme that fixes light or dark calls `HxTheme.setDark()` and does not touch the stored mode: the page shows
  the store's mode. The store's mode is applied again only when it changes, so the scheme keeps its choice with an effect
  that reads `theme.mode()`:

```ts
effect(() => {
  const fixed = scheme().dark; // undefined: the scheme leaves the mode to the settings
  if (fixed !== undefined && theme.mode() !== (fixed ? "dark" : "light")) theme.setDark(fixed);
});
```

When such a scheme is left, call `theme.setMode(store.mode())`.

### Updates settings

`provideHxUpdateSettings(options?)` registers the page "Updates" (id `updates`, `HX_SETTINGS_PAGE_UPDATES`) in "General" and provides `HX_UPDATE_AUTO_CHECK`, so `HxUpdateService.start()` honours the toggle. It needs no Tauri: the service and `HX_APP_INFO` come from the main entry; provide `HX_UPDATE_BACKEND` for real checks.

Put both into the root providers of the app. `HxUpdateService` is `providedIn: 'root'`, so from the providers of a route it sees neither the toggle nor the backend: `start()` would ignore the toggle.

```ts
providers: [provideHxSettings(), provideHxUpdateSettings({ storageKey: 'my-app-auto-update' })];
```

- One section with: version and channel (read-only; "RC" on a release candidate), the status (checking, up to date, update `<version>` available, installing with percent, error with message), "Check now" (runs `check({ manual: true })`, also with the toggle off), "Install and restart" (disabled unless an update is available or an install failed) and the toggle "Check for updates on start".
- `autoCheck` (`{ get: () => boolean; set(value): void | Promise<void> }`): the app keeps the toggle in its own settings; the page reads and writes only this store. Without it, `storageKey` keeps the value in `localStorage` (a reload keeps it); without both it lives in memory. Default: on.
- On an RC build the toggle is disabled and its description says that an RC build never checks by itself.
- `texts`: every label, description and status text, with English defaults (`available`, `installing` and `error` are functions).

## Storage backends

A storage backend keeps one JSON document (an object) per key. The app injects `HX_STORAGE_BACKEND`: by default `hxLocalStorageBackend()` in the browser and `hxMemoryStorageBackend()` on the server.

```ts
interface HxStorageBackend {
  read(key: string): Promise<HxStorageRead>;
  write(key: string, value: Record<string, unknown>): Promise<void>;
  watch?(key: string, listener: () => void): () => void;
}

type HxStorageRead = { state: "missing" } | { state: "ok"; value: Record<string, unknown> } | { state: "damaged" };
```

`damaged` means something is stored, but it is no JSON object. `write` rejects when the document cannot be stored. The optional `watch` reports a change made by someone else; the returned function stops it.

In a Tauri app, `provideHxTauriStorage()` of helix-tauri keeps the documents in files instead, see [Settings file](HELIX-TAURI.md#settings-file).

| Function                                                  | What it does                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hxLocalStorageBackend({ prefix? })`                      | One `localStorage` entry `<prefix><key>` per document; `watch` reports changes of other tabs. With blocked storage `read` gives `missing` and `write` rejects.                                                                                                                               |
| `hxMemoryStorageBackend(initial?)`                        | For tests and the server; `initial` are the documents by key. `changeOutside(key, value)` simulates a change by someone else (`null` removes the document), `damage(key)` a damaged document; both report to `watch`.                                                                        |
| `hxStorageWriter(backend, key, { onError?, onWritten? })` | Writes one document, one write at a time. While a write runs, later values replace each other, so only the last is written next. A failed write goes to `onError` (by default to the console) and does not stop later ones. `onWritten` is called after each write that reached the backend. |

```ts
providers: [{ provide: HX_STORAGE_BACKEND, useFactory: () => hxLocalStorageBackend({ prefix: "my-app." }) }];

const writer = hxStorageWriter(inject(HX_STORAGE_BACKEND), "layout");
writer.write({ sidebar: 240 }); // queued; do not change the object afterwards
writer.pending(); // true while a write is queued or running
await writer.flush(); // resolves when nothing is queued or running
```

## Settings store

`HxSettingsStore<T>` keeps the settings of an app as signals and stores them as one document of a [storage backend](#storage-backends). The app declares the type, the defaults, a `sanitize` function and a token; loading and the order of the writes are handled by the store.

```ts
interface Settings {
  theme: "light" | "dark";
  fontSize: number;
}

export const AppSettings = new InjectionToken<HxSettingsStore<Settings>>("AppSettings");

function sanitize(raw: unknown, defaults: Settings): Settings {
  const value = (raw ?? {}) as Partial<Settings>;
  return {
    theme: value.theme === "light" || value.theme === "dark" ? value.theme : defaults.theme,
    fontSize: typeof value.fontSize === "number" ? value.fontSize : defaults.fontSize,
  };
}

// in the application config, not in a route: the store is loaded in an app initializer, before the first render
providers: [
  provideHxSettingsStore({
    token: AppSettings,
    defaults: { theme: "light", fontSize: 14 },
    sanitize,
  }),
];
```

| Option     | What it is                                                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`    | The app's `InjectionToken<HxSettingsStore<T>>`. One injector can hold several stores, each with its own token and `key`.                                                                 |
| `defaults` | The settings while nothing is stored.                                                                                                                                                    |
| `sanitize` | `(raw, defaults) => T`: makes valid settings of a stored document, of every change, and of `undefined` when nothing is stored.                                                           |
| `key`      | The key of the document in the backend, by default `'settings'`.                                                                                                                         |
| `backend`  | By default `HX_STORAGE_BACKEND`.                                                                                                                                                         |
| `legacy`   | `() => unknown`: reads the settings from an older place. Called once, when nothing is stored at the start; what it returns (not `null` or `undefined`) is sanitized and written at once. |

- Read: `value()` is the whole object, `select(key)` a signal of one key. `loaded()` is true once the stored values are in.
- Write: `set(key, value)` and `update(patch)` change the signals at once and queue one write of the whole object. A value that is already set writes nothing. `flush()` resolves when everything is written.
- `error()` is what the last read or write failed with, `null` after a later one succeeded. A failed write keeps the new value in the signals.
- A change from outside (`watch` of the backend) updates the signals and writes nothing. It is read after pending writes have ended.
- `damaged()`: the stored document is no JSON object. The store does not overwrite it, so the user can repair it; changes apply in memory only. Damaged at the start: the defaults are used, and nothing is written until the app restarts, so `damaged()` stays true. Damaged later by a change from outside: the signals stay, and the next valid change from outside clears `damaged()` and allows writing again.
- A document that cannot be read is not overwritten either: after a failed read nothing is written until a change from outside is read successfully or the app restarts.

With a page of the settings view:

```ts
const settings = inject(AppSettings);

inject(HxSettingsRegistry).registerPage({
  id: "editor",
  group: HX_SETTINGS_GROUP_GENERAL,
  title: "Editor",
  sections: () => [
    {
      id: "text",
      items: [
        {
          id: "font-size",
          kind: "number",
          label: "Font size",
          get: settings.select("fontSize"),
          set: (value) => settings.set("fontSize", value),
        },
      ],
    },
  ],
});
```

## Layout state

`HxLayoutState` holds the layout of the app frame as signals and remembers it in a [storage backend](#storage-backends). `provideHxLayoutState()` belongs in the application config; it loads the stored values before the first render.

```ts
providers: [provideHxLayoutState({ defaults: { sidebarWidth: 300, activeId: "files" } })];

const layout = inject(HxLayoutState);
layout.sidebarWidth(); // 300, or what is stored
layout.setSidebarWidth(320);
layout.patch({ bottomOpen: true, bottomHeight: 240 }); // several at once
await layout.flush(); // everything is written
```

| Signal         | Setter            | Type             | Default |
| -------------- | ----------------- | ---------------- | ------- |
| `sidebarWidth` | `setSidebarWidth` | `number` (px)    | `260`   |
| `collapsed`    | `setCollapsed`    | `boolean`        | `false` |
| `activeId`     | `setActiveId`     | `string \| null` | `null`  |
| `bottomOpen`   | `setBottomOpen`   | `boolean`        | `false` |
| `bottomHeight` | `setBottomHeight` | `number` (px)    | `200`   |
| `panelOpen`    | `setPanelOpen`    | `boolean`        | `false` |
| `panelWidth`   | `setPanelWidth`   | `number` (px)    | `320`   |
| `panelId`      | `setPanelId`      | `string \| null` | `null`  |

| Option     | Default              | Description                                    |
| ---------- | -------------------- | ---------------------------------------------- |
| `defaults` | the table above      | Any subset of the values                       |
| `key`      | `'layout'`           | The key of the document in the storage backend |
| `backend`  | `HX_STORAGE_BACKEND` | Where the document is kept                     |

- A stored value of the wrong type, or a size that is not positive and finite, becomes its default; the others are kept. A setter ignores such a value.
- A damaged document gives the defaults and is replaced by the next write.
- Every change is written, one write at a time; while one runs, only the last change waits. So a drag can set the width on every pointer move.
- A failed read or write goes to Angular's `ErrorHandler`, only the first time. The signals keep their values.
- `activeId` and `panelId` are returned as stored: the app checks that the view still exists. Sizes are not limited to the `minWidth` and `maxWidth` of the shell.

### hxLayoutState

`<hx-app-shell hxLayoutState>` connects the models of the shell with `HxLayoutState`: it applies the stored `sidebarWidth`, `collapsed`, `activeId`, `bottomOpen`, `bottomHeight`, `panelOpen`, `panelWidth` and `panelId` when it is created and writes every later change back. The app binds nothing and listens to nothing.

```ts
// app.config.ts
providers: [provideHxLayoutState({ defaults: { sidebarWidth: 300, activeId: "files" } })];

// app.ts
imports: [HxAppShell, HxLayoutStateBinding]; // from '@gravionlabs/helix-app/workbench'
```

```html
<hx-app-shell #shell hxLayoutState [hxLayoutStateViews]="['files', 'search']" [maxWidth]="480"> ... </hx-app-shell>
```

```ts
inject(HxLayoutState).setCollapsed(true); // a command collapses the shell
```

- Restored sizes are clamped to `minWidth`/`maxWidth`, `minBottomHeight`/`maxBottomHeight` and `minPanelWidth`/`maxPanelWidth` first; the service holds the clamped value. The same applies to a later size set on the service.
- `hxLayoutStateViews` (optional): a stored `activeId` that is not in the list is replaced by the `activeId` of the shell. Without a stored `activeId` the shell keeps its own.
- Without a stored `panelId` the shell keeps its own too. `hxLayoutStateViews` does not apply to `panelId`.
- The first write happens after the stored values were applied, so the defaults of the shell never overwrite the stored layout.
- The models stay usable: `shell.collapsed()` can be read and an output bound. Do not bind the same models and use `hxLayoutState` at once: there would be two writers.
- Without `provideHxLayoutState()` the directive uses the root `HxLayoutState` with the default backend and reads the stored layout when it is created.
- `HxLayoutStateBinding` is in the workbench entry (`@gravionlabs/helix-app/workbench`), because it injects `HxAppShell`. The main entry does not import it. `HxMobileShell` is not covered.

## Zoom

`HxZoom` is the zoom of the app in percent, remembered in a [storage backend](#storage-backends) and applied through a backend. `provideHxZoom()` belongs in the application config; it loads the stored value and applies it before the first render.

```ts
providers: [provideHxZoom({ min: 70, max: 160 })];

const zoom = inject(HxZoom);
zoom.value(); // 100, or what is stored
zoom.zoomIn(); // 110
zoom.set(137.4); // 137
zoom.reset(); // 100
```

`value` is a read-only signal; `min`, `max`, `step` and `resetValue` are numbers; `canZoomIn` and `canZoomOut` are signals. A value is rounded to whole percent and kept between `min` and `max`.

| Option     | Default              | Description                                    |
| ---------- | -------------------- | ---------------------------------------------- |
| `min`      | `50`                 | The lowest zoom in percent                     |
| `max`      | `200`                | The highest zoom in percent                    |
| `step`     | `10`                 | What `zoomIn()` and `zoomOut()` change         |
| `reset`    | `100`                | The zoom of `reset()` and while nothing is set |
| `key`      | `'zoom'`             | The key of the document in the storage backend |
| `storage`  | `HX_STORAGE_BACKEND` | Where the document (`{ value }`) is kept       |
| `commands` | `true`               | `false` registers no zoom commands             |

- The backend is `HX_ZOOM_BACKEND`: `HxZoomBackend` has `apply(percent): void | Promise<void>`. The default is `hxCssZoomBackend()`, which sets the CSS `zoom` of `<html>` to `percent / 100`, removes it at 100 and does nothing on the server. Provide another one for a webview zoom.
- The value changes first; `apply` and the write follow, one write at a time. A backend that throws or rejects leaves the value and is reported once to `ErrorHandler`.
- A stored value that is no number is the reset value; one outside the limits is clamped. A value set before the stored one was read wins.
- `HxZoom` listens to no keys. The keys (`Mod+=`, `Mod+-`, `Mod+0`) are the `shortcut` values of the zoom commands (below), run by `provideHxShortcuts()` and rebindable in the shortcuts settings.
- `provideHxZoom()` registers three commands in `HxCommandRegistry`, group "View"; `commands: false` registers none, and destroying the injector unregisters them. The ids are the constants `HX_ZOOM_IN_COMMAND` (`view.zoomIn`, "Zoom In", `Mod+=`), `HX_ZOOM_OUT_COMMAND` (`view.zoomOut`, "Zoom Out", `Mod+-`) and `HX_ZOOM_RESET_COMMAND` (`view.zoomReset`, "Reset Zoom", `Mod+0`). Zoom in is available only below `max`, zoom out only above `min`.
- `<hx-status-zoom bound />` shows `HxZoom.value()`, takes `min`, `max`, `step` and the reset value from the service, and its buttons call it. Without `bound` it works on `value` as before.

## Editor area

The tabs of an editor window, in groups that sit beside or below each other. `HxEditorTabs` is the model (it owns the tabs, the groups and the layout), `hx-editor-area` renders it. The shell has no tab logic: put `hx-editor-area` in its main area. Both are in the main entry.

### HxEditorTabs

A root service; no tab id is open in two groups. The state is replaced, never changed in place, and a call that changes nothing leaves every signal as it was.

- Signals: `groups` (each `{ id, tabs: { id, pinned }[], activeId }`, in reading order), `focusedId`, `layout` (a tree of splits whose leaves are group ids, each split with `dir` `row` or `column` and `sizes` that sum to 1), `tabs` and `activeId` of the focused group, `openIds`, and `state` (the serialisable state).
- Open: `open(id, { pin?, groupId? })` opens a preview tab (the next preview open replaces it) or, with `pin`, a permanent one; an open id is only activated. `openToSide(id, { dir, groupId?, ratio?, pin? })` opens in a new group beside another. `pin(id)` keeps a preview tab.
- Arrange: `activate`, `cycle(delta)`, `move(from, to, groupId?)` within a group, `split(id, dir)` moves a tab into a new group right of or below its own, `moveToGroup(id, groupId, index?)`, `focusGroup`, `setSizes(splitId, sizes)`, `replace(oldId, newId)` for a renamed item.
- Close: `close`, `closeOthers`, `closeToTheRight`, `closeAll(groupId?)` return the ids they closed, so the app can drop what it keeps per tab; `canClose(scope, id?)` tells whether a command has anything to do. A group that loses its last tab is removed unless it is the only one.
- `provideHxEditorTabs({ tabLimit })` limits the tabs per group; an open beyond it returns `status: 'rejected'`.
- `snapshot()` is the state as plain JSON; `restore(raw, { keep? })` replaces the state with a stored one and returns `false`, changing nothing, when the value is not usable. `keep(id)` drops the tabs the app no longer knows. Stored state is read defensively (`parseHxEditorState`): another `version`, a tab in two places or sizes that do not sum to 1 give `false`.

```ts
const tabs = inject(HxEditorTabs);

// restore on start, before the first render
tabs.restore(JSON.parse(localStorage.getItem("editors") ?? "null"), {
  keep: (id) => files.exists(id),
});
// store after every change: `state` has a new value only when something changed
effect(() => localStorage.setItem("editors", JSON.stringify(tabs.state())));
```

### hx-editor-area

Renders the layout of `HxEditorTabs`: a split lays its children out in a row or a column by their shares with an `hx-splitter` between neighbours, a group is an `hx-tab-bar` with the content of its active tab below. A click, close, double click (pin), reorder, drop from another group, focus and resize go to `HxEditorTabs`.

- Inputs: `tabItem` (a function from the tab id to `label`, `icon` and the marks of `HxTabBarItem`; the id is the label without it), `menu` (the app's own entries of the tab context menu, `HxTabBarMenuItem[]`, shown after the built-in ones), `menuLabels` (replaces the text of any built-in entry, e.g. for a translation), `builtInMenu` (default `true`; `false` leaves only the app's entries), `ariaLabel`.
- Built-in menu: Close, Close Others, Close to the Right, Close All, Keep Open (preview tabs), Split Right and Split Down. The area runs them on `HxEditorTabs` itself and does not report them. An app entry with the same `action` as a built-in one (`hx-editor-area:close`, `hx-editor-area:close-others`, `hx-editor-area:close-to-the-right`, `hx-editor-area:close-all`, `hx-editor-area:keep-open`, `hx-editor-area:split-right`, `hx-editor-area:split-down`) replaces it and is reported instead.
- Output: `menuAction` emits `{ id, action }` for a chosen entry of the app's own `menu`; the app runs it.
- Templates: `<ng-template hxEditorTab let-id let-group="group">` is the content of the active tab of each group; `<ng-template hxEditorEmpty>` is what a group without tabs shows.
- Only the active tab of a group is rendered, and two areas on one page do not accept each other's tabs.

```html
<hx-editor-area [tabItem]="item" [menu]="menu" (menuAction)="run($event)">
  <ng-template hxEditorTab let-id><app-file [path]="id" /></ng-template>
  <ng-template hxEditorEmpty>Open a file</ng-template>
</hx-editor-area>
```

### What the app still does

- The content of a tab and the data per tab (text, scroll position, undo history). Drop it for the ids the close methods return.
- The prompt for unsaved changes: ask before `close*` and mark the tab with `modified` in `tabItem`.
- Its own menu entries and their commands (`menu`, `menuAction`), and the shortcuts that run the model methods. The built-in entries need nothing.

### What it replaces in the apps

| App        | Replaced by the editor area                                                                 |
| ---------- | ------------------------------------------------------------------------------------------- |
| poimen     | `helix-candidates/tab-bar` and `split-pane`, `core/editor-tabs.ts`, `core/editor-layout.ts` |
| nixe       | `tabs.service.ts` (the model part: open, preview, pin, order, close) and `tabs/layout.ts`   |
| mcp-studio | `WorkspaceTabsService`                                                                      |

The gaps found in the comparison with poimen's candidates (as of 2026-12-06) are closed in `hx-tab-bar` (T1 to T6) or stay out of scope:

- `hx-tab-bar` has what the poimen tab bar has (preview and pinned tabs, drag between bars, menu, scroll buttons, all-tabs menu, middle click, keys), and `modified`, `missing`, Home/End, Ctrl+W, the menu key and focus on the neighbour after a close besides.
- Closed in `hx-tab-bar`: T1 `icon` and T2 `note` on `HxTabBarItem` (#1475); T3 an unread tab is named in its accessible name (#1475); T4 the all-tabs menu marks the active and the unread tab (#1476); T5 the strip shares its width before it scrolls (#1477); T6 the scroll position is kept on a change of `tabs` and background tabs are revealed (#1478).
- Still out of scope: the tooltip only when the label is truncated (`hx-tab-bar` uses a native `title`) and a menu entry disabled with a reason.
- Splits: poimen's `app-split-pane` (N panes, fractions) is closed by the editor area, which renders the split tree and converts the share to px with the measured extent. `hx-splitter` is unchanged, so its keyboard step is `step` px (4 times with Shift) instead of 2 % and 10 %, `aria-valuenow` is in px, and the grip is the one of ADR 0035.

## Update service and app info

The update calls sit behind `HxUpdateBackend` (`check`, `install`, `relaunch`); provide `HX_UPDATE_BACKEND` to replace it in tests. Without a backend it is `noopUpdateBackend`. A Tauri app adds `provideTauriUpdater()` of [`@gravionlabs/helix-tauri`](HELIX-TAURI.md).

```ts
bootstrapApplication(App, {
  providers: [provideHxAppInfo({ version: "1.4.0" })],
});
```

- `HxUpdateService`: `state` is `idle`, `checking`, `current`, `available` (with `update`: version, notes), `installing` (with `percent`, 0 to 100, `null` while the size is unknown) or `error` (with the failed `step`: `check`, `install` or `relaunch`). `start()` checks once; `check()` checks on request; `check({ manual: true })` leaves `current` visible for a moment (`currentShown()`), then goes back to `idle`; `installAndRestart()` installs and restarts, and retries after a failed `install` step.
- `HX_UPDATE_AUTO_CHECK`: a function `() => boolean` (default `() => true`) that `start()` calls each time; when it returns `false`, `start()` does not check and the state stays `idle`. An RC build never checks at start, whatever it returns; `check()` is not affected. Provide it with `{ provide: HX_UPDATE_AUTO_CHECK, useValue: () => settings.get('autoUpdate') }`. `version` and `channel` of the service are read from `HX_APP_INFO` when used, so an info filled during app initialisation is seen.
- `HX_UPDATE_BEFORE_INSTALL`: an async function `(update) => void | Promise<void>` the service awaits after the state is `installing` and before the install, for example to save the open document. When it throws, the state is `error` with step `install` and the update stays available for the retry (`installAndRestart()` again). Provide it with `{ provide: HX_UPDATE_BEFORE_INSTALL, useValue: async () => { await save(); } }`.
- `provideHxAppInfo({ version, channel? })`: the channel is `stable` or `rc`, derived from a `-rc` version when not given. An RC build shows the badge (`<hx-status-app-version slot="end" />` shows the version and the badge) and `start()` does not check by itself. Use it when the app knows the values before bootstrap; a Tauri app can have them read during app initialisation with [`provideTauriAppInfo()`](HELIX-TAURI.md#version-and-channel).
- `HxStatusUpdate` (`<hx-status-update slot="end" />`): the state as a status item with the version, the notes and "Install and restart" in the popover. Labels are inputs; while installing it shows the percent ("Installing update 42%"). Not rendered on mobile or while idle or current, unless `alwaysVisible` (default `false`) is set: then it shows "Check for updates", a click runs `check({ manual: true })` and the result "Up to date" stays visible for a moment.
- `getHxPlatformKind()` maps `data-platform` (`macos`, `windows`, `linux`, `ios`, `android` or `web`, set by `providePlatform()` of [Helix Tauri](HELIX-TAURI.md)) to the shell kind `desktop`, `mobile` or `web`.

## Release notes

`HxReleaseNotesService` shows the release notes of the app in a dialog and offers them once after an update. The app gives it a backend that reads the notes, a function that opens links, and the address of its releases page.

```ts
import { openUrl } from "@tauri-apps/plugin-opener"; // the app's choice, helix-app does not need it

@Injectable({ providedIn: "root" })
class MyReleaseNotes implements HxReleaseNotesBackend {
  async list(since: string | null): Promise<readonly HxReleaseNote[]> {
    return [{ version: "1.4.0", notes: "- A new **command palette**" }]; // Markdown
  }
}

bootstrapApplication(App, {
  providers: [
    provideHxAppInfo({ version: "1.4.0" }),
    provideHxReleaseNotes({ releasesUrl: "https://example.org/my-app/releases" }),
    { provide: HX_RELEASE_NOTES_BACKEND, useExisting: MyReleaseNotes },
    { provide: HX_RELEASE_NOTES_LINK_OPENER, useValue: (url: string) => openUrl(url) },
  ],
});
```

The message after an update needs an [`<hx-toast />`](components/toast.md) in the root component, which also calls `announce()`:

```ts
export class App {
  constructor() {
    void inject(HxReleaseNotesService).announce();
  }
}
```

- `announce()` compares the version of `HX_APP_INFO` with the last seen one and stores it. After an update it adds one sticky message; its action opens the notes since the version seen before. The first start, a downgrade and a further call announce nothing. When the version cannot be stored, the error goes to `ErrorHandler` and nothing is announced, because the message would come back on every start.
- `show(since?)` opens the dialog, for example from a menu entry: the notes of the versions newer than `since`, or whatever the backend lists without it. It shows that it loads, then the notes from the newest to the oldest, that there are none, or that they could not be loaded. An answer that comes after the dialog was closed changes nothing.
- `HxReleaseNotesBackend` has `list(since)`, called by `show()` only, so nothing is read before the person opens the notes. The order of its answer does not matter, and versions that are not newer than `since` are left out. It rejects when the notes cannot be read. Without a provider it is `noopReleaseNotesBackend`, which lists nothing and reaches no network.
- `HX_RELEASE_NOTES_LINK_OPENER` gets every `http(s)` link of a note and the address of the releases page. Every other link does nothing, and no link navigates the app. Without a provider all links do nothing and the button to the releases page is not shown.
- The notes are untrusted text: `marked` renders the Markdown, and DOMPurify keeps only formatting, links, images and tables, without styles, ids, classes, forms, frames or scripts. Both are loaded when the first notes are shown. An image of a note is loaded from its address once the notes are open; the `img-src` of the [content security policy](#tauri-content-security-policy) decides whether it may.

| Option        | Default              | Description                                                                                   |
| ------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `releasesUrl` |                      | The `http(s)` address of the page with all releases; without it there is no button to it      |
| `key`         | `'release-notes'`    | The key of the document (`{ seenVersion }`) in the [storage backend](#storage-backends)       |
| `storage`     | `HX_STORAGE_BACKEND` | Where the document is kept                                                                    |
| `texts`       | English              | `title`, `loading`, `empty`, `failed`, `allReleases`, `close`, `updated(version)`, `whatsNew` |
