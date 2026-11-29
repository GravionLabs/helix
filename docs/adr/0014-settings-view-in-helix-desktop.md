# ADR 0014: Settings view in helix-desktop

- Status: Proposed
- Date: 2026-11-29
- Issues: #1276, #1275, #1274, #1278
- Builds on: [ADR 0005](0005-helix-desktop-package.md), [ADR 0012](0012-list-row-roles-tab-stop-and-selected-state.md)

## Context

Helix has no settings building block, so each app builds its own or has none. State of the apps' default branches on
2026-11-29:

| App        | Settings today                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| poimen     | `src/app/settings-view/`, an editor tab with a tree of four groups and 14 pages. `settings-categories.ts` defines the tree; each page is a `@case` in the view template or an editor component. The search matches page titles and a hand-kept `labels[]` list per page. The selected page and the collapsed groups are persisted UI state, and retired page ids map to their replacement.                                |
| nixe       | `src/app/core/settings/settings-registry.ts` and `src/app/features/settings/`. Features register flat sections of typed items with `get`/`set` closures over signals; registering returns a function that removes the section. The search needs every word to match the section title, label, description or `keywords`. App-specific item kinds (shortcut, token, locations) are part of the item type and the template. |
| gantry     | `src/app/settings/`, a list of four categories with one `@if` block per category. The selected category is stored in `localStorage`. No search.                                                                                                                                                                                                                                                                           |
| mcp-studio | `src/app/features/settings/`, one page on the route `/settings` with fixed blocks. The two retention limits are validated and saved together with one Save button. No search.                                                                                                                                                                                                                                             |
| agentlens  | No settings view. The zoom is its own service.                                                                                                                                                                                                                                                                                                                                                                            |
| bench      | No settings view. Theme, zoom and other UI state are persisted by services and changed from the app chrome and shortcuts.                                                                                                                                                                                                                                                                                                 |

The copies differ in navigation, search, saving and persistence. A fix or an accessibility improvement in one does not
reach the others, and a shared setting looks and sits differently in every app.

## Decision

### Location

The settings view and its model are part of the main entry of `@gravionlabs/helix-desktop` (ADR 0005). They import
nothing from `@tauri-apps/*`, so `lint:no-tauri` stays green and the view also works in a plain web build. A setting
that needs Tauri reaches it through the closures the app supplies.

### Model

- The hierarchy is groups → pages → sections → items.
- The item kinds are `toggle`, `select`, `segmented`, `text`, `number`, `action`, `readonly` and `custom`.
- An item with a value reads and writes it through `get`/`set` closures over signals (nixe's design). The app owns the
  value and its storage; the view stores no settings.
- A `custom` item is a `TemplateRef` the app supplies, with its own `keywords`. App-specific controls and editors are
  `custom` items and add no item kind.
- `order` sorts the registered entries.
- Registration returns an unregister function, so a feature or plugin removes what it added.
- `HxSettingsRegistry`, provided in the root, holds the groups and pages. An entry replaces one with the same id; an
  entry without `order` counts as 100. A page of a group that is not registered is an error, so a mistyped group id does
  not hide a page.

### Search

- The search takes several words and every word must match (AND), over group, page, section, label, description and
  keywords.
- The terms derive from the text of the items. There are no hand-kept label lists; poimen's `labels[]` go away. Only
  text that a template renders itself, as in a `custom` item, has to be named in `keywords`.

### View contract

- `hx-settings-view` takes the current page id and the collapsed group ids as two-way models. The host persists them
  (tab state, UI state) and sets them to open a deep link.
- A retired page id maps to its replacement, so a persisted id or an old deep link still opens the right page.
- The frame is the component `HxSettingsView`; the host binds the two models `page` and `collapsed`.
- An `<ng-template hxSettingItem>` (`HxSettingItemTemplate`) inside the view renders every item in place of the view's
  own rendering.
- The current page in the tree looks like a current list row (ADR 0012). `hx-tree` gets the tokens
  `--h-tree-node-selected-font-weight`, `-indicator-color` and `-indicator-width` for that, off by default; the view
  sets them and does not style the inside of the tree.

### Shared groups

Helix registers the groups "Appearance & Behavior" (`appearance-behavior`, order 0) and "General" (`general`, order 1000) from the start. Apps register their own groups between
the two by `order` and may add pages to both.

`provideHxSettings` adds the page "Appearance". Its values are `HxTheme`'s and two font settings that are remembered
in the browser; this is the one exception to "the view stores no settings". An app that keeps them itself supplies an
`HxAppearanceStore`; then `HxTheme.stopRemembering()` keeps the theme from storing them a second time.

### Saving

- A single value is saved when `set` is called; there is no page-wide Save button.
- For dependent fields, a section may declare a form (`save`, `dirty`). It has one Save button for the section.

### Host

The view works inside an editor tab or as a view or route. It does not open itself: the app decides where it appears
and what opens it.

## Consequences

- One model, search, navigation and save behaviour for every app; an app declares its settings and writes only its
  `custom` controls.
- The shared groups give common settings the same place in every app.
- Apps with their own view migrate: poimen turns its pages into registered entries and `custom` items and drops
  `labels[]`; nixe turns its flat sections into groups and pages and its app-specific kinds into `custom` items.
- Apps keep their storage, but must expose each value as a `get`/`set` pair and persist the two view models
  themselves.
- A `custom` item is found only by its own texts and `keywords`, so the app has to keep these keywords current.
- `helix-desktop` gets a larger public API to keep stable.

## Alternatives

- **Settings view in `helix-ui`.** Rejected: `helix-ui` is the component library for any page, while this view is a part
  of the desktop app frame, next to the view contract of ADR 0005.
- **One schema-driven JSON form.** Rejected: a schema cannot hold the closures over signals, and editors such as
  layouts, shortcuts or tokens need their own templates, which would turn the schema into a second template language.
- **Per-app copies.** Rejected: this is the current state, and navigation, search and saving keep drifting apart.
