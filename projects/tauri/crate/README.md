# tauri-plugin-helix

Tauri 2 plugin of Helix. `tauri_plugin_helix::init()` returns the plugin `helix`; it has no commands yet.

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
