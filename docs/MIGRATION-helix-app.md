# Migrating from helix-desktop to helix-app

Part of feature #1410. **Breaking** for apps on `@gravionlabs/helix-desktop`. The package is now `@gravionlabs/helix-app` ([ADR 0036](adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)); the reference is [Helix App](HELIX-APP.md).

## What changes

| Area               | Before                                        | Now                                                                            |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------ |
| Package            | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app`                                                       |
| Frame symbols      | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app/workbench`                                             |
| Stylesheet         | `@gravionlabs/helix-desktop/styles.css` (all) | `@gravionlabs/helix-app/styles.css` and `@gravionlabs/helix-app/workbench.css` |
| Other main symbols | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app` (view contract, platform switch, settings)            |

## Steps

1. **The package name in `package.json`.** Replace `@gravionlabs/helix-desktop` with `@gravionlabs/helix-app` in `dependencies` and run the package manager again.
2. **The imports of the frame symbols.** These symbols now come from `@gravionlabs/helix-app/workbench`; every other import changes only the package name:

   `HxAppShell`, `HxAppToolbar`, `HxActivityBar`, `HxMobileShell`, `HxBottomBar`, `HxStatusBar`, `HxStatusItem`, `HxStatusVersion`, `HxStatusZoom` (and the types and constants exported next to them, for example `HxActivityBarItem` and `HX_BOTTOM_BAR_MAX_ITEMS`).

   ```ts
   // before
   import { HxAppShell, HxActivityBar, HxStatusBar, getHxPlatform } from "@gravionlabs/helix-desktop";
   // after
   import { getHxPlatform } from "@gravionlabs/helix-app";
   import { HxAppShell, HxActivityBar, HxStatusBar } from "@gravionlabs/helix-app/workbench";
   ```

3. **`workbench.css` next to `styles.css` in `angular.json`.** The frame's CSS moved out of `styles.css`:

   ```json
   "styles": [
     "node_modules/@gravionlabs/helix-ui/tokens.css",
     "node_modules/@gravionlabs/helix-app/styles.css",
     "node_modules/@gravionlabs/helix-app/workbench.css",
     "src/styles.css"
   ]
   ```

   With a CSS `@import`, add `@import "@gravionlabs/helix-app/workbench.css";` after the `styles.css` line. An app that uses no frame component needs only `styles.css`.

4. **Selectors and symbol names are unchanged.** `hx-app-shell`, `hx-activity-bar`, `HxAppShell`, `HxSettingsRegistry` and the others keep their names, so templates, tests and CSS selectors need no change.

## The tauri entry

The `/tauri` entry is gone: `@gravionlabs/helix-desktop/tauri` before #1410 and `@gravionlabs/helix-app/tauri` since hold nothing now ([ADR 0036](adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md), feature #1411). The Tauri bindings are in [`@gravionlabs/helix-tauri`](HELIX-TAURI.md), the symbols without Tauri imports stay in the main entry of `@gravionlabs/helix-app`, and the two status items are in `/workbench`.

| Symbol of the `/tauri` entry | Now imported from                                   |
| ---------------------------- | --------------------------------------------------- |
| `HxUpdateService`            | `@gravionlabs/helix-app`                            |
| `HxUpdateBackend`            | `@gravionlabs/helix-app`                            |
| `HxUpdateInfo`               | `@gravionlabs/helix-app`                            |
| `HxUpdateState`              | `@gravionlabs/helix-app`                            |
| `HxUpdateStep`               | `@gravionlabs/helix-app`                            |
| `HX_UPDATE_BACKEND`          | `@gravionlabs/helix-app`                            |
| `HX_UPDATE_BEFORE_INSTALL`   | `@gravionlabs/helix-app`                            |
| `HxUpdateBeforeInstall`      | `@gravionlabs/helix-app`                            |
| `HX_UPDATE_CURRENT_MS`       | `@gravionlabs/helix-app`                            |
| `noopUpdateBackend`          | `@gravionlabs/helix-app`                            |
| `HxAppInfo`                  | `@gravionlabs/helix-app`                            |
| `HxChannel`                  | `@gravionlabs/helix-app`                            |
| `HX_APP_INFO`                | `@gravionlabs/helix-app`                            |
| `channelOfVersion`           | `@gravionlabs/helix-app`                            |
| `provideHxAppInfo`           | `@gravionlabs/helix-app`                            |
| `HxStatusUpdate`             | `@gravionlabs/helix-app/workbench`                  |
| `HxStatusAppVersion`         | `@gravionlabs/helix-app/workbench`                  |
| `isTauri`                    | `@gravionlabs/helix-tauri`                          |
| `tauriUpdateBackend`         | `@gravionlabs/helix-tauri`                          |
| `defaultUpdateBackend`       | `@gravionlabs/helix-tauri`                          |
| `detectHxOs`                 | `@gravionlabs/helix-tauri`                          |
| `providePlatform`            | `@gravionlabs/helix-tauri`                          |
| `readTauriVersion`           | `@gravionlabs/helix-tauri`                          |
| `HELIX_DESKTOP_TAURI`        | `@gravionlabs/helix-tauri` as `HELIX_TAURI_VERSION` |

A Tauri app also adds `provideTauriUpdater()` of `@gravionlabs/helix-tauri` to its providers: without it `HxUpdateService` uses `noopUpdateBackend` and never finds an update. `provideTauriUpdater()` calls the commands of the Rust plugin `tauri-plugin-helix`, so the app registers that plugin and may remove `@tauri-apps/plugin-updater` and `@tauri-apps/plugin-process` from its dependencies. The `@tauri-apps/*` peer dependencies are now those of `@gravionlabs/helix-tauri`, not of `@gravionlabs/helix-app`.

```ts
// before
import { providePlatform, provideHxAppInfo, readTauriVersion } from "@gravionlabs/helix-app/tauri";
bootstrapApplication(App, { providers: [providePlatform(), provideHxAppInfo({ version: await readTauriVersion() })] });
// after
import { provideHxAppInfo } from "@gravionlabs/helix-app";
import { providePlatform, provideTauriUpdater, readTauriVersion } from "@gravionlabs/helix-tauri";
bootstrapApplication(App, {
  providers: [providePlatform(), provideTauriUpdater(), provideHxAppInfo({ version: await readTauriVersion('') })],
});
```

## The workbench names

For an app that is already on `@gravionlabs/helix-app`. The frames for desktop and phone have a new name ([ADR 0041](adr/0041-helix-app-takes-over-helix-shell.md), #1733). Change two things:

| Change     | Old                                | New                                    |
| ---------- | ---------------------------------- | -------------------------------------- |
| Entry      | `@gravionlabs/helix-app/frame`     | `@gravionlabs/helix-app/workbench`     |
| Stylesheet | `@gravionlabs/helix-app/frame.css` | `@gravionlabs/helix-app/workbench.css` |

1. **The imports.** Replace the entry `/frame` with `/workbench`. The symbols, their names and the selectors are the same.
2. **The stylesheet**, in `angular.json` or in a CSS `@import`, and in every test or script of the app that reads the file.

The old names are obsolete but go on working: `/frame` only exports `/workbench` again, so a symbol is the same one from both, and `frame.css` has the same rules. Both are removed after five releases.
