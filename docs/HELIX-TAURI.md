# Helix Tauri

`@gravionlabs/helix-tauri` holds the Tauri bindings of a Helix app: the platform of the running app, its version and the updater. It is the only library that imports `@tauri-apps/*` (`pnpm lint:no-tauri`). The Rust crate `tauri-plugin-helix` sits next to it in `projects/tauri/crate`. The decision is [ADR 0036](https://github.com/GravionLabs/helix/blob/main/docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md); where the symbols of the former `/tauri` entry went is in the [migration note](MIGRATION-helix-app.md#the-tauri-entry).

Outside Tauri everything is a no-op, so the same app also runs in a browser.

## Install

```sh
pnpm add @gravionlabs/helix-tauri
```

```ts
import { provideHxAppInfo } from "@gravionlabs/helix-app";
import { providePlatform, provideTauriUpdater, readTauriVersion } from "@gravionlabs/helix-tauri";

bootstrapApplication(App, {
  providers: [providePlatform(), provideTauriUpdater(), provideHxAppInfo({ version: await readTauriVersion("") })],
});
```

## Peer dependencies

Required: `@angular/core` and `@angular/common` (`>=22`), `@gravionlabs/helix-app` and `@tauri-apps/api` (`>=2`).

Optional, for the updater only: `@tauri-apps/plugin-updater` and `@tauri-apps/plugin-process` (`>=2`). They are loaded on first use.

## API

| Export                                           | Purpose                                                                                                           |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `providePlatform()`, `detectHxOs()`              | Set `data-platform` on the root element to `macos`, `windows`, `linux`, `ios`, `android`, or `web` outside Tauri. |
| `readTauriVersion(fallback)`                     | The version of the running app; `fallback` outside Tauri.                                                         |
| `provideTauriUpdater()`                          | Let `HxUpdateService` of [helix-app](HELIX-APP.md#update-service-and-app-info) update the app through Tauri.      |
| `tauriUpdateBackend()`, `defaultUpdateBackend()` | The `HxUpdateBackend` on the Tauri plugins; the one for the current environment.                                  |
| `isTauri()`                                      | Whether the app runs inside a Tauri webview.                                                                      |
| `HELIX_TAURI_VERSION`                            | The version of the package.                                                                                       |

Without `provideTauriUpdater()` the update service uses `noopUpdateBackend` and never finds an update.

## Content security policy

A Tauri app also needs the `app.security` block in `tauri.conf.json`. It is about the app's config, not about this package, so it stays on the app page: [Tauri content security policy](HELIX-APP.md#tauri-content-security-policy). `helix-lint tauri` checks it ([Tauri config](LINT.md#tauri-config)).

## The crate `tauri-plugin-helix`

The crate is not published to a registry. An app takes it as a Git dependency of the repository, by the tag of a release:

```toml
# src-tauri/Cargo.toml
[dependencies]
tauri-plugin-helix = { git = "https://github.com/GravionLabs/helix", tag = "v<version>" }
```

The tag is the release tag of the npm packages (the crate has the version of the repository, see [Releasing](RELEASING.md#the-rust-crate)), so use the same version as for `@gravionlabs/helix-tauri`. Register the plugin in `tauri::Builder`:

```rust
tauri::Builder::default()
    .plugin(tauri_plugin_helix::init())
```

The plugin has no commands yet.
