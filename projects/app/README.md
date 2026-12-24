# @gravionlabs/helix-app

The Helix frame for Angular apps: app shell, activity bar, views, status bar, mobile shell, settings view, the
platform switch and the layout and pages of web apps (see [ADR 0036](../../docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)).

```sh
pnpm add @gravionlabs/helix-app
```

## Components

| Selector                | Component            | Entry      | What it is                                                      |
| ----------------------- | -------------------- | ---------- | --------------------------------------------------------------- |
| `hx-app-shell`          | `HxAppShell`         | /workbench | desktop layout: toolbar, activity bar, sidebar, content, panels |
| `hx-app-toolbar`        | `HxAppToolbar`       | /workbench | top bar that drags a Tauri window                               |
| `hx-activity-bar`       | `HxActivityBar`      | /workbench | icon rail that selects the sidebar view and holds actions       |
| `hx-status-bar`         | `HxStatusBar`        | main       | bottom bar with a start and an end group                        |
| `hx-status-item`        | `HxStatusItem`       | main       | text or button item of the status bar, with an optional popover |
| `hx-status-version`     | `HxStatusVersion`    | main       | version with an optional channel badge                          |
| `hx-status-zoom`        | `HxStatusZoom`       | main       | zoom control                                                    |
| `hx-mobile-shell`       | `HxMobileShell`      | /workbench | phone layout: top bar, content, bottom bar and a drawer         |
| `hx-bottom-bar`         | `HxBottomBar`        | /workbench | bottom navigation of the phone layout                           |
| `hx-view-outlet`        | `HxViewOutlet`       | main       | renders the content of the active view for the platform         |
| `hx-grouped-list`       | `HxGroupedList`      | main       | grouped list of the phone: groups of rows                       |
| `hx-settings-view`      | `HxSettingsView`     | main       | tree of settings pages with a search                            |
| `hx-status-update`      | `HxStatusUpdate`     | main       | update state as a status item                                   |
| `hx-status-app-version` | `HxStatusAppVersion` | main       | version and channel of the running app                          |

See [Helix App](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md) for the full reference.

## Phone navigation

`hx-mobile-shell` has two opt-in habits of a phone app: `largeTitle` shows the `heading` in large type at the start of
the content and fades the title of the top bar in once it scrolled out, and `edgeSwipe` emits `back` for a swipe from the
left edge.

```html
<hx-mobile-shell heading="Files" largeTitle [edgeSwipe]="canGoBack()" (back)="goBack()">...</hx-mobile-shell>
```

## Grouped list

`hx-grouped-list` shows rows in labelled groups, like the iOS Settings app. It is an `hx-list` with native buttons or
links as rows.

```html
<hx-grouped-list aria-label="Menu">
  <section hxGroupedGroup>
    <h2 hxGroupedHeader>Account</h2>
    <button hx-list-row type="button" hxGroupedRow>Profile <span hxGroupedValue>Jane</span></button>
  </section>
</hx-grouped-list>
```

