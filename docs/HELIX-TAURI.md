# Helix Tauri

`@gravionlabs/helix-tauri` holds the Tauri bindings of a Helix app: the platform of the running app, its version, the updater, the settings file and the IPC with the Rust side. It is the only library that imports `@tauri-apps/*` (`pnpm lint:no-tauri`). The Rust crate `tauri-plugin-helix` sits next to it in `projects/tauri/crate`. The decision is [ADR 0036](https://github.com/GravionLabs/helix/blob/main/docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md); where the symbols of the former `/tauri` entry went is in the [migration note](MIGRATION-helix-app.md#the-tauri-entry).

Outside Tauri everything but the [IPC](#ipc) is a no-op, so the same app also runs in a browser.

## Install

```sh
pnpm add @gravionlabs/helix-tauri
```

```ts
import { providePlatform, provideTauriAppInfo, provideTauriUpdater } from "@gravionlabs/helix-tauri";

bootstrapApplication(App, {
  providers: [providePlatform(), provideTauriUpdater(), provideTauriAppInfo()],
});
```

## Peer dependencies

Required: `@angular/core` and `@angular/common` (`>=22`), `@gravionlabs/helix-app` and `@tauri-apps/api` (`>=2`).

The updater needs no JS plugin: `provideTauriUpdater()` calls the commands of `tauri-plugin-helix`, so the app registers that plugin (see [the plugin](#the-crate-tauri-plugin-helix)) and may remove `@tauri-apps/plugin-updater` and `@tauri-apps/plugin-process`.

## Version and channel

`provideTauriAppInfo({ channel?, fallbackVersion? })` provides `HX_APP_INFO` of [helix-app](HELIX-APP.md#update-service-and-app-info). An app initializer reads `getVersion()` and `getIdentifier()`, and Angular waits for it before the first render, so the app does not have to read them before `bootstrapApplication`. `core:default` includes both permissions.

- The channel is `channel` when given; else `rc` when the bundle identifier ends in `.rc` or the version is an `-rc` one; else `stable`.
- Outside Tauri, or when a call fails, the version is `fallbackVersion` (default empty) and the channel `stable` (a given `channel` still wins). Outside Tauri no `@tauri-apps/*` module is loaded.

Provider order matters: initializers run in the order of their providers, and until this one has finished the info is the fallback. An initializer of the app that calls `HxUpdateService.start()` comes **after** `provideTauriAppInfo()`, otherwise an RC build would be seen as `stable` and check for updates:

```ts
bootstrapApplication(App, {
  providers: [
    provideTauriUpdater(),
    provideTauriAppInfo(),
    provideAppInitializer(() => {
      void inject(HxUpdateService).start();
    }),
  ],
});
```

## API

| Export                                                               | Purpose                                                                                                                                                                               |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `providePlatform()`, `detectHxOs()`                                  | Set `data-platform` on the root element to `macos`, `windows`, `linux`, `ios`, `android`, or `web` outside Tauri. A Mac user agent with more than one touch point is an iPad (`ios`). |
| `provideTauriAppInfo(options?)`                                      | `HX_APP_INFO` from the running app, see [Version and channel](#version-and-channel).                                                                                                  |
| `readTauriVersion(fallback)`                                         | The version of the running app; `fallback` outside Tauri.                                                                                                                             |
| `readTauriIdentifier(fallback)`                                      | The bundle identifier of the running app; `fallback` outside Tauri.                                                                                                                   |
| `provideHxTauriZoom()`, `tauriZoomBackend()`, `defaultZoomBackend()` | `HxZoom` of [helix-app](HELIX-APP.md) zooms the webview, see [Zoom](#zoom).                                                                                                           |
| `provideTauriReleaseNotes()`                                         | Let `HxReleaseNotesService` of [helix-app](HELIX-APP.md#release-notes) read the releases of the app, see [Release notes](#release-notes).                                             |
| `tauriReleaseNotesBackend()`, `defaultReleaseNotesBackend()`         | The `HxReleaseNotesBackend` on the crate; the one for the current environment.                                                                                                        |
| `provideTauriUpdater()`                                              | Let `HxUpdateService` of [helix-app](HELIX-APP.md#update-service-and-app-info) update the app through Tauri.                                                                          |
| `provideHxTauriStorage()`, `tauriStorageBackend()`                   | Keep the settings in a file, see [Settings file](#settings-file).                                                                                                                     |
| `tauriUpdateBackend()`, `defaultUpdateBackend()`                     | The `HxUpdateBackend` on the Tauri plugins; the one for the current environment.                                                                                                      |
| `isTauri()`                                                          | Whether the app runs inside a Tauri webview.                                                                                                                                          |
| `HX_IPC_INVOKE`, `HX_IPC_LISTEN`, `HX_IPC_CHANNEL`                   | Call commands, listen to events and open channels, see [IPC](#ipc).                                                                                                                   |
| `provideHxIpc({ sample?, expose? })`, `hxSampleBackend(options)`     | Choose the IPC: Tauri, or sample answers in a browser, see [Browser sample](#browser-sample).                                                                                         |
| `eventSignal(event, options?)`                                       | The last payload of a backend event as a signal, see [Events as a signal](#events-as-a-signal).                                                                                       |
| `HxCommandError`, `isHxCommandError()`                               | A failed command.                                                                                                                                                                     |
| `HELIX_TAURI_VERSION`                                                | The version of the package.                                                                                                                                                           |

Without `provideTauriUpdater()` the update service uses `noopUpdateBackend` and never finds an update.

## IPC

Three injection tokens reach the Rust side of the app. They need no provider, and they load `@tauri-apps/api` on the first call.

| Token            | Type          | Purpose                                                                       |
| ---------------- | ------------- | ----------------------------------------------------------------------------- |
| `HX_IPC_INVOKE`  | `HxInvokeFn`  | `(command, args?)`: call a command.                                           |
| `HX_IPC_LISTEN`  | `HxListenFn`  | `(event, handler)`: the handler gets the payload; the result stops listening. |
| `HX_IPC_CHANNEL` | `HxChannelFn` | `(onMessage)`: an `HxIpcChannel` to pass to a command as an argument.         |

```ts
@Service()
export class Downloads {
  private readonly invoke = inject(HX_IPC_INVOKE);
  private readonly listen = inject(HX_IPC_LISTEN);
  private readonly channel = inject(HX_IPC_CHANNEL);

  async download(url: string, onProgress: (percent: number) => void): Promise<string> {
    const onEvent = await this.channel<number>(onProgress);
    return this.invoke<string>("download", { url, onEvent });
  }

  onRemoved(handler: (id: number) => void): Promise<() => void> {
    return this.listen<number>("download-removed", handler);
  }
}
```

### Events as a signal

`eventSignal<T>(event, { initialValue?, injector? })` returns a `Signal<T | undefined>` with the last payload. It listens through `HX_IPC_LISTEN` and stops when the injector is destroyed, also when that happens before the registration finished. It needs an injection context or `options.injector`. A rejected registration leaves the initial value.

```ts
@Component({/* … */})
export class Downloads {
  readonly removed = eventSignal<number>("download-removed");
  readonly progress = eventSignal<number>("download-progress", { initialValue: 0 });
}
```

### Errors of a command

`HX_IPC_INVOKE` rejects only with `HxCommandError`, which has `command`, `code`, `message` and `detail`:

| The command fails with       | `code`    | `message`                          | `detail`   |
| ---------------------------- | --------- | ---------------------------------- | ---------- |
| `{ code, message, detail? }` | as sent   | as sent                            | as sent    |
| a string                     | `unknown` | the string                         | none       |
| anything else                | `unknown` | of the `Error`, else a general one | that value |

```ts
try {
  await this.invoke("open_note", { id });
} catch (error) {
  if (isHxCommandError(error) && error.code === "not-found") return null;
  throw error;
}
```

Outside Tauri a command also rejects with code `unknown`; `HX_IPC_LISTEN` and `HX_IPC_CHANNEL` reject with the error of `@tauri-apps/api`. Check `isTauri()` first, or provide another implementation.

### Tauri setup

1. Register the commands in `src-tauri/src/lib.rs`. Return `CommandResult<T>` of the [crate](#the-crate-tauri-plugin-helix); its `CommandError` serialises to `{ code, message, detail }` and keeps its code:

   ```rust
   use tauri_plugin_helix::{CommandError, CommandResult};

   #[tauri::command]
   async fn download(url: String, on_event: tauri::ipc::Channel<u8>) -> CommandResult<String> {
       if url.is_empty() {
           return Err(CommandError::new("invalid-url", "the url is empty"));
       }
       // …
   }

   tauri::Builder::default()
       .invoke_handler(tauri::generate_handler![download])
   ```

2. Allow events for the window in `src-tauri/capabilities/default.json`; `core:default` contains the permission to listen. The app's own commands and channels need no permission.

   ```json
   {
     "identifier": "default",
     "windows": ["main"],
     "permissions": ["core:default"]
   }
   ```

3. Keep `ipc: http://ipc.localhost` in `connect-src` of the [content security policy](#content-security-policy).

### Browser sample

In a browser (`ng serve`, a demo build, screenshots) the app has no Rust side. `provideHxIpc({ sample })` picks the IPC at startup: inside Tauri the tokens are the Tauri ones and `sample` is never called; outside, they answer from the sample backend. Without `sample`, every command outside Tauri rejects with an error that says the app runs outside Tauri.

`hxSampleBackend({ answers, fixed?, delay? })` builds the backend. `answers` maps a command to a function of its arguments (sync or async); `fixed` maps a command to a value that every call gets as a `structuredClone`; `delay` (ms, default 0) is waited before every answer. A handler gets channel arguments it can `send` on. `emit(event, payload)` reaches `HX_IPC_LISTEN` handlers, `set(command, value)` replaces a fixed answer, `calls` records the calls. A command without an answer rejects with `HxUnansweredCommandError` and its name is added to `failures`, also when the caller swallows the error.

`sample` may be a function that returns a promise of the backend, so the sample data is a lazy chunk. `expose: true` puts the backend on `window.__hxIpc` (for a lazy sample after its first call).

The three setups side by side:

```ts
// Tauri: nothing to provide; the tokens load @tauri-apps/api on the first call.
bootstrapApplication(App, { providers: [] });

// Browser sample: the same app on sample answers.
bootstrapApplication(App, {
  providers: [
    provideHxIpc({
      sample: () => import("./sample").then((m) => m.sampleBackend), // hxSampleBackend({ fixed: { … } })
      expose: true,
    }),
  ],
});

// Test: see below.
TestBed.configureTestingModule({ providers: [provideHxIpcMock({ load: [1] })] });
```

### Tests

Replace a token with `useValue`; Tauri is then never loaded:

```ts
const invoke = vi.fn<() => Promise<string>>().mockResolvedValue("/tmp/file");
TestBed.configureTestingModule({ providers: [{ provide: HX_IPC_INVOKE, useValue: invoke }] });
```

A test that wants answers, a record of the calls and events uses the mock of the entry `@gravionlabs/helix-tauri/testing`. It imports nothing from `@tauri-apps/*` or Vitest, and the main entry does not import it. `provideHxIpcMock(answers?)` provides `HxIpcMock` and the three tokens on it:

```ts
import { provideHxIpcMock, HxIpcMock } from "@gravionlabs/helix-tauri/testing";

TestBed.configureTestingModule({ providers: [provideHxIpcMock()] });
const mock = TestBed.inject(HxIpcMock);
mock.answer("load", [1]);

expect(await TestBed.inject(Notes).load()).toEqual([1]);
expect(mock.calls("load")).toEqual([{ folder: "inbox" }]);
```

| Member                         | Purpose                                                                                                                 |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `answer(command, valueOrFn)`   | The answer of a command. A function gets the arguments and may return a promise or throw.                               |
| `fail(command, error)`         | The command rejects with an `HxCommandError` (`{ code, message, detail? }`).                                            |
| `calls(command)`, `commands()` | The arguments of every call of a command, in order; every called command.                                               |
| `emit(event, payload)`         | Calls the handlers registered through `HX_IPC_LISTEN`, also those of `eventSignal`. `listeners(event)` is their number. |
| `reset()`                      | Clears answers, calls and listeners.                                                                                    |

A command without an answer rejects with an `HxCommandError` of code `no-answer` that names the command. A channel handler gets the channel argument and calls `send(message)` on it:

```ts
import type { HxIpcRegistryChannel } from "@gravionlabs/helix-tauri";

mock.answer("download", (args: { onEvent: HxIpcRegistryChannel<number> }) => {
  args.onEvent.send(50);
  return "/tmp/file";
});
```

`HxIpcRegistry` of the main entry is the class under `HxIpcMock`; it is internal, for other fake backends.

## Zoom

`provideHxTauriZoom()` makes the zoom of `HxZoom` the zoom of the webview, as the zoom of the browser: sharper than a CSS zoom and without layout side effects. Inside Tauri it provides `HX_ZOOM_BACKEND` as `tauriZoomBackend()`, which calls `getCurrentWebview().setZoom(percent / 100)` (the module is loaded on first use). Outside Tauri the CSS backend stays and no `@tauri-apps/*` module is loaded.

```ts
bootstrapApplication(App, { providers: [provideHxTauriZoom()] });
```

The webview needs a permission in `src-tauri/capabilities/default.json`; `core:default` does not include it:

```json
{
  "identifier": "default",
  "windows": ["main"],
  "permissions": ["core:default", "core:webview:allow-set-webview-zoom"]
}
```

Without it `apply` rejects with the message of Tauri, and `HxZoom` reports it.

## Settings file

`provideHxTauriStorage()` keeps the documents of `HX_STORAGE_BACKEND` of [helix-app](HELIX-APP.md#storage-backends), and so the settings of [`HxSettingsStore`](HELIX-APP.md#settings-store), in files. The app code is the same in both environments: inside Tauri the store writes `settings.json`, in a browser it writes `localStorage` (the default of helix-app stays, and no `@tauri-apps/*` module is loaded).

```ts
bootstrapApplication(App, {
  providers: [provideHxTauriStorage(), provideHxSettingsStore({ token: AppSettings, defaults, sanitize })],
});
```

`settings.json` lies in the app config directory (`app_config_dir()` of Tauri): `~/.config/<bundle identifier>/` on Linux, `~/Library/Application Support/<bundle identifier>/` on macOS, `%APPDATA%\<bundle identifier>\` on Windows. A document of another key is the file `<key>.json` next to it. Inside Tauri a key is 1 to 64 characters of `a-z`, `0-9` and `-`; another key is rejected, although `localStorage` takes it in a browser. The file is JSON with an indent of two spaces.

The backend calls the [storage commands](#storage-commands) of the crate, so the app needs both:

1. The registered plugin, see [the crate](#the-crate-tauri-plugin-helix):

   ```rust
   tauri::Builder::default()
       .plugin(tauri_plugin_helix::init())
   ```

2. The permission `helix:default` in `src-tauri/capabilities/default.json`:

   ```json
   {
     "identifier": "default",
     "windows": ["main"],
     "permissions": ["core:default", "helix:default"]
   }
   ```

Without them a read or write rejects with the message of Tauri, as an `HxCommandError`. `tauriStorageBackend()` is the backend itself. A file that is no JSON object is read as `damaged`.

### Edits from outside

When someone edits `settings.json` while the app runs, e.g. the user in an editor, the signals of the store follow, without code in the app: `watch` of the backend calls `storage_watch` and listens to the event `helix://storage-changed` of the [storage commands](#storage-commands). Listening needs `core:default`, as above.

- The delay is up to about one second: the crate checks the file once a second.
- What the app itself writes is not reported. A change of the app that is not written yet wins over the edit.
- A damaged edit (no JSON object) leaves the signals as they are and the store writes nothing, until the file is valid again. When the file was already damaged at the start, the signals follow a valid edit, but the store writes again only after the app restarts.
- A `watch` that fails, e.g. with a crate that does not have the commands yet, is logged to the console; reading and writing still work.

## Release notes

`provideTauriReleaseNotes()` is the backend of the [release notes](HELIX-APP.md#release-notes) of helix-app: inside Tauri it calls the [release notes command](#release-notes-command) of the crate, which reads the releases of the app's GitHub repository. Outside Tauri it lists nothing and throws nothing. The network is used only when the notes are opened.

```ts
bootstrapApplication(App, {
  providers: [
    provideTauriAppInfo(),
    provideTauriReleaseNotes(),
    provideHxReleaseNotes({ releasesUrl: "https://github.com/<owner>/<repo>/releases" }),
  ],
});
```

The app calls `announce()` and, to open links, provides `HX_RELEASE_NOTES_LINK_OPENER`, both as described in [helix-app](HELIX-APP.md#release-notes). The app needs two things more:

1. The registration with the repository, `owner/name` of a public repository on GitHub. Only Rust names it, so the webview cannot choose another one:

   ```rust
   tauri::Builder::default()
       .plugin(
           tauri_plugin_helix::Builder::default()
               .repository("<owner>/<repo>")
               .build(),
       )
   ```

2. The permission `helix:default` in `src-tauri/capabilities/default.json`:

   ```json
   {
     "identifier": "default",
     "windows": ["main"],
     "permissions": ["core:default", "helix:default"]
   }
   ```

## Window size and position

A window opens with the size of `tauri.conf.json` unless the app restores the one the user left. `tauri-plugin-window-state` does that; the Helix apps do not use it yet. The plugin is an app dependency, not part of `tauri-plugin-helix`, so the app adds it itself. Use the 2.x line for Tauri 2 (`2.5.1` at the time of writing; the newest release is a 3.x alpha).

1. The Cargo dependency in `src-tauri/Cargo.toml`:

   ```toml
   [dependencies]
   tauri-plugin-window-state = "2"
   ```

2. The registration in `tauri::Builder`, next to `tauri_plugin_helix::init()`:

   ```rust
   use tauri_plugin_window_state::StateFlags;

   tauri::Builder::default()
       .plugin(tauri_plugin_helix::init())
       .plugin(
           tauri_plugin_window_state::Builder::default()
               .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
               .build(),
       )
   ```

3. The permission `window-state:default` in `src-tauri/capabilities/default.json`; it allows the plugin to save and restore the state of the window:

   ```json
   {
     "identifier": "default",
     "windows": ["main"],
     "permissions": ["core:default", "window-state:default"]
   }
   ```

The state flags say what is kept. `SIZE`, `POSITION` and `MAXIMIZED` are the ones an app wants. Leave out `VISIBLE`: an app that starts hidden in the tray would then show its window at start. The plugin restores the state when a window is created and saves it when the app closes.

The state restores the window, not the layout inside it. The arrangement of the panes, the sidebar and the tabs is the job of `HxLayoutState` of [helix-app](HELIX-APP.md), which the app keeps in its own storage.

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

### Storage commands

Four commands keep a JSON document, such as the settings, in the file `<key>.json` of the app config directory (`app_config_dir()` of Tauri, e.g. `~/.config/<bundle identifier>/settings.json` on Linux). The permission `helix:default` allows them.

| Command                         | Arguments        | Result                                                                                        |
| ------------------------------- | ---------------- | --------------------------------------------------------------------------------------------- |
| `plugin:helix\|storage_read`    | `key`            | The text of `<key>.json`; `null` when the file does not exist                                 |
| `plugin:helix\|storage_write`   | `key`, `content` | Replaces `<key>.json`; creates the directory when it is missing                               |
| `plugin:helix\|storage_watch`   | `key`            | Starts the event `helix://storage-changed` for `<key>.json`; calling it again changes nothing |
| `plugin:helix\|storage_unwatch` | `key`            | Stops it, unless another webview watches the key too                                          |

- `key` is 1 to 64 characters of `a-z`, `0-9` and `-`.
- `content` is the text of a JSON object of at most 1 MiB.
- `storage_read` does not check the text, so the caller can tell a damaged file. Bytes that are no UTF-8 become U+FFFD.
- A write goes to a temporary file that is synced and renamed, so the file is always the old document or the complete new one. After an error the old file is unchanged.
- While a key is watched, `helix://storage-changed` with the payload `{ "key": "<key>" }` goes to all windows when the content of the file differs from what the plugin last read or wrote: after an edit, a replace by rename, a creation or a deletion. A `storage_write`, or the same bytes again, gives no event.
- The plugin checks the watched files once a second, in one thread that exists only while a key is watched. A file that cannot be read is logged to stderr and tried again.

They fail with a [`CommandError`](#commanderror) of the code `invalid-key`, `invalid-content` or `io`:

```ts
await this.invoke<void>("plugin:helix|storage_write", { key: "settings", content: JSON.stringify(settings) });
const text = await this.invoke<string | null>("plugin:helix|storage_read", { key: "settings" });
```

### Release notes command

On desktop, Android and iOS. The permission `helix:default` allows it.

| Command                       | Arguments                  | Result                                               |
| ----------------------------- | -------------------------- | ---------------------------------------------------- |
| `plugin:helix\|release_notes` | `since`: a version or none | `[{ version, notes }]` of the releases, newest first |

- The repository is the one of `Builder::repository`, see [Release notes](#release-notes); the command has no argument for it.
- It reads the newest 30 releases of the repository, without a token, so GitHub limits the number of requests per hour and address.
- With `since` (`1.4.0`, a leading `v` is accepted) only newer releases are listed, without it all of them.
- Drafts, pre-releases (marked as one, or with a tag such as `v1.5.0-rc.1`) and tags that are no version `major.minor.patch` are left out.
- `notes` is the Markdown of the release body after its first line that starts with `## [`: the header of the changelog and the version heading that git-cliff writes are left out. A body without such a line stays as it is.
- The request takes at most 20 seconds, and an answer of more than 8 MiB is refused.

It fails with a [`CommandError`](#commanderror) of the code `no-repository`, `invalid-repository`, `invalid-version`, `network` (also an error status of GitHub), `invalid-answer` or `failed`.

### Update commands

On desktop the plugin has two commands. They do not exist in a mobile build.

| Command                        | Arguments                                   | Result                                                                                                 |
| ------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `plugin:helix\|update_check`   | none                                        | `{ version, currentVersion, notes, date }` of a newer version, which the plugin keeps; `null` for none |
| `plugin:helix\|update_install` | `onProgress`: a channel of `number \| null` | Downloads and installs the kept version and restarts the app                                           |

The channel gets the percent from 0 to 100, or `null` while the size of the download is unknown. Both commands fail with a message (a string). After a failed install the version stays kept: call `update_install` again, without a new check.

After the install the app restarts:

- On macOS, inside an `.app` bundle, `update_install` starts a detached `/bin/sh` helper that waits until the app has ended and then runs `/usr/bin/open <bundle>`, and exits the app. Tauri's own restart opens a second instance while the old one still runs, which gives a second Dock icon.
- Outside a bundle, and on Linux and Windows, it is `app.restart()`.
- When the helper cannot be started, the app stays open and the command fails with a message that the update is installed and the app has to be restarted by hand.

The app writes three things:

1. The registration. The plugin sets `tauri-plugin-updater` up itself, so the app does not add it. `provideTauriUpdater()` calls `plugin:helix|update_check` and `plugin:helix|update_install`, so the app needs no JS updater or process plugin and no permission of `tauri-plugin-updater`.

   ```rust
   tauri::Builder::default()
       .plugin(tauri_plugin_helix::init())
   ```

2. The permission `helix:default` in `src-tauri/capabilities/default.json`; it allows both commands, and the [storage commands](#storage-commands):

   ```json
   {
     "identifier": "default",
     "windows": ["main"],
     "permissions": ["core:default", "helix:default"]
   }
   ```

3. The config of the updater in `src-tauri/tauri.conf.json`. Without it the app starts, and both commands fail with a message that says it is missing.

   ```json
   {
     "plugins": {
       "updater": {
         "endpoints": ["https://github.com/<owner>/<repo>/releases/latest/download/latest.json"],
         "pubkey": "<public key of `tauri signer generate`>"
       }
     }
   }
   ```

An RC build does not update itself: the updater is not set up and both commands fail with a message that says so. A build is RC when its bundle identifier ends in `.rc`. An explicit channel wins over the identifier:

```rust
use tauri_plugin_helix::UpdateChannel;

tauri::Builder::default()
    .plugin(tauri_plugin_helix::Builder::default().channel(UpdateChannel::Rc).build())
```

### `CommandError`

`CommandError { code, message, detail }` is the error a command returns, and `CommandResult<T>` is `Result<T, CommandError>`. `CommandError::new(code, message)` has no detail (serialised as `null`); `.with_detail(value)` adds a `serde_json::Value`. `Display` prints the message. It arrives in the webview as `HxCommandError`:

```rust
use tauri_plugin_helix::{CommandError, CommandResult};

#[tauri::command]
fn open_note(id: u32) -> CommandResult<String> {
    notes::find(id).ok_or_else(|| {
        CommandError::new("not-found", "no such note").with_detail(serde_json::json!({ "id": id }))
    })
}
```

```ts
try {
  await this.invoke<string>("open_note", { id });
} catch (error) {
  if (isHxCommandError(error) && error.code === "not-found") return null; // error.detail is { id }
  throw error;
}
```
