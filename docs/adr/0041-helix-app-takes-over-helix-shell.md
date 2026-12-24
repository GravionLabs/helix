# ADR 0041: helix-app takes over helix-shell

- Status: Accepted (owner, 2026-12-24)
- Date: 2026-12-24
- Issues: #1728
- Supersedes: [ADR 0036](0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md) in part (`helix-shell` as a package of its own, the name of the entry `/frame`)

## Context

Helix has two packages for the frame of an app. `helix-shell` is the layout of web apps with navigation by routes.
`helix-app` holds what every app needs once (settings, commands, shortcuts, storage) and, in its entry `/frame`, the
frames for desktop and phone. ADR 0036 lets a web app on `helix-shell` import `helix-app` as well. The names do not say
so: partition took `helix-shell` alone and built a settings page of its own, although `hx-settings-view` fits.

State on 2026-12-24:

| Fact                         | Detail                                                                                                                                                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Users of `helix-shell`       | partition (`HelixAppLayout`, `HelixPageHeader`, `LayoutStore`), algo-trader (layout, status bar, empty and not-found page, `LayoutStore`; still 22.x), agentlens (`HelixPageHeader` and `HelixStatCard` only), the demo, `helix-zod` (`HelixFormField` only) |
| Users of `/frame`            | poimen, nixe, agentlens, cartouche. cartouche is a web app, so `/frame` is not only for Tauri                                                                                                                                                                |
| Extra peers of `helix-shell` | `@ngrx/signals`, imported in one file, and `primeicons`, used by the templates. `@angular/router` is no extra: `helix-ui` has it as a required peer already                                                                                                  |
| Built twice                  | status bar, remembered layout, form field, select, badge                                                                                                                                                                                                     |

A trial build answered whether one package can hold it all. The sources of the shell became an entry `/web`, `/frame`
became `/workbench` with a forwarding `/frame`, and `helix-shell` only forwarded. Nothing of it is committed.

- All three packages build without a change of the components. The 597 tests of `helix-app` pass.
- An app that imports the main entry, `/workbench` and `/frame` bundles and type-checks with neither `@ngrx/signals`
  nor `primeicons` installed. Nothing of the web entry is in its bundle, and `styles.css` and `frame.css` hold no rule
  of it.
- The same app with an import of `/web` fails, and only for `@ngrx/signals`.
- The stylesheet of the shell is 49 kB, `frame.css` 16 kB, `styles.css` 2 kB (not minified).

## Decision

### One package

`@gravionlabs/helix-app` is the only package for the frame of an app. It has three entries:

| Entry                              | Holds                                                                                                                         | Stylesheet                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `@gravionlabs/helix-app`           | what every app needs once: settings, commands, shortcuts, storage, editor area, updates, and now the status bar               | `styles.css`                                      |
| `@gravionlabs/helix-app/workbench` | the work area of poimen and nixe: activity bar, side bar, tool bar, and the phone frame of the same views. `/frame` until now | `workbench.css`                                   |
| `@gravionlabs/helix-app/web`       | the layout of a web app: navigation by routes, top bar, footer, login and error pages. `helix-shell` until now                | `web.css`, and `web-globals.css` for page globals |

`/workbench` and `/web` import from the main entry, never from each other. An app takes one of the two.

### Where the exports of helix-shell go

Everything `helix-shell` exports is in this table.

| Exports                                                                                                                                    | Go to                        |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `HelixAppLayout`, `HelixTopbar` with its actions and `defineTopbarActions`, `HelixNavRail`, `HelixNavRailItem`, `HelixFooter`, their types | `/web`                       |
| route menu (`helixRoutesFrom`, `helixMenuLinksFrom`, `helixNavGroupsFromMenu`) and breadcrumb helpers                                      | `/web`                       |
| pages: `HelixLogin`, `HelixAccess`, `HelixError`, `authRoutes`, `HelixEmpty`, `HelixNotfound`, `HelixLanding` with its widgets             | `/web`                       |
| `HelixConfigurator`, `HelixFloatingConfigurator`, `HelixConfiguratorAction`                                                                | `/web`                       |
| `HelixPageHeader`, `HelixStatCard`, `HelixEmptyState`, `HelixEnvironmentBadge`                                                             | `helix-ui`                   |
| `HelixStatusBar`, `LayoutStore`, `HelixFormField`, `HelixSelect`, `HelixBadge`                                                             | merged, see below            |
| `styles.css`, `globals.css`                                                                                                                | `web.css`, `web-globals.css` |

