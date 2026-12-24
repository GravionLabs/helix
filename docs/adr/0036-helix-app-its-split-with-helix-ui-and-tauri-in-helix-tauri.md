# ADR 0036: helix-app, its split with helix-ui, and Tauri in helix-tauri

- Status: Proposed; `helix-shell` as a package of its own and the name `/frame` superseded in part by [ADR 0041](0041-helix-app-takes-over-helix-shell.md)
- Date: 2026-12-06
- Issues: #1409, #1434, #1457, #1461, #1465
- Supersedes: [ADR 0005](0005-helix-desktop-package.md) in part (package name, the `/tauri` entry, the view contract)
- Builds on: [ADR 0014](0014-settings-view-in-helix-desktop.md), [ADR 0035](0035-hx-splitter-shared-resize-handle.md)

## Context

`@gravionlabs/helix-desktop` started as the desktop frame (ADR 0005). It now also holds the mobile shell, the
platforms `ios` and `android` and the settings view, and nixe has an iOS target. The name says less than the package
does.

An audit of the seven Tauri apps (poimen, nixe, gantry, mcp-studio, agentlens, tamias, porthmeus, 2026-12-06) found
the same infrastructure built several times: an IPC bridge with mocks (all seven), an updater (four), a settings
store (five), layout state (four), keyboard shortcuts (two), a command registry with a palette (two), an editor tab
model (three) and zoom (three). About half of that code is Rust in `src-tauri`, which an npm package cannot hold.
tamias and porthmeus are tray utilities: they need the Rust part and no frame.

Three questions follow. What is the package called once it is more than a desktop frame? Which of the new parts
belong to helix-ui, so that a web app on helix-shell gets them too? Where does the Tauri code go, when the framework
itself must not depend on Tauri?

## Decision

### Name

The package is `@gravionlabs/helix-app`, in `projects/app`. Selectors and symbol names stay (`hx-app-shell`,
`HxAppShell`, `provideHxAppInfo`). `@gravionlabs/helix-desktop` gets a last release that is marked deprecated on npm
and names the new package.

### Split between helix-ui and helix-app

- helix-ui holds components and pure functions that can appear several times on a page and know no app state.
- helix-app holds what an app has exactly once: registries, services, the frame and persistence.
- helix-app depends on helix-ui, never the other way. A web app on helix-shell may import helix-app for its services
  without using the frame.

| Topic           | helix-ui                                                        | helix-app                                                                    |
| --------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Splits          | `hx-splitter`                                                   | the split tree of the editor area                                            |
| Tabs            | `hx-tab-bar`                                                    | the tab model: groups, preview, pinned, close others                         |
| Commands        | a pick list with a search field, fuzzy matching                 | `HxCommandRegistry`, the palette bound to it                                 |
| Shortcuts       | `hx-kbd`, formatting of a binding, a recorder as a form control | `HxShortcutRegistry`, dispatch, user overrides, conflicts, the settings item |
| Settings        | the controls                                                    | `HxSettingsRegistry`, `HxSettingsView`, the settings store                   |
| Layout and zoom | none                                                            | remembered layout state, the zoom service                                    |

The shortcut part of helix-app: `HxCommand` carries an optional default `shortcut`; `HxShortcutRegistry` computes the
effective bindings, labels, ARIA values and conflicts from one `overrides` map (`Record<commandId, binding>`, `''` is
unbound, a missing key is the default), which the app persists. The pure functions `hxEffectiveBindings`,
`hxFindConflicts`, `hxSanitizeBindings` and `hxAccelerator` are exported with it; labels and the comparison come from
`hxShortcut` and `hxCanonicalBinding` of helix-ui. `provideHxShortcuts()` installs the one `keydown` listener that
runs the bound command (`HxShortcutRegistry.handle`); `HxShortcutsOptions` offers `repeat` and a `shouldHandle` veto.

The storage part of helix-app: `HxStorageBackend` keeps one JSON object per key and is the one backend interface of
the settings store, the layout state and the zoom. It is asynchronous because the Tauri backend is. `read` tells
`missing` from `damaged` (something is stored, but it is no JSON object), `write` rejects when the document cannot be
stored, and the optional `watch` reports a change made by someone else. The token `HX_STORAGE_BACKEND` is
`hxLocalStorageBackend()` in the browser and `hxMemoryStorageBackend()` on the server until the app provides another.
`hxStorageWriter(backend, key)` orders the writes of one key: one at a time, the last value is written last, and a
failed write does not stop later ones. `HxTheme` keeps its own `storageKey`.

The settings store of helix-app: `provideHxSettingsStore({ token, defaults, sanitize })` provides an
`HxSettingsStore<T>` under the app's own token and loads it in an app initializer. The app reads signals and writes
with `set` and `update`; the store writes the whole object through `hxStorageWriter`. A document that is damaged at the
start is not written until the app restarts; one that turns out damaged or unreadable later is not written until a
report of `watch` leads to a valid read.

