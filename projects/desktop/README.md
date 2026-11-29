# @gravionlabs/helix-desktop

The Helix desktop frame for Angular: activity bar, views, status bar and the platform switch (see
[ADR 0005](../../docs/adr/0005-helix-desktop-package.md)). The package is a scaffold: the components follow.

## Entry points

| Entry                              | Content                                                         |
| ---------------------------------- | --------------------------------------------------------------- |
| `@gravionlabs/helix-desktop`       | Components, view contract, platform switch. No `@tauri-apps/*`. |
| `@gravionlabs/helix-desktop/tauri` | The Tauri bindings. Only this entry may import `@tauri-apps/*`. |

`pnpm lint:no-tauri` fails on an `@tauri-apps/*` import outside the `tauri` entry.

## Appearance settings

`provideHxSettings(options?)` registers the page "Appearance" (theme Light/Dark/System, density, UI font family and
size) in the shared group "Appearance & Behavior"; "General" is for pages of the app.

```ts
providers: [provideHxTheme({ storageKey: 'my-app-theme' }), provideHxSettings()];
```

An app with a settings file of its own passes `appearance.store` (`HxAppearanceStore`). A color scheme that fixes
light or dark calls `HxTheme.setDark()` and leaves the stored mode alone, so the page shows the store's mode. Details:
[Settings](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-DESKTOP.md#appearance-settings).

## Settings view

`HxSettingsView` (`<hx-settings-view>`) shows the settings of the app: a tree of groups and pages with a search, and the
current page beside it. The app registers its groups and pages with `HxSettingsRegistry` and keeps every value itself.

```ts
const settings = inject(HxSettingsRegistry);

const undo = [
  settings.registerGroup({ id: 'workspace', title: 'Workspace', order: 10 }),
  settings.registerPage({
    id: 'projects',
    group: 'workspace',
    title: 'Projects',
    sections: () => [
      {
        id: 'general',
        title: 'General',
        items: [
          { id: 'open-last', kind: 'toggle', label: 'Open the last project', get: openLast, set: (v) => openLast.set(v) },
        ],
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
  returns the staged value; `form.dirty()` enables Save and `form.save()` stores the values.

Persistence and deep links are the app's: keep `page` and `collapsed` in the app's state and bind them.

```html
<hx-settings-view [(page)]="page" [(collapsed)]="collapsed" />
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

The demo page `apps/helix-demo` (route `/desktop/settings`) shows every item kind, a form and a deep link. See
[Settings](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-DESKTOP.md#settings) for the full reference.

## Peer dependencies

`@angular/core`, `@angular/common`, `@angular/cdk` (`>=22`) and `@gravionlabs/helix-ui`.

## Styles

```css
@import "@gravionlabs/helix-ui/tokens.css";
@import "@gravionlabs/helix-desktop/styles.css";
```

The styles read only `--h-*` tokens, so light and dark follow `HxTheme`.

In a Tauri app the content security policy must leave `style-src` alone (`"dangerousDisableAssetCspModification": ["style-src"]`), or the release build renders without its component and grid styles. See [Tauri content security policy](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-DESKTOP.md#tauri-content-security-policy).
