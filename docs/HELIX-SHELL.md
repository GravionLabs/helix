# `@gravionlabs/helix-shell` — Component API Reference

> All inputs use the Angular 17+ `input()` signal API and ship with defaults, so adding a new input is never a breaking change for consumers.

---

## Table of Contents

1. [Installation](#installation)
2. [Quick Start](#quick-start)
3. [Layout Components](#layout-components)
   - [Inset layout (frame and panels)](#inset-layout-frame-and-panels)
   - [HelixAppLayout](#helixapplayout)
   - [HelixTopbar](#helixtopbar)
   - [HelixStatusBar](#helixstatusbar)
   - [HelixFooter](#helixfooter)
   - [HelixNavRail](#helixnavrail)
   - [Internal Layout Components](#internal-layout-components)
   - [Topbar action components](#topbar-action-components)
4. [Routing Utilities](#routing-utilities)
   - [helixRoutesFrom](#helixroutesfrom)
   - [helixMenuLinksFrom](#helixmenulinksfrom)
   - [helixBreadcrumbsFromRoutes](#helixbreadcrumbsfromroutes)
   - [HELIX_BREADCRUMB](#helix-breadcrumb)
5. [Layout Store](#layout-store)
6. [Auth Pages](#auth-pages)
   - [HelixLogin](#helixlogin)
   - [HelixError](#helixerror)
   - [HelixAccess](#helixaccess)
   - [authRoutes](#authroutes)
7. [Other Pages](#other-pages)
   - [HelixEmpty](#helixempty)
   - [HelixNotfound](#helixnotfound)
8. [Landing Page Components](#landing-page-components)
   - [HelixLanding](#helixlanding)
   - [HelixTopbarWidget](#helixtopbarwidget)
   - [HelixHeroWidget](#helixherowidget)
   - [HelixFeaturesWidget](#helixfeatureswidget)
   - [HelixHighlightsWidget](#helixhighlightswidget)
   - [HelixPricingWidget](#helixpricingwidget)
   - [HelixFooterWidget](#helixfooterwidget)
9. [UI Components](#ui-components)
   - [HelixBadge](#helixbadge)
   - [HelixEnvironmentBadge](#helixenviromentbadge)
   - [HelixPageHeader](#helixpageheader)
   - [HelixStatCard](#helixstatcard)
   - [HelixEmptyState](#helixemptystate)
10. [Form Infrastructure](#form-infrastructure)
    - [HelixFormField](#helixformfield)
    - [HelixSelect](#helixselect)
11. [Interfaces](#interfaces)
    - [HelixRouteMenuItem](#helixroutemenuitem)

---

## Installation

```bash
npm install @gravionlabs/helix-shell
```

Peer dependencies: `@angular/core >=22`, `@angular/router >=22`, `@ngrx/signals >=21`,
`@gravionlabs/helix-ui >=0.1.0` (and its own peers, `@angular/cdk` and `@angular/forms`), `primeicons >=7`.

The shell draws its buttons, fields, breadcrumb and tooltips with [`@gravionlabs/helix-ui`](HELIX-UI.md), so the
app loads its styles and tokens next to the shell styles:

```css
@import "@gravionlabs/helix-ui/styles.css";
@import "@gravionlabs/helix-ui/tokens.css";
```

The shell templates draw their icons with PrimeIcons classes (`pi pi-*`: the menu toggle, the topbar actions, the
nav rail, the select chevron), and the shell stylesheet does not bundle the icon font. The app loads it once,
in its stylesheet or in the `styles` array of `angular.json`:

```css
@import "primeicons/primeicons.css";
```

```json
"styles": ["node_modules/primeicons/primeicons.css", "src/styles.css"]
```

The shell stylesheet sets no rules on `html` and `body`. The Helix page look (14 px root font size, body font,
text colour and ground background) is opt-in:

```css
@import "@gravionlabs/helix-shell/styles.css";
/* optional: html/body rules of the Helix page look */
@import "@gravionlabs/helix-shell/globals.css";
```

**Breaking change:** earlier versions of `styles.css` contained these rules. An app that relied on them must
now load `@gravionlabs/helix-shell/globals.css` after `styles.css`; apps that did not want them need nothing.
`styles.css` still reads `[class*="app-dark"]` or `[data-theme="dark"]` for dark mode, see
[Theming](THEMING.md#dark-mode).

Dark mode, the primary colour, the surface and the density are switched by the theme service of helix-ui, which the layout
store and the configurator use. Provide it once in the application config:

```ts
// app.config.ts
import { provideHxTheme } from '@gravionlabs/helix-ui';

export const appConfig: ApplicationConfig = {
  providers: [provideHxTheme({ storageKey: 'my-app-theme', viewTransition: true })],
};
```

Without `provideHxTheme` the service still works with its defaults (light or the system setting, nothing
remembered); the options are described in [Theming](HELIX-UI.md#theming). The configurator offers the preset
(`helix`, `vitepress`, `compact`, and those of the app; see [Theming](THEMING.md#presets)), the primary colours,
the density and surfaces of that service and the menu mode.

---

## Quick Start

```ts
// app.component.ts
import { Component } from '@angular/core';
import { HelixAppLayout, type HelixRouteMenuItem } from '@gravionlabs/helix-shell';

const MENU: HelixRouteMenuItem[] = [
  { label: 'Dashboard', icon: 'pi pi-home', routerLink: ['/dashboard'] },
  { label: 'Settings', icon: 'pi pi-cog', routerLink: ['/settings'] },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HelixAppLayout],
  template: `<helix-app-layout appTitle="My App" [menu]="menu" />`,
})
export class AppComponent {
  menu = MENU;
}
```

---

## Layout Components

### Inset layout (frame and panels)

The shell is laid out as a **frame** with **inset panels**. There is exactly one layout; there is no option to switch it.

- **Frame.** One ground (`--helix-surface-chrome`) sits behind everything. The status bar lies flat on it, without background or hairline, and the frame itself never scrolls.
- **Inset panels.** The nav rail and the content panel (`.layout-panel`) are panels with a 1px `--h-content-border-color` border, a `--helix-panel-radius` radius and `--helix-panel-gap` of space to each other and to the window edge.
- **Page header.** The page header ([`HelixTopbar`](#helixtopbar): breadcrumb trail or page title, plus the configurable [topbar actions](#topbar-actions)) is the head of the content panel, separated from the content by one divider. `.layout-main` below it scrolls inside the panel. The gap from the page header down to the content equals the gap from the nav rail across to the content: `--helix-panel-gap` + the 1px panel border + `--helix-layout-gap` (26px comfortable), so both scale together in compact density.
- **Global actions** (search, dark mode, configurator, alerts, custom actions) live in the page header, configured by `topbarActions` (see [topbar actions](#topbar-actions)). The footer of the nav rail holds only the **collapse toggle**.
- **Below 992px** the content panel goes edge to edge (no gap, radius or border) and the nav rail is an overlay drawer opened by the menu toggle in the page header.

![The demo shell in the light theme: frame ground, inset nav rail and content panel with the page header, flat status bar](/screenshots/inset-shell-light.png)

![The demo shell in the dark theme](/screenshots/inset-shell-dark.png)

Moving an existing app from the previous shell: see the [inset shell migration notes](MIGRATION-inset-shell.md).

#### Layout tokens

Declared on `:root` in `projects/shell/styles-src.css`; override them in the app stylesheet.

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

### HelixAppLayout

**Selector:** `<helix-app-layout>`  
**File:** `projects/shell/src/lib/layout/components/app-layout/app-layout.ts`

Top-level shell that composes the nav rail, the content panel (page header plus router outlet) and the status bar into a full application layout. Forwards `appTitle` to `HelixTopbar` and `HelixNavRail`. See the [inset layout](#inset-layout-frame-and-panels) for the frame/panel model.

#### Inputs

| Name                | Type                        | Default         | Description                                                                                                                                                                                      |
| ------------------- | --------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `appTitle`          | `string`                    | `'Helix'`       | Application title forwarded to `HelixTopbar`                                                                                                                                                     |
| `menu`              | `HelixRouteMenuItem[]`      | `[]`            | Navigation menu model. Overrides route data when provided                                                                                                                                        |
| `pageTitle`         | `string`                    | route title     | Title of the page header where there is no breadcrumb trail. Defaults to the title of the deepest route that has a title (`title` or `data['title']`), then the last breadcrumb, then `appTitle` |
| `topbarActions`     | `HelixTopbarActionConfig[]` | default toolbar | Actions of the page header with their zone. Without input the [default toolbar](#topbar-actions) renders; `[]` renders no actions                                                                |
| `alerts`            | `AlertItem[]`               | `[]`            | Items of the `alerts` action; the default toolbar shows alerts when there are any                                                                                                                |
| `searchPlaceholder` | `string`                    | `'Search'`      | Placeholder of the `search` action                                                                                                                                                               |
| `brandIcon`         | `string`                    | —               | Nav-rail brand icon: inline SVG (`<svg>…</svg>`) or URL to an SVG file. Falls back to the default helix icon                                                                                     |
| `navStyle`          | `'sections' \| 'tree'`      | `'sections'`    | How `menu` maps onto the rail: top-level items with children as always-open section headings (`'sections'`), or as expandable folders (`'tree'`). See [`helixNavGroupsFromMenu`](#helixnavgroup) |
| `navGroups`         | `HelixNavGroup[]`           | —               | Explicit nav groups; win over the mapped `menu`                                                                                                                                                  |

#### Outputs

| Name     | Type     | Description                                 |
| -------- | -------- | ------------------------------------------- |
| `search` | `string` | Text of the `search` action, on every input |

#### Content slots

| Selector           | Description                                                                     |
| ------------------ | ------------------------------------------------------------------------------- |
| `[hxStatusBarEnd]` | Projected at the right end of the status bar. See [status bar](#helixstatusbar) |

The `[helixTopbarEnd]` slot is removed. Put such controls into `topbarActions` as custom template actions ([migration](MIGRATION-inset-shell.md#topbar-actions-223)).

#### Example

```html
<helix-app-layout
  appTitle="Gravion Portal"
  [menu]="myMenu"
  [topbarActions]="myActions"
  brandIcon="/assets/logo.svg"
>
  <button hxStatusBarEnd type="button">Reload</button>
</helix-app-layout>
```

---

### HelixTopbar

**Selector:** `<helix-topbar>`  
**File:** `projects/shell/src/lib/layout/components/topbar/topbar.ts`

Page header: the head of the content panel (`.layout-panel` of `HelixAppLayout`), 48px (`--helix-topbar-height`) with one divider below it. It is not a bar across the window. A three-column grid: `start` holds the menu toggle and the breadcrumb trail (or the page title where there is no trail), `center` and `end` hold the [topbar actions](#topbar-actions).

#### Inputs

| Name                | Type                        | Default                 | Description                                                                                                                                           |
| ------------------- | --------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `appTitle`          | `string`                    | `'Helix'`               | Last-resort title, so the start of the header is never empty                                                                                          |
| `breadcrumbs`       | `HxMenuItem[]`              | Derived from route data | Breadcrumb trail. Falls back to route `data['breadcrumb']` resolution. A trail of two or more items replaces the page title                           |
| `pageTitle`         | `string`                    | route title             | Page title shown without a trail. Default: `title` / `data['title']` of the deepest route that has a title, else the last breadcrumb, else `appTitle` |
| `actions`           | `HelixTopbarActionConfig[]` | default toolbar         | Action list, see [topbar actions](#topbar-actions)                                                                                                    |
| `alerts`            | `AlertItem[]`               | `[]`                    | Items of the `alerts` action                                                                                                                          |
| `searchPlaceholder` | `string`                    | `'Search'`              | Placeholder of the `search` action                                                                                                                    |

Output `search` emits the text of the `search` action.

#### Topbar actions

One list configures all global actions. Each entry is a `HelixTopbarActionConfig`:

- `action`: `'search'`, `'darkMode'`, `'configurator'`, `'alerts'`, or a custom action `{ id: string; template: TemplateRef }` rendered from a template.
- `position`: `'start'`, `'center'` or `'end'` (default `'end'`). `start` follows the toggle and the breadcrumb or title.
- `order`: sort key within a position (default `0`); equal values keep list order.
- `hidden`: skips the entry.

**Defaults.** Without input the header shows `HELIX_DEFAULT_TOPBAR_ACTIONS`: `search` in `center`, `darkMode` and `configurator` in `end`, and `alerts` in `end` only when `alerts` has items. `[]` renders no actions (and no center or end zone). An explicit list is used as given; an explicit `alerts` entry always renders.

**Changing single entries.** `defineTopbarActions(defaults, overrides)` returns a copy of `defaults` where each override replaces the fields it sets on the entry with the same action id (built-in id or custom `id`); an override without a match is appended.

```ts
protected actions = defineTopbarActions(HELIX_DEFAULT_TOPBAR_ACTIONS, [
  { action: 'configurator', hidden: true },
  { action: { id: 'help', template: this.helpTpl() }, position: 'end', order: 5 },
]);
```

```html
<ng-template #help><button type="button" aria-label="Help">?</button></ng-template>
<helix-app-layout [topbarActions]="actions" />
```

The menu toggle (mobile) and the breadcrumb trail or page title are fixed in `start`; they are not configurable actions.

**Narrow screens.** Up to 991px the `center` zone is dropped and its actions render in the `end` zone, sorted together with the `end` actions by `order`. The header keeps its fixed height; zones never wrap.

**Breaking (22.3; [migration notes](MIGRATION-inset-shell.md#topbar-actions-223)):** `topbarItems` and the ellipsis-menu shape of `topbarActions` (`HelixTopbarAction`, `HelixTopbarItem`) are gone, the nav rail no longer takes `items` / `menuActions` / `menuLabel`, and the `[helixTopbarEnd]` slot is removed.

#### Menu toggle

The toggle stays in the header start. In `static` menu mode it is mobile-only (hidden above 991px, where the rail has its own collapse toggle); below 992px, or in `overlay` mode, it opens the rail. The header is not part of the content that goes `inert` while the mobile menu is open.

#### Example

```html
<helix-topbar appTitle="My App" pageTitle="Reports" [actions]="actions" />
```

---

### HelixStatusBar

**Selector:** `<helix-status-bar>`  
**File:** `projects/shell/src/lib/layout/components/status-bar/status-bar.ts`

Flat status bar (28 px, 12 px text) on the frame ground at the bottom of the application layout: no background or hairline of its own, aligned to the panels' outer edges. Displays brand, environment badge, note, and version labels. The `neutral` tone is transparent; any other `tone` fills the bar with a colour that keeps white text at AA contrast.

#### Inputs

| Name          | Type                                                      | Default                                  | Description                                                                                                                                      |
| ------------- | --------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `brand`       | `string`                                                  | `''`                                     | Brand name displayed on the left                                                                                                                 |
| `environment` | `Environment \| CustomEnvironment \| string \| undefined` | `undefined`                              | `'development'`, `'testing'`, `'staging'`, `'production'` or a custom `{ label, severity }`. Unknown strings render as "Unknown"                 |
| `note`        | `string \| TemplateRef<unknown> \| undefined`             | `undefined`                              | Optional note: plain text (e.g. "Build #1234") or a template for rich content such as a link. Links inherit the bar color and underline on hover |
| `versions`    | `HelixStatusBarVersion[]`                                 | `[]`                                     | Version labels displayed on the right: `{ label: string, value: string }`                                                                        |
| `tone`        | `HelixStatusBarTone`                                      | `'neutral'`                              | Tone: `'staging'` (amber), `'production'` (dark), `'success'` (green), `'danger'` (red) fill the bar; `'neutral'` (default) is flat on the frame |
| `height`      | `string`                                                  | `'var(--helix-status-bar-height, 28px)'` | Bar height                                                                                                                                       |

#### Content slots

| Selector           | Description                                                                  |
| ------------------ | ---------------------------------------------------------------------------- |
| `[hxStatusBarEnd]` | Projected at the right end of the bar, after the versions. Hidden when empty |

#### Example

```html
<helix-status-bar
  brand="MyApp"
  environment="staging"
  [note]="buildNote"
  tone="staging"
  [versions]="[
    { label: 'UI', value: '2.1.0' },
    { label: 'API', value: '3.0.1' },
  ]"
>
  <button hxStatusBarEnd type="button" (click)="reload()">Reload</button>
</helix-status-bar>

<ng-template #buildNote>
  <a href="https://ci.example.com/builds/456">Build #456</a>
</ng-template>
```

With `<helix-app-layout>`, pass the template through `statusBarNote` (`string | TemplateRef<unknown>`) and project the end control with the same `hxStatusBarEnd` attribute:

```html
<helix-app-layout statusBarBrand="MyApp" [statusBarNote]="buildNote">
  <button hxStatusBarEnd type="button">Reload</button>
</helix-app-layout>
```

#### Tones

| Tone         | Background         | Use case                 |
| ------------ | ------------------ | ------------------------ |
| `staging`    | Amber              | Staging / QA environment |
| `production` | Dark (surface-800) | Production environment   |
| `success`    | Green              | All-clear status         |
| `danger`     | Red                | Alert / error status     |
| `neutral`    | Gray               | Default / unknown        |

---

### HelixFooter

**Selector:** `<helix-footer>`  
**File:** `projects/shell/src/lib/layout/components/footer/footer.ts`

Application footer with optional multi-column link layout and a branded copyright line.

#### Inputs

| Name        | Type                  | Default                                  | Description                                                                                                |
| ----------- | --------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `brandName` | `string`              | `'SAKAI'`                                | Brand name shown in the copyright line                                                                     |
| `brandUrl`  | `string`              | `'https://gravionlabs.github.io/helix/'` | URL the brand name links to                                                                                |
| `columns`   | `HelixFooterColumn[]` | `[]`                                     | Optional link columns rendered side-by-side. Uses the same [`HelixFooterColumn`](#helixfootercolumn) model |

#### Content Slots

| Slot  | Selector          | Description                                     |
| ----- | ----------------- | ----------------------------------------------- |
| Start | `[gvFooterStart]` | Custom content rendered before the link columns |

#### Example

```html
<helix-footer
  brandName="Gravion"
  brandUrl="https://gravion.io"
  [columns]="footerColumns">
  <span gvFooterStart>© 2024 Gravion GmbH</span>
</helix-footer>
```

```ts
footerColumns: HelixFooterColumn[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', url: '/features' },
      { label: 'Pricing',  url: '/pricing' },
    ],
  },
];
```

---

### HelixNavRail

**Selector:** `<helix-nav-rail>`  
**File:** `projects/shell/src/lib/layout/components/nav-rail/nav-rail.ts`

Branded side-navigation rail: gradient surface (theme-aware — "Harbor Tint" light
/ a neutral dark gradient that aliases the app's own dark-mode surface tokens
(`--surface-card`/`--surface-ground`), so the rail matches the panels and body
around it instead of an invented hue), a pill active state with a teal accent
bar, expandable submenus, and collapse-to-icons. Wired into `HelixAppLayout` in
place of a
sidebar/menu pair. Items reuse `HelixRouteMenuItem` (the same shape
consumed by `helixMenuLinksFrom`/`helixRoutesFrom`) — route-driven active state
and breadcrumbs keep working unchanged.

Expandable items (any item with children that is not lifted into a section — every top-level
folder in `navStyle="tree"`, deeper levels in `'sections'`) render as a clickable row with a
chevron (right when closed, down when open) and a subtle indent guide for the children.
Several items can be open at once (`LayoutStore.expandedKeys()`); the group holding the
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
(`helixNavGroupsFromMenu` copies it from the top-level item) becomes a single icon, and any
expandable item opens its children in a flyout on hover and on keyboard focus (also `Enter`,
`Space` or `ArrowRight`); `Escape`, leaving the item, or navigating closes it, and it is
kept inside the viewport. Sections without an icon list their items directly.

The rail's brand icon is customizable via the `brandIcon` input — pass an inline SVG
(`<svg>…</svg>`) or a URL to an SVG file. Falls back to the default helix icon when
not provided. The app title (`appTitle`) renders alongside regardless.

#### Inputs

| Name        | Type              | Default   | Description                                                                                                           |
| ----------- | ----------------- | --------- | --------------------------------------------------------------------------------------------------------------------- |
| `model`     | `HelixNavGroup[]` | `[]`      | Grouped navigation model — each group has an optional uppercase `section` label and a `HelixRouteMenuItem[]` of items |
| `appTitle`  | `string`          | `'Helix'` | Application title shown in the brand area. Hidden when nav is collapsed                                               |
| `brandIcon` | `string`          | —         | Brand icon: inline SVG (`<svg>…</svg>`) or URL to an SVG file. Falls back to the default hardcoded icon               |

#### `HelixNavGroup`

```ts
interface HelixNavGroup {
  section?: string;             // uppercase group label; omit for an unlabeled group
  items: HelixRouteMenuItem[];
}
```

Use `helixNavGroupsFromMenu(items: HelixRouteMenuItem[], style: 'sections' | 'tree' = 'sections'): HelixNavGroup[]`
to adapt an existing flat `HelixRouteMenuItem[]` tree (as used by `HelixAppLayout`'s `menu`
input) into the shape `HelixNavRail` expects:

- **`'sections'`** (default) — every top-level item with children becomes an uppercase
  section heading (its icon is not shown) with its children listed directly beneath it,
  always visible. Consecutive top-level items without children form one unlabeled group.
  Deeper levels (a child that itself has children) still expand inline.
- **`'tree'`** — the whole list is one unlabeled group, so each top-level item with
  children renders as an expandable folder.

> **Changed default:** menus with nested items used to render as collapsed folders. Pass
> `navStyle="tree"` to keep that look.

Construct `HelixNavGroup[]` by hand (and pass it as `navGroups`) for full control.

#### Example

```ts
import { helixNavGroupsFromMenu, type HelixRouteMenuItem } from '@gravionlabs/helix-shell';

const menu: HelixRouteMenuItem[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: 'pi pi-fw pi-home', routerLink: ['/'] },
      { label: 'Analytics', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/analytics'] },
    ],
  },
];

const navGroups = helixNavGroupsFromMenu(menu); // 'sections': OVERVIEW → Dashboard, Analytics
const treeGroups = helixNavGroupsFromMenu(menu, 'tree'); // Overview folder
```

```html
<helix-app-layout [menu]="menu" navStyle="sections" brandIcon="/assets/logo.svg" />
```

---

### Internal Layout Components

The following components are exported for completeness but have **no public inputs**
beyond what's listed here. They are orchestrated internally by `HelixAppLayout`.

| Component                   | Selector                        | Purpose                                        |
| --------------------------- | ------------------------------- | ---------------------------------------------- |
| `HelixNavRailItem`          | `[helix-nav-rail-item]`         | Recursive item renderer used by `HelixNavRail` |
| `HelixConfigurator`         | `<helix-configurator>`          | Theme/layout configuration panel               |
| `HelixFloatingConfigurator` | `<helix-floating-configurator>` | Floating toggle button for the configurator    |

---

### Topbar action components

The built-in [topbar actions](#topbar-actions) are standalone components. `HelixTopbar` renders the first four
for the action ids `search`, `darkMode`, `configurator` and `alerts`; an app normally configures them through
`topbarActions` and does not place them itself. They are exported so that a custom page header, or a custom
template action, can reuse them.

| Component                 | Selector                      | Action id      | Inputs                                            | Outputs          |
| ------------------------- | ----------------------------- | -------------- | ------------------------------------------------- | ---------------- |
| `HelixSearchAction`       | `<helix-search-action>`       | `search`       | `placeholder` (`'Search'`), `label` (`'Search'`)  | `search: string` |
| `HelixDarkModeAction`     | `<helix-dark-mode-action>`    | `darkMode`     | —                                                 | —                |
| `HelixConfiguratorAction` | `<helix-configurator-action>` | `configurator` | `label` (`'Configure theme'`)                     | —                |
| `HelixAlertAction`        | `<helix-alert-action>`        | `alerts`       | `count: number` (required), `alerts: AlertItem[]` | —                |
| `HelixMobileMenuAction`   | `<helix-mobile-menu-action>`  | —              | `label` (`'More actions'`)                        | —                |

- **`HelixSearchAction`**: a `type="search"` field (`hx-input` of helix-ui) that fills the free width of its zone.
  `label` is its `aria-label`; `search` emits the typed text on every input.
- **`HelixDarkModeAction`**: an icon button that calls `toggleDarkMode()` of the [layout store](#layout-store) and
  shows `pi-sun` in the light theme and `pi-moon` in the dark theme.
- **`HelixConfiguratorAction`**: an icon button (`pi-palette`, `aria-label` from `label`) that opens and closes the
  `HelixConfigurator` panel next to it; a click outside closes it, and so does Escape while the focus is on the
  button (not from inside the panel).
- **`HelixAlertAction`**: a bell button with the `count` as a badge (hidden at `0`). A click opens a list of the
  `alerts`, each a link to its `route`, coloured by `severity` (`'warn'`, `'error'`, `'success'`); leaving the
  button closes it.
- **`HelixMobileMenuAction`**: an ellipsis icon button (`pi-ellipsis-v`, `aria-label` from `label`). `HelixTopbar`
  does not render it; it draws the trigger only, has no panel of its own and no output, so a click opens nothing.
  An app that uses it listens to `(click)` on the element and opens its own menu.

`AlertItem`:

```ts
interface AlertItem {
  id: string;
  label: string;
  severity: string;
  route?: string;
}
```

#### Example

A custom page header that reuses all five actions. `HelixMobileMenuAction` opens nothing by itself, so the
header toggles its own menu on `(click)`:

```ts
import { Component, signal } from '@angular/core';
import {
  type AlertItem,
  HelixAlertAction,
  HelixConfiguratorAction,
  HelixDarkModeAction,
  HelixMobileMenuAction,
  HelixSearchAction,
} from '@gravionlabs/helix-shell';

@Component({
  selector: 'app-header',
  imports: [
    HelixSearchAction,
    HelixDarkModeAction,
    HelixConfiguratorAction,
    HelixAlertAction,
    HelixMobileMenuAction,
  ],
  template: `
    <header class="app-header">
      <helix-search-action placeholder="Search orders" (search)="query.set($event)" />
      <helix-dark-mode-action />
      <helix-configurator-action label="Theme settings" />
      <helix-alert-action [count]="alerts.length" [alerts]="alerts" />
      <helix-mobile-menu-action label="More" (click)="menuOpen.set(!menuOpen())" />
    </header>
    @if (menuOpen()) {
      <nav class="app-header-menu">…</nav>
    }
  `,
})
export class AppHeader {
  protected readonly query = signal('');
  protected readonly menuOpen = signal(false);
  protected readonly alerts: AlertItem[] = [
    { id: 'disk', label: 'Disk almost full', severity: 'warn', route: '/admin/storage' },
  ];
}
```

---

## Routing Utilities

Built-in helpers for deriving Angular routes, menu link models, and breadcrumbs from a single `HelixRouteMenuItem[]` tree — keeping route configuration and navigation menus in sync.

### helixRoutesFrom

**File:** `projects/shell/src/lib/layout/route-menu.model.ts`

Converts a `HelixRouteMenuItem` tree into Angular `Routes` for use with the Router.

```ts
import { helixRoutesFrom, type HelixRouteMenuItem } from '@gravionlabs/helix-shell';

const menu: HelixRouteMenuItem[] = [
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

export const appRoutes: Routes = helixRoutesFrom(menu);
```

Behaviour:

- Items with `path` + `component` or `loadChildren` generate a route entry.
- Items without `path` (visual-only section headers) are skipped, but their children are still recursed.
- The `breadcrumb` value is injected into `route.data['breadcrumb']`.
- Nested `items` under a routable item become child routes.
- Route guards (`canActivate`) and lazy loading (`loadChildren`) are carried through.

**Returns:** `Routes`

---

### helixMenuLinksFrom

**File:** `projects/shell/src/lib/layout/route-menu.model.ts`

Recursively copies a `HelixRouteMenuItem[]` tree and auto-populates `routerLink` from each item's `path`, relative to a `basePath`.

```ts
import { helixMenuLinksFrom, type HelixRouteMenuItem } from '@gravionlabs/helix-shell';

const menu: HelixRouteMenuItem[] = [
  { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', path: 'formlayout' },
  { label: 'Input',       icon: 'pi pi-fw pi-check-square', path: 'input' },
];

const links = helixMenuLinksFrom(menu, '/uikit');
// → routerLink: ['/uikit/formlayout'], routerLink: ['/uikit/input']
```

**Parameters:**

| Param      | Type                   | Description               |
| ---------- | ---------------------- | ------------------------- |
| `items`    | `HelixRouteMenuItem[]` | Source menu items         |
| `basePath` | `string`               | Absolute base path prefix |

**Returns:** `HelixRouteMenuItem[]`

---

### helixBreadcrumbsFromRoutes

**File:** `projects/shell/src/lib/layout/breadcrumb-utils.ts`

Builds a breadcrumb trail from the current Angular `ActivatedRoute` tree. Reads the `breadcrumb` key from each route's `data` and accumulates URL segments.

```ts
import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { helixBreadcrumbsFromRoutes } from '@gravionlabs/helix-shell';

const route = inject(ActivatedRoute);
const crumbs = helixBreadcrumbsFromRoutes(route);
```

Where `breadcrumb` can be a static string or a function:

```ts
{
  path: 'users/:id',
  data: { breadcrumb: (snapshot) => `User #${snapshot.params['id']}` },
}
```

**Returns:** `HxMenuItem[]`

---

### HELIX_BREADCRUMB

**File:** `projects/shell/src/lib/layout/breadcrumb.model.ts`

An `InjectionToken<HelixBreadcrumb[]>` for a static breadcrumb trail. Without a provider it resolves to `[]`.
The shell components do not read it: `HelixTopbar` takes its trail from the `breadcrumbs` input or the route
data (see [`helixBreadcrumbsFromRoutes`](#helixbreadcrumbsfromroutes)). An app provides the token and injects it
in its own components.

```ts
interface HelixBreadcrumb {
  label: string;
  route?: string;
}
```

```ts
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HELIX_BREADCRUMB, type HelixBreadcrumb } from '@gravionlabs/helix-shell';

const ADMIN_TRAIL: HelixBreadcrumb[] = [{ label: 'Admin', route: '/admin' }, { label: 'Users' }];

@Component({
  selector: 'app-users',
  imports: [RouterLink],
  providers: [{ provide: HELIX_BREADCRUMB, useValue: ADMIN_TRAIL }],
  template: `
    @for (crumb of trail; track crumb.label) {
      <a [routerLink]="crumb.route">{{ crumb.label }}</a>
    }
  `,
})
export class AppUsers {
  protected readonly trail = inject(HELIX_BREADCRUMB);
}
```

---

## Layout Store

`LayoutStore` is an **NgRx Signal Store** that manages all layout UI state. It is **not** provided globally — you must add it to the providers of your layout component.

### State shape

| Property                    | Type                                          | Description                                                                                                             |
| --------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `menuVisible`               | `boolean`                                     | Whether the menu is shown                                                                                               |
| `staticMenuDesktopInactive` | `boolean`                                     | Legacy "hide the rail completely" flag. Still honoured by `HelixAppLayout`, but no longer reachable from the default UI |
| `sidebarCollapsed`          | `boolean`                                     | Desktop rail collapsed to icons; persisted in `localStorage` (`helix.nav-rail.collapsed`)                               |
| `overlayMenuActive`         | `boolean`                                     | Overlay menu open state                                                                                                 |
| `profileSidebarVisible`     | `boolean`                                     | Profile sidebar open state                                                                                              |
| `configSidebarVisible`      | `boolean`                                     | Config sidebar open state                                                                                               |
| `staticMenuMobileActive`    | `boolean`                                     | Static menu expanded on mobile                                                                                          |
| `menuHoverActive`           | `boolean`                                     | Menu hover state (slim mode)                                                                                            |
| `darkTheme()`               | `boolean`                                     | Dark mode: the value of `HxTheme.dark()` (read-only here)                                                               |
| `primary()`, `surface()`    | `HxPrimaryColor \| null`, `HxSurface \| null` | The chosen colours: the values of `HxTheme`                                                                             |
| `menuMode`                  | `'static' \| 'overlay'`                       | Menu mode                                                                                                               |

### Setup

```ts
import { LayoutStore } from '@gravionlabs/helix-shell';

@Component({
  standalone: true,
  providers: [LayoutStore], // scoped to this component tree
  ...
})
export class MyLayoutComponent {
  private layoutStore = inject(LayoutStore);

  toggleDark() {
    this.layoutStore.toggleDarkMode(); // switches HxTheme; the class on <html> follows
  }
}
```

---

## Auth Pages

### HelixLogin

**Selector:** `<helix-login>`  
**File:** `projects/shell/src/lib/pages/auth/login/login.ts`

Fully styled login page with email/password form. Emits credentials on submit; handles no server communication itself.

#### Inputs

| Name                  | Type     | Default                    | Description                                              |
| --------------------- | -------- | -------------------------- | -------------------------------------------------------- |
| `logoUrl`             | `string` | `''`                       | URL of the brand logo image. Empty string hides the logo |
| `logoAlt`             | `string` | `'Logo'`                   | Alt text for the logo image                              |
| `headline`            | `string` | `'Welcome back!'`          | Main heading text                                        |
| `subheadline`         | `string` | `'Sign in to continue'`    | Sub-heading below the headline                           |
| `emailPlaceholder`    | `string` | `'Email address'`          | Placeholder text for the email field                     |
| `passwordPlaceholder` | `string` | `'Password'`               | Placeholder text for the password field                  |
| `submitLabel`         | `string` | `'Sign In'`                | Label for the submit button                              |
| `forgotPasswordLabel` | `string` | `'Forgot password?'`       | Label for the forgot-password link                       |
| `forgotPasswordRoute` | `string` | `'/auth/forgot'`           | Router path for the forgot-password link                 |
| `registerLabel`       | `string` | `"Don't have an account?"` | Label for the register prompt                            |
| `registerRoute`       | `string` | `'/auth/register'`         | Router path for the registration link                    |

#### Outputs

| Name          | Payload                 | Description                                  |
| ------------- | ----------------------- | -------------------------------------------- |
| `loginSubmit` | `HelixLoginCredentials` | Emitted when the user submits the login form |

#### Example

```html
<helix-login
  logoUrl="/assets/logo.svg"
  headline="Sign in to Gravion"
  (loginSubmit)="onLogin($event)"
/>
```

```ts
onLogin(credentials: HelixLoginCredentials) {
  this.authService.login(credentials.email, credentials.password).subscribe(...);
}
```

---

### HelixError

**Selector:** `<helix-error>`

Generic error page (e.g. 500 Internal Server Error).

#### Inputs

| Name        | Type     | Default                  | Description                                |
| ----------- | -------- | ------------------------ | ------------------------------------------ |
| `title`     | `string` | `'Error'`                | Main error heading                         |
| `subtitle`  | `string` | `'Something went wrong'` | Supporting message below the title         |
| `homeLabel` | `string` | `'Go to Dashboard'`      | Label for the home navigation button       |
| `homeRoute` | `string` | `'/'`                    | Router path for the home navigation button |

#### Example

```html
<helix-error
  title="500 — Server Error"
  subtitle="Our team has been notified. Please try again later."
  homeRoute="/dashboard"
/>
```

---

### HelixAccess

**Selector:** `<helix-access>`

Access-denied / forbidden page (e.g. 403).

#### Inputs

| Name        | Type     | Default                                            | Description                                |
| ----------- | -------- | -------------------------------------------------- | ------------------------------------------ |
| `title`     | `string` | `'Access Denied'`                                  | Main heading                               |
| `subtitle`  | `string` | `'You do not have permission to access this page'` | Supporting message                         |
| `homeLabel` | `string` | `'Go to Dashboard'`                                | Label for the home navigation button       |
| `homeRoute` | `string` | `'/'`                                              | Router path for the home navigation button |

---

### authRoutes

Pre-configured lazy route definitions for all auth pages. Import into your router config to automatically register `/auth/login`, `/auth/error`, and `/auth/access`.

```ts
import { authRoutes } from '@gravionlabs/helix-shell';

export const appRoutes: Routes = [
  {
    path: 'auth',
    children: authRoutes,
  },
  { path: '**', redirectTo: 'auth/login' },
];
```

---

## Other Pages

### HelixEmpty

**Selector:** `<helix-empty>`  
**File:** `projects/shell/src/lib/pages/empty/empty.ts`

Blank page template with a title, optional subtitle, and a default content slot. Use as a starting point for new pages.

#### Inputs

| Name       | Type     | Default        | Description                                |
| ---------- | -------- | -------------- | ------------------------------------------ |
| `title`    | `string` | `'Empty Page'` | Page heading                               |
| `subtitle` | `string` | `''`           | Optional supporting text below the heading |

#### Content Slots

| Slot    | Selector | Description                                         |
| ------- | -------- | --------------------------------------------------- |
| Default | _(none)_ | Any projected content rendered inside the page body |

#### Example

```html
<helix-empty title="Reports" subtitle="No reports available yet.">
  <button hx-button type="button"><i class="pi pi-plus"></i> Create Report</button>
</helix-empty>
```

---

### HelixNotfound

**Selector:** `<helix-notfound>`

404 Not Found page with configurable suggestions list.

#### Inputs

| Name          | Type                        | Default                                          | Description                                |
| ------------- | --------------------------- | ------------------------------------------------ | ------------------------------------------ |
| `title`       | `string`                    | `'404 — Not Found'`                              | Main heading                               |
| `description` | `string`                    | `'The page you are looking for does not exist.'` | Description text                           |
| `homeLabel`   | `string`                    | `'Go to Dashboard'`                              | Label for the home navigation button       |
| `homeRoute`   | `string`                    | `'/'`                                            | Router path for the home navigation button |
| `suggestions` | `HelixNotfoundSuggestion[]` | Several default suggestions                      | List of quick-navigation suggestion links  |

#### Example

```html
<helix-notfound
  homeRoute="/dashboard"
  [suggestions]="[
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Settings',  route: '/settings' },
  ]"
/>
```

---

## Landing Page Components

Use these components to build a public marketing / landing page. The recommended composition is:

```html
<helix-landing>
  <helix-topbar-widget />
  <helix-hero-widget (buttonClick)="scrollToFeatures()" />
  <helix-features-widget />
  <helix-highlights-widget />
  <helix-pricing-widget (planSelect)="onPlanSelect($event)" />
  <helix-footer-widget />
</helix-landing>
```

---

### HelixLanding

**Selector:** `<helix-landing>`

Page wrapper / container for all landing widgets. Provides consistent max-width, spacing, and scroll-anchor support. No public inputs.

---

### HelixTopbarWidget

**Selector:** `<helix-topbar-widget>`

Marketing topbar with navigation links and login/register buttons.

#### Inputs

| Name            | Type             | Default                                    | Description                                           |
| --------------- | ---------------- | ------------------------------------------ | ----------------------------------------------------- |
| `navLinks`      | `HelixNavLink[]` | 4 links (home, features, pricing, contact) | Fragment-based anchor links for single-page scrolling |
| `loginLabel`    | `string`         | `'Login'`                                  | Label for the login button                            |
| `loginRoute`    | `string`         | `'/auth/login'`                            | Router path for the login button                      |
| `registerLabel` | `string`         | `'Register'`                               | Label for the register button                         |
| `registerRoute` | `string`         | `'/auth/login'`                            | Router path for the register button                   |

#### Example

```html
<helix-topbar-widget
  loginRoute="/auth/login"
  registerRoute="/auth/register"
  [navLinks]="[
    { label: 'Home',     fragment: 'hero' },
    { label: 'Features', fragment: 'features' },
    { label: 'Pricing',  fragment: 'pricing' },
  ]"
/>
```

---

### HelixHeroWidget

**Selector:** `<helix-hero-widget>`

Full-width hero section with a two-part headline, description, call-to-action button, and hero image.

#### Inputs

| Name            | Type     | Default             | Description                                      |
| --------------- | -------- | ------------------- | ------------------------------------------------ |
| `headlineLight` | `string` | _(library default)_ | Light-weight (thin font) portion of the headline |
| `headline`      | `string` | _(library default)_ | Bold portion of the headline                     |
| `description`   | `string` | _(library default)_ | Paragraph text below the headline                |
| `buttonLabel`   | `string` | `'Get Started'`     | Label for the CTA button                         |
| `imageUrl`      | `string` | _(library default)_ | URL of the hero image                            |
| `imageAlt`      | `string` | `'Hero Image'`      | Alt text for the hero image                      |

#### Outputs

| Name          | Payload | Description                            |
| ------------- | ------- | -------------------------------------- |
| `buttonClick` | `void`  | Emitted when the CTA button is clicked |

#### Example

```html
<helix-hero-widget
  headlineLight="Build faster with"
  headline="Gravion UI"
  description="The Angular component library that gets you to production in days."
  buttonLabel="Start for free"
  imageUrl="/assets/hero.png"
  (buttonClick)="router.navigate(['/auth/register'])"
/>
```

---

### HelixFeaturesWidget

**Selector:** `<helix-features-widget>`

Feature highlight grid with optional customer testimonial card.

#### Inputs

| Name              | Type                       | Default                 | Description                                     |
| ----------------- | -------------------------- | ----------------------- | ----------------------------------------------- |
| `sectionTitle`    | `string`                   | `'Marvelous Features'`  | Section heading                                 |
| `sectionSubtitle` | `string`                   | _(library default)_     | Section sub-heading                             |
| `features`        | `HelixFeature[]`           | 9 default feature cards | Array of feature cards to display in the grid   |
| `testimonial`     | `HelixTestimonial \| null` | _(library default)_     | Optional testimonial block. Pass `null` to hide |

#### Example

```html
<helix-features-widget
  sectionTitle="Why choose Gravion?"
  [features]="myFeatures"
  [testimonial]="myTestimonial"
/>
```

```ts
myFeatures: HelixFeature[] = [
  {
    icon: 'pi pi-bolt',
    iconBgClass: 'bg-yellow-200',
    iconColorClass: 'text-yellow-700',
    title: 'Blazing Fast',
    description: 'Optimized bundles and lazy loading out of the box.',
  },
];

myTestimonial: HelixTestimonial = {
  name: 'Jane Doe',
  company: 'Acme Corp',
  text: 'Gravion UI cut our delivery time in half.',
  logoUrl: '/assets/acme-logo.svg',
};
```

---

### HelixHighlightsWidget

**Selector:** `<helix-highlights-widget>`

Alternating image/text highlight blocks for showcasing key product capabilities.

#### Inputs

| Name              | Type               | Default                    | Description                                  |
| ----------------- | ------------------ | -------------------------- | -------------------------------------------- |
| `sectionTitle`    | `string`           | `'Powerful Everywhere'`    | Section heading                              |
| `sectionSubtitle` | `string`           | _(library default)_        | Section sub-heading                          |
| `highlights`      | `HelixHighlight[]` | 2 default highlight blocks | Array of highlight items with image and text |

#### Example

```html
<helix-highlights-widget
  sectionTitle="Works on every device"
  [highlights]="myHighlights"
/>
```

```ts
myHighlights: HelixHighlight[] = [
  {
    icon: 'pi pi-desktop',
    iconBgClass: 'bg-blue-100',
    iconColorClass: 'text-blue-600',
    title: 'Desktop First',
    description: 'Optimised layouts for productivity on large screens.',
    imageUrl: '/assets/desktop-preview.png',
    imageAlt: 'Desktop screenshot',
    imageBgClass: 'bg-blue-50',
    imageAlign: 'right',
  },
];
```

---

### HelixPricingWidget

**Selector:** `<helix-pricing-widget>`

Pricing plan cards section with click-to-select interaction.

#### Inputs

| Name              | Type                 | Default                               | Description                 |
| ----------------- | -------------------- | ------------------------------------- | --------------------------- |
| `sectionTitle`    | `string`             | `'Matchless Pricing'`                 | Section heading             |
| `sectionSubtitle` | `string`             | _(library default)_                   | Section sub-heading         |
| `plans`           | `HelixPricingPlan[]` | 3 plans (Free / Startup / Enterprise) | Array of pricing plan cards |

#### Outputs

| Name         | Payload            | Description                                  |
| ------------ | ------------------ | -------------------------------------------- |
| `planSelect` | `HelixPricingPlan` | Emitted when a card or its button is clicked |

#### Example

```html
<helix-pricing-widget
  [plans]="pricingPlans"
  (planSelect)="onPlanSelected($event)"
/>
```

```ts
pricingPlans: HelixPricingPlan[] = [
  {
    title: 'Free',
    price: '$0',
    pricePeriod: '/ month',
    imageUrl: '/assets/plan-free.svg',
    imageAlt: 'Free plan',
    buttonLabel: 'Get started',
    features: ['5 projects', '1 GB storage', 'Community support'],
  },
  {
    title: 'Pro',
    price: '$29',
    pricePeriod: '/ month',
    imageUrl: '/assets/plan-pro.svg',
    imageAlt: 'Pro plan',
    buttonLabel: 'Start free trial',
    features: ['Unlimited projects', '50 GB storage', 'Priority support'],
  },
];

onPlanSelected(plan: HelixPricingPlan) {
  this.router.navigate(['/checkout'], { queryParams: { plan: plan.title } });
}
```

---

### HelixFooterWidget

**Selector:** `<helix-footer-widget>`

Landing page footer with brand link and multi-column link groups. Uses the same [`HelixFooterColumn`](#helixfootercolumn) model as `HelixFooter`.

#### Inputs

| Name        | Type                  | Default              | Description                                                           |
| ----------- | --------------------- | -------------------- | --------------------------------------------------------------------- |
| `brandName` | `string`              | `'SAKAI'`            | Brand name displayed in the footer                                    |
| `homeRoute` | `string`              | `'/'`                | Router path the brand name links to                                   |
| `columns`   | `HelixFooterColumn[]` | _(library defaults)_ | Link columns. Shares the `HelixFooterColumn` model with `HelixFooter` |

---

## UI Components

### HelixBadge

**Selector:** `<helix-badge>`  
**File:** `projects/shell/src/lib/ui/badge/badge.ts`

Small inline badge with color-coded severity and optional icon / label.

#### Inputs

| Name       | Type            | Default | Description                                        |
| ---------- | --------------- | ------- | -------------------------------------------------- |
| `severity` | `BadgeSeverity` | —       | `'info'` \| `'warn'` \| `'error'` \| `'success'`   |
| `label`    | `string`        | —       | Text label inside the badge                        |
| `icon`     | `string`        | —       | PrimeIcons class (`pi pi-*`), e.g. `'pi pi-check'` |
| `size`     | `'sm' \| 'md'`  | `'md'`  | Badge size variant                                 |

#### Example

```html
<helix-badge severity="success" icon="pi pi-check" label="Verified" />
<helix-badge severity="warn" label="Pending" size="sm" />
```

---

### HelixEnvironmentBadge

**Selector:** `<helix-environment-badge>`  
**File:** `projects/shell/src/lib/ui/badge/environment-badge.ts`

Convenience wrapper around `HelixBadge` that maps a named environment to a fixed severity, icon, and label.

#### Inputs

| Name          | Type                               | Default | Description                                                                                                                                 |
| ------------- | ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `environment` | `Environment \| CustomEnvironment` | —       | `'development'` \| `'testing'` \| `'staging'` \| `'production'`, or `{ label: string; severity: 'info' \| 'warn' \| 'error' \| 'success' }` |

#### Mapped appearance

| Environment           | Severity       | Icon             | Label                                  |
| --------------------- | -------------- | ---------------- | -------------------------------------- |
| `development`         | success        | `pi pi-code`     | Development                            |
| `testing`             | info           | `pi pi-flask`    | Testing                                |
| `staging`             | warn           | `pi pi-layers`   | Staging                                |
| `production`          | error          | `pi pi-verified` | Production                             |
| _unknown_             | info           | `pi pi-question` | Unknown                                |
| `{ label, severity }` | given severity | none             | given label (also the accessible name) |

#### Example

```html
<helix-environment-badge environment="staging" />
<helix-environment-badge [environment]="envName" />
<helix-environment-badge [environment]="{ label: 'Canary', severity: 'warn' }" />
```

### HelixPageHeader

**Selector:** `<helix-page-header>`  
**File:** `projects/shell/src/lib/ui/page-header/page-header.ts`

The header of a page: an optional breadcrumb, the title (an `h1` by default) with a subtitle, and the page's actions on the end edge. The actions are projected with the `helixPageActions` attribute and wrap under the title on narrow screens.

#### Inputs

| Name           | Type                 | Default      | Description                                                                                  |
| -------------- | -------------------- | ------------ | -------------------------------------------------------------------------------------------- |
| `title`        | `string`             | — (required) | The page title                                                                               |
| `subtitle`     | `string`             | —            | One line under the title                                                                     |
| `breadcrumb`   | `HxBreadcrumbItem[]` | —            | The trail above the title (rendered with `hx-breadcrumb`); its last item is the current page |
| `home`         | `HxBreadcrumbItem`   | —            | The first item of the breadcrumb, usually a home icon                                        |
| `headingLevel` | `1–6`                | `1`          | The heading element of the title                                                             |

#### Example

```html
<helix-page-header title="Invoices" subtitle="Open and paid invoices" [breadcrumb]="crumbs" [home]="{ icon: 'pi pi-home', routerLink: '/' }">
  <button helixPageActions hx-button type="button" variant="outlined">Export</button>
  <button helixPageActions hx-button type="button">New invoice</button>
</helix-page-header>
```

### HelixStatCard

**Selector:** `<helix-stat-card>`  
**File:** `projects/shell/src/lib/ui/stat-card/stat-card.ts`

A dashboard figure on an `hx-card`: a label, the value, an icon in a tinted box, and a trend whose direction is shown by an arrow and colour and read out as "up", "down" or "flat" by screen readers. Extra content is projected below the trend.

#### Inputs

| Name          | Type                                                     | Default      | Description                                                           |
| ------------- | -------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| `label`       | `string`                                                 | — (required) | What the figure is; also the accessible name of the card              |
| `value`       | `string \| number`                                       | — (required) | The figure; a number is formatted with `format`                       |
| `format`      | `Intl.NumberFormatOptions`                               | —            | e.g. `{ style: 'currency', currency: 'EUR' }`                         |
| `locale`      | `string`                                                 | browser      | Locale of the number formats                                          |
| `icon`        | `string`                                                 | —            | Icon classes (`pi pi-users`)                                          |
| `severity`    | `'primary' \| 'info' \| 'success' \| 'warn' \| 'danger'` | `'primary'`  | Colour of the icon box                                                |
| `trend`       | `number`                                                 | —            | The change: positive is up (green), negative is down (red), 0 is flat |
| `trendUnit`   | `string`                                                 | `'%'`        | Appended to the trend figure                                          |
| `trendLabel`  | `string`                                                 | —            | Text after the trend ("since last month")                             |
| `trendDigits` | `number`                                                 | `1`          | Fraction digits of the trend                                          |

#### Example

```html
<helix-stat-card label="Orders" [value]="152" icon="pi pi-shopping-cart" [trend]="24" trendUnit="" trendLabel="new since last visit" />
<helix-stat-card label="Revenue" [value]="2100" [format]="{ style: 'currency', currency: 'EUR' }" [trend]="-3.2" trendLabel="since last week" severity="warn" />
```

### HelixEmptyState

**Selector:** `<helix-empty-state>`  
**File:** `projects/shell/src/lib/ui/empty-state/empty-state.ts`

The state of a list, table or page that has nothing to show: an icon, a title, a sentence that says what to do, and projected actions. `medium` (default) is the page-level state, `small` fits inside a card or the empty row of an `hx-data-table` (project it with `hxTableEmpty`).

#### Inputs

| Name           | Type                  | Default      | Description                      |
| -------------- | --------------------- | ------------ | -------------------------------- |
| `title`        | `string`              | — (required) | The heading                      |
| `description`  | `string`              | —            | What the user can do about it    |
| `icon`         | `string`              | —            | Icon classes (`pi pi-inbox`)     |
| `size`         | `'small' \| 'medium'` | `'medium'`   | Padding and icon size            |
| `headingLevel` | `2–6`                 | `3`          | The heading element of the title |

#### Example

```html
<helix-empty-state icon="pi pi-inbox" title="No invoices yet" description="Invoices you create appear here.">
  <button hx-button type="button">New invoice</button>
</helix-empty-state>

<hx-data-table [value]="[]" [columns]="columns">
  <ng-template hxTableEmpty><helix-empty-state size="small" title="No results" description="Change the filter." /></ng-template>
</hx-data-table>
```

---

## Form Infrastructure

Structural components for building reactive forms with human-readable error messages. The
validators come from `@gravionlabs/helix-ui/validators` (see [Validators](HELIX-UI.md#validators)); the shell
itself does not depend on anything else for forms:

```ts
import { Validators } from '@gravionlabs/helix-ui/validators';
import { FormControl } from '@angular/forms';

const emailCtrl = new FormControl('', [
  Validators.required('Email is required'),
  Validators.email('Invalid email address'),
]);
```

`helix-form-field` shows the first error message of the control once it is touched and invalid.

---

### HelixFormField

**Selector:** `<helix-form-field>`  
**File:** `projects/shell/src/lib/form/form-field/form-field.ts`

A structural wrapper component that renders a label, projected input content, and hint/error messages. Uses `OnPush` change detection and is fully standalone.

#### Inputs

| Name        | Type                      | Default | Description                                                       |
| ----------- | ------------------------- | ------- | ----------------------------------------------------------------- |
| `label`     | `string`                  | —       | Label text shown above the projected input                        |
| `control`   | `AbstractControl \| null` | `null`  | Reactive forms control for touched/invalid state detection        |
| `hint`      | `string`                  | —       | Helper text shown below the field; hidden when an error is active |
| `error`     | `string \| null`          | `null`  | External error message; overrides control-derived error           |
| `showLabel` | `boolean`                 | `true`  | Show or hide the label                                            |
| `showHint`  | `boolean`                 | `true`  | Show or hide the hint/error area                                  |

#### Computed `activeError`

Priority: `error()` input > control validation error (when touched + invalid) > `null`

#### Usage examples

```html
<!-- Text input with label, control, and hint -->
<helix-form-field label="Email" [control]="emailCtrl" hint="Work email preferred">
  <input hx-input fluid id="email" [formControl]="emailCtrl" />
</helix-form-field>

<!-- Helix number input -->
<helix-form-field label="Price" [control]="priceCtrl">
  <hx-input-number [formControl]="priceCtrl" mode="currency" currency="EUR" />
</helix-form-field>

<!-- External error (e.g. from server) -->
<helix-form-field label="Username" [control]="userCtrl" [error]="serverError()">
  <input hx-input fluid [formControl]="userCtrl" />
</helix-form-field>
```

---

### HelixSelect

**Selector:** `<helix-select>`  
**File:** `projects/shell/src/lib/form/select/select.ts`

A native `<select>` with a chevron icon (`pi pi-chevron-down`), usable with `formControl`, `formControlName` and
`ngModel` (it implements `ControlValueAccessor`). Options are objects, read through `optionLabel` and
`optionValue`, or plain strings, which are label and value at once. The selected value is matched by value
equality (`JSON.stringify`), so object values work too. For a select with search use `hx-select` (its `filter`
input), for several values `hx-multi-select`, both of [helix-ui](HELIX-UI.md).

#### Inputs

| Name          | Type      | Default   | Description                                                            |
| ------------- | --------- | --------- | ---------------------------------------------------------------------- |
| `options`     | `any[]`   | `[]`      | Option objects or strings                                              |
| `optionLabel` | `string`  | `'label'` | Key of the label in an option object                                   |
| `optionValue` | `string`  | `'value'` | Key of the value in an option object                                   |
| `placeholder` | `string`  | `''`      | Empty first option; choosing it sets the value to `null`               |
| `disabled`    | `boolean` | `false`   | Disables the select. `FormControl.disable()` does not; bind this input |

#### Example

```html
<helix-form-field label="Country" [control]="countryCtrl">
  <helix-select
    [formControl]="countryCtrl"
    [options]="countries"
    optionLabel="name"
    optionValue="code"
    placeholder="Choose a country"
  />
</helix-form-field>
```

```ts
countries = [
  { name: 'Germany', code: 'DE' },
  { name: 'France', code: 'FR' },
];
countryCtrl = new FormControl<string | null>(null);
```

---

## Interfaces

### HelixRouteMenuItem

The core menu/route model used by `HelixAppLayout`'s `[menu]` input, `HelixNavRail`, `helixRoutesFrom`, `helixMenuLinksFrom`, and routing utilities. Extends `HxMenuItem` of helix-ui with Angular routing properties.

```ts
interface HelixRouteMenuItem extends HxMenuItem {
  /** Angular route path segment (relative to parent route) */
  path?: string;
  /** Breadcrumb label or resolver function */
  breadcrumb?: string | ((route: ActivatedRouteSnapshot) => string);
  /** Component to render for this route */
  component?: Type<unknown>;
  /** Lazy-loaded children */
  loadChildren?: Route['loadChildren'];
  /** Route guards */
  canActivate?: CanActivateFn[];
  /** Additional route data (breadcrumb auto-injected) */
  data?: Record<string, unknown>;
  /** Nested child items (typed override of HxMenuItem.items) */
  items?: HelixRouteMenuItem[];
}
```

All `HxMenuItem` fields are inherited: `label`, `icon`, `routerLink`, `visible`, `disabled`, `badge`, `target`, `command`, `url`, etc.

---

### HelixFooterLink

Used by [`HelixFooterColumn`](#helixfootercolumn).

```ts
interface HelixFooterLink {
  label: string;
  url: string;
}
```

---

### HelixFooterColumn

Used by [`HelixFooter`](#helixfooter) and [`HelixFooterWidget`](#helixfooterwidget).

```ts
interface HelixFooterColumn {
  title: string;
  links: HelixFooterLink[];
}
```

---

### HelixLoginCredentials

Emitted by [`HelixLogin`](#helixlogin) `loginSubmit` output.

```ts
interface HelixLoginCredentials {
  email: string;
  password: string;
}
```

---

### HelixNotfoundSuggestion

Used by [`HelixNotfound`](#helixnotfound) `suggestions` input.

```ts
interface HelixNotfoundSuggestion {
  label: string;
  route: string;
}
```

---

### HelixNavLink

Used by [`HelixTopbarWidget`](#helixtopbarwidget) `navLinks` input.

```ts
interface HelixNavLink {
  /** Display text */
  label: string;
  /** URL fragment (hash anchor) for single-page scrolling */
  fragment: string;
}
```

---

### HelixFeature

Used by [`HelixFeaturesWidget`](#helixfeatureswidget) `features` input.

```ts
interface HelixFeature {
  /** PrimeIcons class (pi pi-*), e.g. 'pi pi-bolt' */
  icon: string;
  /** Tailwind background class for the icon container, e.g. 'bg-yellow-200' */
  iconBgClass: string;
  /** Tailwind text-color class for the icon, e.g. 'text-yellow-700' */
  iconColorClass: string;
  title: string;
  description: string;
  /** Optional inline CSS string — used for gradient border effects */
  cardStyle?: string;
}
```

---

### HelixTestimonial

Used by [`HelixFeaturesWidget`](#helixfeatureswidget) `testimonial` input.

```ts
interface HelixTestimonial {
  name: string;
  company: string;
  text: string;
  /** Optional company logo URL */
  logoUrl?: string;
}
```

---

### HelixHighlight

Used by [`HelixHighlightsWidget`](#helixhighlightswidget) `highlights` input.

```ts
interface HelixHighlight {
  /** PrimeIcons class (pi pi-*) */
  icon: string;
  /** Tailwind background class for the icon container */
  iconBgClass: string;
  /** Tailwind text-color class for the icon */
  iconColorClass: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  /** Tailwind background class for the image container, e.g. 'bg-purple-100' */
  imageBgClass: string;
  /** Position of the image relative to the text block */
  imageAlign: 'left' | 'right';
}
```

---

### HelixPricingPlan

Used by [`HelixPricingWidget`](#helixpricingwidget) `plans` input and `planSelect` output.

```ts
interface HelixPricingPlan {
  title: string;
  /** Price string, e.g. '$29' */
  price: string;
  /** Period label, e.g. '/ month' */
  pricePeriod: string;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  features: string[];
}
```
