//! Tauri 2 plugin of Helix. This skeleton has no commands yet.

mod error;

pub use error::{CommandError, CommandResult};

use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

/// Builds the plugin `helix`; register it with `tauri::Builder::plugin`.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("helix").build()
}

#[cfg(test)]
mod tests {
    #[test]
    fn registers_on_the_mock_builder_and_builds_the_app() {
        let app = tauri::test::mock_builder()
            .plugin(super::init())
            .build(tauri::test::mock_context(tauri::test::noop_assets()))
            .expect("the app builds with the plugin");
        drop(app);
    }
}
