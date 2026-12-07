# tauri-plugin-helix

Tauri 2 plugin of Helix. `tauri_plugin_helix::init()` returns the plugin `helix`. Its commands
`storage_read` and `storage_write` keep JSON documents in the config directory of the app,
`storage_watch` and `storage_unwatch` report edits of them from outside, see
[Storage commands](../../../docs/HELIX-TAURI.md#storage-commands); `update_check` and
`update_install` update a desktop app, see
[Update commands](../../../docs/HELIX-TAURI.md#update-commands).

```rust
tauri::Builder::default().plugin(tauri_plugin_helix::init())
```

## Building

On Linux the crate needs the Tauri system libraries (webkit2gtk 4.1), see
<https://tauri.app/start/prerequisites/#linux>.

```sh
cargo test --workspace --locked
cargo clippy --workspace --locked -- -D warnings
cargo fmt --all --check
```
