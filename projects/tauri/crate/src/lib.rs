//! Tauri 2 plugin of Helix: the updater commands (desktop only) and the error of a command.

mod error;
#[cfg(desktop)]
mod update;

pub use error::{CommandError, CommandResult};
#[cfg(desktop)]
pub use update::{UpdateChannel, UpdateInfo};

use tauri::{plugin::TauriPlugin, Runtime};

/// Builds the plugin `helix` with the default options; register it with `tauri::Builder::plugin`.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::default().build()
}

/// Builds the plugin `helix` with options.
#[derive(Debug, Default)]
pub struct Builder {
    #[cfg(desktop)]
    channel: Option<UpdateChannel>,
}

impl Builder {
    /// Sets the release channel of the app. Without it, the app is an RC build when its bundle
    /// identifier ends in `.rc`.
    #[cfg(desktop)]
    #[must_use]
    pub fn channel(mut self, channel: UpdateChannel) -> Self {
        self.channel = Some(channel);
        self
    }

    /// Builds the plugin; register it with `tauri::Builder::plugin`.
    pub fn build<R: Runtime>(self) -> TauriPlugin<R> {
        let builder = tauri::plugin::Builder::new("helix");
        #[cfg(desktop)]
        let builder = builder
            .invoke_handler(tauri::generate_handler![
                update::update_check,
                update::update_install
            ])
            .setup(move |app, _api| update::setup(app, self.channel));
        builder.build()
    }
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

    #[test]
    fn the_default_permission_set_allows_the_update_commands() {
        let permissions = include_str!("../permissions/default.toml");
        assert!(permissions.contains("\"allow-update-check\""));
        assert!(permissions.contains("\"allow-update-install\""));
    }
}
