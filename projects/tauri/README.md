# @gravionlabs/helix-tauri

The Tauri bindings of [`@gravionlabs/helix-app`](../app): the platform of the running app, its version, the
updater, the release notes and the IPC. Outside Tauri everything but the IPC is a no-op, so the same app also runs in a browser.
See [ADR 0036](../../docs/adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md).

```sh
pnpm add @gravionlabs/helix-tauri
```

```ts
import { providePlatform, provideTauriUpdater } from '@gravionlabs/helix-tauri';

bootstrapApplication(App, { providers: [providePlatform(), provideTauriUpdater()] });
```

| Export                                             | Purpose                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `providePlatform()`, `detectHxOs()`                | Set `data-platform` on the root element to the operating system, `web` outside Tauri. |
| `provideTauriAppInfo(options?)`                    | Version and channel of the running app as `HX_APP_INFO` of helix-app.                 |
| `readTauriVersion(fallback)`                       | The version of the running app, `fallback` outside Tauri.                             |
| `readTauriIdentifier(fallback)`                    | The bundle identifier of the running app, `fallback` outside Tauri.                   |
| `provideTauriUpdater()`                            | Let `HxUpdateService` of helix-app update the app through Tauri.                      |
| `provideTauriReleaseNotes()`                       | Let `HxReleaseNotesService` of helix-app read the releases of the app.                |
| `tauriUpdateBackend()`, `defaultUpdateBackend()`   | The update backend on the Tauri plugins; the one for the current environment.         |
| `HX_IPC_INVOKE`, `HX_IPC_LISTEN`, `HX_IPC_CHANNEL` | Call commands, listen to events and open channels.                                    |
| `HxCommandError`, `isHxCommandError()`             | A failed command.                                                                     |
| `isTauri()`                                        | Whether the app runs inside a Tauri webview.                                          |

## Peer dependencies

Required: `@angular/core` and `@angular/common` (`>=22`), `@gravionlabs/helix-app` and `@tauri-apps/api` (`>=2`).

Optional, for the updater only: `@tauri-apps/plugin-updater` and `@tauri-apps/plugin-process` (`>=2`).

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
