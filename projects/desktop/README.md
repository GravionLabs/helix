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

## Peer dependencies

`@angular/core`, `@angular/common`, `@angular/cdk` (`>=22`) and `@gravionlabs/helix-ui`.

## Styles

```css
@import "@gravionlabs/helix-ui/tokens.css";
@import "@gravionlabs/helix-desktop/styles.css";
```

The styles read only `--h-*` tokens, so light and dark follow `HxTheme`.

In a Tauri app the content security policy must leave `style-src` alone (`"dangerousDisableAssetCspModification": ["style-src"]`), or the release build renders without its component and grid styles. See [Tauri content security policy](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-DESKTOP.md#tauri-content-security-policy).