The layout state of helix-app: `provideHxLayoutState({ defaults, key, backend })` provides `HxLayoutState` and loads it
in an app initializer, so the remembered layout is there before the first render. It holds the sidebar, the active view
and the right and bottom panel as signals and writes every change through `hxStorageWriter`, as one document under the
key `layout`. Unlike the settings, the layout is no file a user edits: a damaged document gives the defaults and is
replaced by the next write, and a failed read or write is reported to the `ErrorHandler` only once. It knows nothing of
the frame: the shell limits the sizes, the app checks that the active view exists.

### Entry points

- `@gravionlabs/helix-app`: the view contract, the platform switch, the registries and services, the settings view and
  the command palette, with `styles.css` for them. A web app on helix-shell imports this entry only.
- `@gravionlabs/helix-app/frame`: the frames and their parts: `HxAppShell`, `HxAppToolbar`, `HxActivityBar`,
  `HxStatusBar` with its items, `HxMobileShell` and `HxBottomBar`, with `frame.css`.
- The frame entry imports from the main entry, never the other way.

### View contract

A view is registered once, with one `id`; `activeId`, `showView(id)`, commands and remembered state refer to it on
every platform. `HelixView` gains platform variants instead of a second registration:

- `platforms`: the platforms the view exists on (default: all).
- A placement per platform: `sidebar` or `tab` on desktop, `bar` or `drawer` on mobile.
- Optional content per platform (a component or a lazy loader), falling back to the shared content.

### Tauri

- helix-app imports nothing from `@tauri-apps/*` and lists none of them as a peer dependency. Its `/tauri` entry is
  removed.
- helix-app keeps what does not depend on the host: `HxUpdateService`, `HxStatusUpdate`, `HxUpdateBackend`, and the
  backend interfaces for the settings store and the zoom.
- A new package of this repository, `@gravionlabs/helix-tauri` (`projects/tauri`), implements those interfaces and
  holds `providePlatform()`, `readTauriVersion()` and the IPC bridge. It is the only package that may import
  `@tauri-apps/*`; `lint:no-tauri` checks every other project.
- helix-tauri also gives an app its version and channel: `provideTauriAppInfo()` provides `HX_APP_INFO` and reads
  both from Tauri (`readTauriVersion()`, `readTauriIdentifier()`) in an app initializer, so the app does not delay its
  bootstrap for them. `provideHxAppInfo` of helix-app stays for values known before bootstrap.
- helix-tauri implements `HxStorageBackend` with `tauriStorageBackend()` on the storage commands of the crate.
  `provideHxTauriStorage()` provides it as `HX_STORAGE_BACKEND` inside Tauri only; outside, the default of helix-app
  stays.
- The Rust crate `tauri-plugin-helix` lives next to it (`projects/tauri/crate`, with a Cargo workspace at the
  repository root). It holds the commands the npm package calls: the settings file, the updater commands and, later,
  logging and tray helpers.
- A test replaces the IPC tokens with one mock in the secondary entry `@gravionlabs/helix-tauri/testing`
  (`provideHxIpcMock`, `HxIpcMock`). The entry imports nothing from `@tauri-apps/*` or Vitest, and the main entry
  does not import it. The answer registry (`HxIpcRegistry`) is an export of the main entry, documented as internal,
  because a secondary entry reaches the main entry only through the package name and the sample backend must reuse
  it. A command without an answer rejects and names the command.
- The crate has the version of the repository. Apps depend on it as a Git dependency with the release tag; publishing
  to crates.io comes when the crate is stable.

## Consequences

- One name for desktop, mobile, tray and web apps. Three consumers (poimen, nixe, gantry) change the package name,
  the imports of the frame components (now `/frame`) and the imports of the `/tauri` entry, in one step.
- A web app that uses the registries, the settings view or the palette loads no CSS of the frame.
- A change of a backend interface and its Tauri implementation is one pull request and one release.
- The repository is no longer Node only: CI gets a Rust toolchain, `cargo test` and `clippy`, run when the crate
  changes.
- The crate carries an Angular-aligned version (22.x) although it belongs to Tauri 2. The Tauri version it supports
  is the dependency in its `Cargo.toml`.
- tamias and porthmeus take the crate from the Helix repository without using the frame.
- The Objective #1274 and ADR 0014 name helix-desktop; they mean helix-app from this ADR on.

## Alternatives

- Keep the name helix-desktop: rejected, the package already serves mobile and will serve web apps.
- Put the command registry, the tab model and the shortcut registry into helix-ui because web apps need them:
  rejected, helix-ui would get app-wide state; helix-app is usable in a web app once it is free of Tauri.
- One entry for the frame and the services: rejected, tree-shaking drops unused components, but `styles.css` would
  carry the CSS of the frame into every web app.
- Name the frame entry `/shell`: rejected, it reads like `@gravionlabs/helix-shell`, the web layout.
- Two registrations of a view, one per platform: rejected, the `id` would differ or be registered twice, and
  `activeId`, commands and remembered state hang on it.
- Keep the `/tauri` entry in helix-app: rejected, the package would keep the Tauri peer dependencies, and the Rust
  code would still need another home.
- An own repository for helix-tauri: rejected for now, an interface and its implementation would need two releases
  per change. It becomes an option when the plugin is used outside Helix apps.
- An own version line for the crate: rejected, a second version scheme in one repository for one consumer group.