The four parts that go to `helix-ui` can appear several times on a page and know no app state, which is the rule of ADR
0036 for that package. agentlens shows why it matters: it is a workbench app and would load the web layout for a page
header and a card.

### What exists twice is merged

| Today                                  | Stays                                                                             | What it learns first                                                                                                                                                                                                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `helix-status-bar`, `hx-status-bar`    | `hx-status-bar` with its items, moved to the main entry since both frames need it | a `tone` for the whole bar (staging, production, success, danger) with the contrast of today. Brand, note and versions become items, the environment is `hx-environment-badge` in the bar                                                                                      |
| `LayoutStore`, `HxLayoutState`         | `HxLayoutState` for what is remembered, on `HX_STORAGE_BACKEND`                   | nothing; it has `collapsed` already. What is not remembered (open menus, active path) becomes a service of `/web` made of signals. Theme values come from `HxTheme`, which `LayoutStore` only passed on. The remembered value of `helix.nav-rail.collapsed` is taken over once |
| `helix-form-field`, `hx-field`         | `hx-field`                                                                        | nothing; it wires label, hint and error to the control, which `helix-form-field` does not. A validator message that is a string, as `helix-zod` returns it, has to show as today (test)                                                                                        |
| `helix-select`, `hx-select`            | `hx-select`                                                                       | nothing                                                                                                                                                                                                                                                                        |
| `helix-badge`, `hx-badge` and `hx-tag` | `hx-tag`; the severity `error` is `danger` there                                  | nothing                                                                                                                                                                                                                                                                        |

The configurator is not merged with the settings page "Appearance". It also sets preset, colors and menu mode and is a
tool for trying a theme; the page holds what a user of an app chooses.

### Dependencies

- `@ngrx/signals` is no longer needed: `LayoutStore` was its only user.
- `primeicons` is no longer needed by Helix itself: the icons in the templates of `/web` become inline SVG. An icon an
  app passes in stays a CSS class, so an app may go on using PrimeIcons.
- `@angular/router` and `@angular/forms` become peers of `helix-app`. No app installs more, as `helix-ui` asks for both.

### Names

- Symbols get the prefix `Hx` and selectors `hx-`, like the rest of Helix: `HelixTopbar` becomes `HxTopbar`,
  `helixRoutesFrom` becomes `hxRoutesFrom`, `authRoutes` becomes `hxAuthRoutes`. `HelixAppLayout` becomes `HxWebLayout`,
  since `HxAppLayout` would read like `HxAppShell`.
- Until the end of `helix-shell`, components answer to both selectors (`selector: 'hx-topbar, helix-topbar'`), and
  `helix-shell` exports the old symbol names as aliases.
- CSS variables `--helix-*` stay. They are the interface of the themes of the apps, and a change gains nothing.

### The way there

1. The first release in which `/web` and `/workbench` are complete is a minor one. It breaks nothing.
2. From then on `helix-shell` and `/frame` are obsolete. `/frame` only forwards to `/workbench`, `frame.css` holds the
   same as `workbench.css`. `helix-shell` forwards to `/web` and `helix-ui`; its stylesheets are copies. The parts that
   were merged keep their old version in `helix-shell`, since their inputs differ. `LayoutStore` stays there as a thin
   cover over the new state, so old and new parts agree. Symbols are marked `@deprecated`, both READMEs say so, and the
   maintainer marks the package on npm with `npm deprecate`.