See [HxGroupedList](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#hxgroupedlist).

## Entry points

| Entry                              | Content                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `@gravionlabs/helix-app`           | View contract, platform switch, settings, update service, status bar. No `@tauri-apps/*`. |
| `@gravionlabs/helix-app/workbench` | The frames: app shell, activity bar, mobile shell.                                        |
| `@gravionlabs/helix-app/web`       | The layout of a web app, its login, error and landing pages and the theme configurator.   |

Stylesheets: `styles.css` (main entry), `workbench.css` (the `/workbench` entry), and `web.css` with the opt-in `web-globals.css` (the `/web` entry, see [Web apps](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#web-apps)). Moving from the former desktop package, or from the former names of these two: [migration note](https://github.com/GravionLabs/helix/blob/main/docs/MIGRATION-helix-app.md).

The Tauri bindings are in [`@gravionlabs/helix-tauri`](../tauri); `pnpm lint:no-tauri` fails on an `@tauri-apps/*` import outside that package.

## Appearance settings

`provideHxSettings(options?)` registers the page "Appearance" (theme Light/Dark/System, density, UI font family and
size) in the shared group "Appearance & Behavior"; "General" is for pages of the app.

```ts
providers: [provideHxTheme({ storageKey: "my-app-theme" }), provideHxSettings()];
```

An app with a settings file of its own passes `appearance.store` (`HxAppearanceStore`). A color scheme that fixes
light or dark calls `HxTheme.setDark()` and leaves the stored mode alone, so the page shows the store's mode. Details:
[Settings](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#appearance-settings).

## Settings view

`HxSettingsView` (`<hx-settings-view>`) shows the settings of the app: a tree of groups and pages with a search, and the
current page beside it. The app registers its groups and pages with `HxSettingsRegistry` and keeps every value itself.

```ts
const settings = inject(HxSettingsRegistry);

const undo = [
  settings.registerGroup({ id: "workspace", title: "Workspace", order: 10 }),
  settings.registerPage({
    id: "projects",
    group: "workspace",
    title: "Projects",
    sections: () => [
      {
        id: "general",
        title: "General",
        items: [{ id: "open-last", kind: "toggle", label: "Open the last project", get: openLast, set: (v) => openLast.set(v) }],
      },
    ],
  }),
];
inject(DestroyRef).onDestroy(() => undo.forEach((remove) => remove()));
```

- Register a group before its pages. `HX_SETTINGS_GROUP_APPEARANCE` and `HX_SETTINGS_GROUP_GENERAL` already exist; add
  pages to them.
- Item kinds: `toggle`, `select` and `segmented` (`options`), `text`, `number`, `action` (`run`), `readonly` (`value`)
  and `custom`. A `custom` item renders its own `template` (a `TemplateRef`) and needs `keywords`, because the search
  cannot read its texts.
- A section with `form` groups dependent fields under one Save button. There `set` only stages the value, so `get`
  returns the staged value; `form.dirty()` enables Save and `form.save()` stores the values. What `set` throws is shown at the row,
  what `save` throws at the section; after a refused save the first row with an error gets the focus.
- `error: () => string | undefined` shows a text at the row, for example what a server refused;
  `disabledReason: () => string | undefined` says why a disabled row is locked. For a web app (route, address,
  loading, content security policy) see
  [Settings in a web app](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#settings-in-a-web-app).

Persistence and deep links are the app's: keep `page` and `collapsed` in the app's state and bind them.

```html
<hx-settings-view [(page)]="page" [(collapsed)]="collapsed" />
```

- `narrow` (default `false`), for a phone: one column at a time. While `page` is `''` the list of pages (search and
  pages as an `hx-grouped-list`) shows; a tap on a page sets `page` and shows it over the full width. The app decides when the view is narrow
  (there is no media query in it), and its back button returns to the list by setting `page` to `''`. A search shows the
  list with its matches, and the opened page highlights the matching rows.

```html
<hx-settings-view [narrow]="mobile()" [(page)]="page" />
```

- Set `page` to open a deep link. A retired page id, registered with `settings.retire(oldId, newId)`, still opens its
  page, and an unknown id shows the first page; the view does not overwrite the id.
- Opening in a tab: keep the view in an editor tab and its `page` and `collapsed` in the tab state, as the desktop
  overview demo does. Opening as a view or route: put the view in a route and provide the registry there with
  `providers: [provideHxSettings()]`, so the shared Appearance page is available in it. Angular keeps a route's injector
  after navigation unless route auto cleanup is enabled, so the registrations stay until then. Do not register a page
  with an id the shared pages use: the later `remove()` of one removes the other.

```ts
// A custom item renders its own template; the search cannot read its texts, so give it keywords.
{
  id: 'status-line',
  kind: 'custom',
  label: 'Status',
  keywords: ['badge', 'state'],
  template: this.badge(), // a TemplateRef<unknown>, e.g. from viewChild.required
}
```

```ts
// A form groups dependent fields under one Save button: set() only stages the value.
{
  id: 'form',
  title: 'Editor form',
  description: 'Changes are staged until Save.',
  form: {
    dirty: () => this.dirty(),                    // enables Save
    save: () => this.saved.set(this.staged()),    // stores the staged values
  },
  items: [
    { id: 'tab-size', kind: 'number', label: 'Tab size', min: 1, max: 8,
      get: () => this.staged(), set: (v) => this.staged.set(v) },
  ],
}
```

The demo page `apps/helix-demo` (route `/app/settings`) shows every item kind, a form and a deep link;
`/app/settings-server` shows values from a server. See
[Settings](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#settings) for the full reference.

## Peer dependencies

Required: `@angular/core`, `@angular/common` and `@angular/cdk` (`>=22`), and `@gravionlabs/helix-ui` (`>=0.1.0`); for `/web` also `@angular/forms`, `@angular/router`, `@angular/platform-browser` and `rxjs`.

## Styles

```css
@import "@gravionlabs/helix-ui/tokens.css";
@import "@gravionlabs/helix-app/styles.css";
```

The styles read only `--h-*` tokens, so light and dark follow `HxTheme`.

In a Tauri app the content security policy must leave `style-src` alone (`"dangerousDisableAssetCspModification": ["style-src"]`), or the release build renders without its component and grid styles. See [Tauri content security policy](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-APP.md#tauri-content-security-policy).
