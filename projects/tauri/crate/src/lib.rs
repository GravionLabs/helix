//! Tauri 2 plugin of Helix: the storage commands, the release notes command, the updater
//! commands (desktop only) and the error of a command.

mod error;
mod releases;
mod storage;
mod storage_watch;
#[cfg(desktop)]
mod update;

pub use error::{CommandError, CommandResult};
#[cfg(desktop)]
pub use update::{UpdateChannel, UpdateInfo};

use tauri::{plugin::TauriPlugin, Manager, RunEvent, Runtime};

/// Builds the plugin `helix` with the default options; register it with `tauri::Builder::plugin`.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::default().build()
}

/// Builds the plugin `helix` with options.
#[derive(Debug, Default)]
pub struct Builder {
    repository: Option<String>,
    #[cfg(desktop)]
    channel: Option<UpdateChannel>,
}

impl Builder {
    /// Names the public GitHub repository of the app as `owner/name`; `release_notes` reads its
    /// releases. Without it the command fails.
    #[must_use]
    pub fn repository(mut self, repository: impl Into<String>) -> Self {
        self.repository = Some(repository.into());
        self
    }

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
        tauri::plugin::Builder::new("helix")
            .invoke_handler(tauri::generate_handler![
                storage::storage_read,
                storage::storage_write,
                storage::storage_watch,
                storage::storage_unwatch,
                releases::release_notes,
                #[cfg(desktop)]
                update::update_check,
                #[cfg(desktop)]
                update::update_install
            ])
            .setup(move |app, _api| {
                app.manage(storage::AppStorage::new(app));
                app.manage(releases::Repository(self.repository));
                #[cfg(desktop)]
                update::setup(app, self.channel)?;
                Ok(())
            })
            .on_event(|app, event| {
                if let RunEvent::Exit = event {
                    app.state::<storage::AppStorage>().stop();
                }
            })
            .build()
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{json, Value};
    use tauri::{
        ipc::{CallbackFn, InvokeBody},
        test::{get_ipc_response, mock_builder, mock_context, noop_assets, INVOKE_KEY},
        utils::acl::ExecutionContext,
        webview::InvokeRequest,
        WebviewWindowBuilder,
    };

    /// Calls a command of the plugin from a webview that may call it; returns its error.
    fn error_of(command: &str, args: Value) -> Value {
        let command = format!("plugin:helix|{command}");
        let mut context = mock_context(noop_assets());
        context
            .runtime_authority_mut()
            .__allow_command(command.clone(), ExecutionContext::Local);
        let app = mock_builder()
            .plugin(super::init())
            .build(context)
            .expect("the app builds with the plugin");
        let webview = WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .expect("the window builds");
        let url = if cfg!(windows) {
            "http://tauri.localhost"
        } else {
            "tauri://localhost"
        };
        let request = InvokeRequest {
            cmd: command,
            callback: CallbackFn(0),
            error: CallbackFn(1),
            url: url.parse().unwrap(),
            body: InvokeBody::Json(args),
            headers: Default::default(),
            invoke_key: INVOKE_KEY.into(),
        };
        get_ipc_response(&webview, request).expect_err("the command fails")
    }

    #[test]
    fn the_storage_commands_are_registered_and_refuse_an_invalid_key() {
        let error = error_of("storage_read", json!({ "key": "../x" }));
        assert_eq!(error["code"], "invalid-key", "{error}");
        let error = error_of("storage_write", json!({ "key": "../x", "content": "{}" }));
        assert_eq!(error["code"], "invalid-key", "{error}");
        let error = error_of("storage_watch", json!({ "key": "../x" }));
        assert_eq!(error["code"], "invalid-key", "{error}");
        let error = error_of("storage_unwatch", json!({ "key": "../x" }));
        assert_eq!(error["code"], "invalid-key", "{error}");
    }

    #[test]
    fn the_default_permission_set_allows_the_storage_commands() {
        let permissions = include_str!("../permissions/default.toml");
        assert!(permissions.contains("\"allow-storage-read\""));
        assert!(permissions.contains("\"allow-storage-write\""));
        assert!(permissions.contains("\"allow-storage-watch\""));
        assert!(permissions.contains("\"allow-storage-unwatch\""));
    }

    #[test]
    fn the_release_notes_command_needs_a_repository_that_the_webview_cannot_name() {
        let args = json!({ "since": null, "repository": "GravionLabs/helix" });
        let error = error_of("release_notes", args);
        assert_eq!(error["code"], "no-repository", "{error}");
    }

    #[test]
    fn the_default_permission_set_allows_the_release_notes_command() {
        let permissions = include_str!("../permissions/default.toml");
        assert!(permissions.contains("\"allow-release-notes\""));
    }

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