3. After five further releases both go. Minor and major releases count, patches do not. `helix-shell` is no longer built
   or published and its folder is removed; `/frame`, `frame.css` and the old selectors are removed. This is a `feat!`
   and therefore a major release, because it breaks an import of `helix-app`.

An app that has not changed by then keeps the last `helix-shell`. An app that still imports `/frame` cannot update
`helix-app`. The last five minor releases took six days, so the apps are changed right after step 1 and not at the end.

| App                     | Changes                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| partition               | `helix-app` instead of `helix-shell`; layout and page header by their new names; `LayoutStore` becomes `HxTheme`; `@ngrx/signals` goes; stylesheets |
| algo-trader             | first the update from 22.x; then as partition, with the status bar as items                                                                         |
| agentlens               | page header and card from `helix-ui`; `/workbench`; `helix-shell` and its stylesheet go                                                             |
| poimen, nixe, cartouche | `/frame` becomes `/workbench`, `frame.css` becomes `workbench.css`, also in tests and scripts that read the file                                    |
| `helix-zod`             | `hx-field` instead of `helix-form-field`; the peer `helix-shell` goes                                                                               |

### What follows as issues

In this order; each blocks the next unless it says otherwise.

| #   | Issue                                                                                                                                                  | Size                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| 1   | feat(app): entry `/workbench`, `/frame` forwards                                                                                                       | S                     |
| 2   | feat(ui): page header, stat card, empty state and environment badge (beside 1)                                                                         | M                     |
| 3   | refactor(zod): `hx-field` instead of `helix-form-field` (beside 1)                                                                                     | S                     |
| 4   | feat(app): status bar in the main entry with a tone for the bar (after 1)                                                                              | M                     |
| 5   | feat(app): entry `/web` with the layout and its state, without `@ngrx/signals` (after 2 and 4)                                                         | M                     |
| 6   | feat(app): pages, landing page and configurator in `/web`, icons as SVG (after 5)                                                                      | M                     |
| 7   | feat(shell): `helix-shell` only forwards and is obsolete, with `MIGRATION-helix-shell.md` (after 3 and 6)                                              | M                     |
| 8   | one issue in each of partition, algo-trader, agentlens, poimen, nixe and cartouche (after the release with 7; the last three after the release with 1) | S each, algo-trader M |
| 9   | feat!: `helix-shell`, `/frame` and the old selectors are removed (after five releases and all of 8)                                                    | S                     |

## Consequences

- One package to look into. What an app needs once is found in its main entry, also by a web app.
- A web app without PrimeIcons or NgRx can use the layout.
- `helix-app` gets larger to install, not to load: each entry is a bundle and a stylesheet of its own.
- Six apps change imports, three of them only the name of an entry.
- For a time both names exist. Docs, demo and previews show the new ones only.
- The status bar moves rules from `frame.css` to `styles.css`, so an app that uses no frame loads them too.
- Issues that name `helix-shell` or `/frame`, such as #1726 and #1727, mean the new entries once this is accepted.

## Alternatives

- **Two packages as today, with better names and docs.** No app changes anything. Rejected by the owner: the parts that
  exist twice stay, and an app still has to know that it needs both.
- **All in one entry.** One import for everything. Rejected: the stylesheet of the web layout would reach every
  workbench app, the reason ADR 0036 gave for the entry `/frame`.
- **Keep the name `/frame`.** Rejected: beside `/web` it says nothing, since both are frames. `/desktop` leaves out the
  phone, and `/native` is wrong for cartouche.
- **Keep the names `Helix…`.** `helix-shell` could forward without aliases. Rejected: one package would have two
  prefixes for good, and the apps touch these lines anyway.
- **Page header, card and empty state in `/web`.** Closest to "what is `helix-shell` today". Rejected: a workbench app
  would need the web entry and its 49 kB of CSS for them.
- **Keep `@ngrx/signals` and `primeicons` as optional peers.** Less work, and the trial shows that it holds. Rejected:
  an app would learn of the missing package from a failed build, and one file and some icons do not justify it.
- **Remove `helix-shell` at once.** Rejected: algo-trader is a major version behind and needs the time.
