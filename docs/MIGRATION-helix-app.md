# Migrating from helix-desktop to helix-app

Part of feature #1410. **Breaking** for apps on `@gravionlabs/helix-desktop`. The package is now `@gravionlabs/helix-app` ([ADR 0036](adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)); the reference is [Helix App](HELIX-APP.md).

## What changes

| Area               | Before                                        | Now                                                                        |
| ------------------ | --------------------------------------------- | -------------------------------------------------------------------------- |
| Package            | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app`                                                   |
| Frame symbols      | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app/frame`                                             |
| Stylesheet         | `@gravionlabs/helix-desktop/styles.css` (all) | `@gravionlabs/helix-app/styles.css` and `@gravionlabs/helix-app/frame.css` |
| Other main symbols | `@gravionlabs/helix-desktop`                  | `@gravionlabs/helix-app` (view contract, platform switch, settings)        |

## Steps

1. **The package name in `package.json`.** Replace `@gravionlabs/helix-desktop` with `@gravionlabs/helix-app` in `dependencies` and run the package manager again.
2. **The imports of the frame symbols.** These symbols now come from `@gravionlabs/helix-app/frame`; every other import changes only the package name:

   `HxAppShell`, `HxAppToolbar`, `HxActivityBar`, `HxMobileShell`, `HxBottomBar`, `HxStatusBar`, `HxStatusItem`, `HxStatusVersion`, `HxStatusZoom` (and the types and constants exported next to them, for example `HxActivityBarItem` and `HX_BOTTOM_BAR_MAX_ITEMS`).

   ```ts
   // before
   import { HxAppShell, HxActivityBar, HxStatusBar, getHxPlatform } from "@gravionlabs/helix-desktop";
   // after
   import { getHxPlatform } from "@gravionlabs/helix-app";
   import { HxAppShell, HxActivityBar, HxStatusBar } from "@gravionlabs/helix-app/frame";
   ```

3. **`frame.css` next to `styles.css` in `angular.json`.** The frame's CSS moved out of `styles.css`:

   ```json
   "styles": [
     "node_modules/@gravionlabs/helix-ui/tokens.css",
     "node_modules/@gravionlabs/helix-app/styles.css",
     "node_modules/@gravionlabs/helix-app/frame.css",
     "src/styles.css"
   ]
   ```

   With a CSS `@import`, add `@import "@gravionlabs/helix-app/frame.css";` after the `styles.css` line. An app that uses no frame component needs only `styles.css`.

4. **Selectors and symbol names are unchanged.** `hx-app-shell`, `hx-activity-bar`, `HxAppShell`, `HxSettingsRegistry` and the others keep their names, so templates, tests and CSS selectors need no change.

## The tauri entry

The `/tauri` entry is unchanged until #1411: `@gravionlabs/helix-app/tauri` keeps `HxUpdateService`, `HxStatusUpdate`, `providePlatform()` and the rest, and the optional `@tauri-apps/*` peer dependencies. Only the package name in the import changes.
