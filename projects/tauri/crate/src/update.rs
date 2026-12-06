//! The updater commands: `update_check` asks for a newer version and keeps it, `update_install`
//! downloads and installs the kept version and restarts the app.

use std::{
    error::Error,
    future::Future,
    sync::{Mutex, MutexGuard, PoisonError},
};

use serde::Serialize;
use tauri::{ipc::Channel, plugin::Plugin, AppHandle, Manager, Runtime, State};
use tauri_plugin_updater::{Update, UpdaterExt};

const RC_BUILD: &str = "The RC build does not update itself; install the next RC by hand";
const NOT_CONFIGURED: &str =
    "The updater is not configured; add plugins.updater to the Tauri configuration";
const NO_UPDATE: &str = "There is no update to install; check for updates first";

/// The release channel of an app. Only a stable build updates itself.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum UpdateChannel {
    /// A release: the updater is on.
    Stable,
    /// A release candidate: the updater is off.
    Rc,
}

/// The channel of an app with this bundle identifier: RC when it ends in `.rc`.
fn channel_of_identifier(identifier: &str) -> UpdateChannel {
    if identifier.ends_with(".rc") {
        UpdateChannel::Rc
    } else {
        UpdateChannel::Stable
    }
}

/// A newer version than the running app.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    /// The version of the update.
    pub version: String,
    /// The version of the running app.
    pub current_version: String,
    /// The release notes.
    pub notes: Option<String>,
    /// The release date.
    pub date: Option<String>,
}

/// Whether the app can update itself, or the message that says why not.
#[derive(Debug, Clone, Copy)]
pub(crate) struct Availability(Result<(), &'static str>);

impl Availability {
    fn ensure(self) -> Result<(), String> {
        self.0.map_err(String::from)
    }
}

/// The update of the last check. Only `update_check` writes it.
pub(crate) struct PendingUpdate<U = Update>(Mutex<Option<U>>);

impl<U> Default for PendingUpdate<U> {
    fn default() -> Self {
        Self(Mutex::new(None))
    }
}

impl<U> PendingUpdate<U> {
    fn lock(&self) -> MutexGuard<'_, Option<U>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

/// What the commands need of an update; the seam for tests without a network.
trait Installable: Clone {
    fn info(&self) -> UpdateInfo;

    /// `on_chunk` gets the length of each chunk and the length of the whole download, if known.
    fn download_and_install(
        &self,
        on_chunk: impl FnMut(usize, Option<u64>) + Send,
    ) -> impl Future<Output = Result<(), String>> + Send;
}

impl Installable for Update {
    fn info(&self) -> UpdateInfo {
        UpdateInfo {
            version: self.version.clone(),
            current_version: self.current_version.clone(),
            notes: self.body.clone(),
            date: self.date.map(|date| date.to_string()),
        }
    }

    async fn download_and_install(
        &self,
        on_chunk: impl FnMut(usize, Option<u64>) + Send,
    ) -> Result<(), String> {
        Update::download_and_install(self, on_chunk, || {})
            .await
            .map_err(|error| error.to_string())
    }
}

/// Keeps the result of a check (also that there is no update) and describes it.
fn store_checked<U: Installable>(
    pending: &PendingUpdate<U>,
    update: Option<U>,
) -> Option<UpdateInfo> {
    let info = update.as_ref().map(Installable::info);
    *pending.lock() = update;
    info
}

/// Installs a clone of the pending update, which stays pending for a retry.
async fn install_pending<U: Installable>(
    pending: &PendingUpdate<U>,
    send: impl FnMut(Option<u8>) + Send,
) -> Result<(), String> {
    let update = pending.lock().clone();
    let update = update.ok_or(NO_UPDATE)?;
    update.download_and_install(progress(send)).await
}

/// Turns the chunks of a download into the percent, from 0 to 100, and sends each value once;
/// `None` while the length of the download is unknown.
fn progress(mut send: impl FnMut(Option<u8>) + Send) -> impl FnMut(usize, Option<u64>) + Send {
    let mut downloaded: u64 = 0;
    let mut last = None;
    move |chunk, total| {
        downloaded = downloaded.saturating_add(chunk as u64);
        let percent = total.filter(|total| *total > 0).map(|total| {
            let percent = u128::from(downloaded) * 100 / u128::from(total);
            percent.min(100) as u8
        });
        if last.is_none() && percent.is_some_and(|percent| percent > 0) {
            send(Some(0));
        }
        if last != Some(percent) {
            send(percent);
            last = Some(percent);
        }
    }
}

/// Sends the percent on the channel. The webview may be gone; the install goes on then.
fn send_to(channel: Channel<Option<u8>>) -> impl FnMut(Option<u8>) + Send {
    move |percent| {
        let _ = channel.send(percent);
    }
}

/// Sets the state of the commands up and, on a stable build, the updater.
///
/// The updater plugin is initialised here and not with `app.plugin(..)`: Tauri holds the lock of
/// its plugin store while it sets a plugin up, so registering another one from here deadlocks.
/// Without an entry in the store the webview cannot call `plugin:updater|…`; the commands of this
/// crate only need the state the initialisation sets.
pub(crate) fn setup<R: Runtime>(
    app: &AppHandle<R>,
    channel: Option<UpdateChannel>,
) -> Result<(), Box<dyn Error>> {
    let channel = channel.unwrap_or_else(|| channel_of_identifier(&app.config().identifier));
    let availability = match (channel, app.config().plugins.0.get("updater")) {
        (UpdateChannel::Rc, _) => Err(RC_BUILD),
        (UpdateChannel::Stable, None) => Err(NOT_CONFIGURED),
        (UpdateChannel::Stable, Some(config)) => {
            let mut updater = tauri_plugin_updater::Builder::new().build::<R>();
            updater.initialize(app, config.clone())?;
            Ok(())
        }
    };
    app.manage(Availability(availability));
    app.manage(PendingUpdate::<Update>::default());
    Ok(())
}

/// Asks for a newer version; `None` when the app is up to date.
#[tauri::command]
pub(crate) async fn update_check<R: Runtime>(
    app: AppHandle<R>,
    availability: State<'_, Availability>,
    pending: State<'_, PendingUpdate>,
) -> Result<Option<UpdateInfo>, String> {
    availability.ensure()?;
    let updater = app.updater().map_err(|error| error.to_string())?;
    let update = updater.check().await.map_err(|error| error.to_string())?;
    Ok(store_checked(&pending, update))
}

/// Downloads and installs the update of the last check and restarts the app. After a failure the
/// update is still pending, so the next call tries again without a check.
#[tauri::command]
pub(crate) async fn update_install<R: Runtime>(
    app: AppHandle<R>,
    availability: State<'_, Availability>,
    pending: State<'_, PendingUpdate>,
    on_progress: Channel<Option<u8>>,
) -> Result<(), String> {
    availability.ensure()?;
    install_pending(&pending, send_to(on_progress)).await?;
    app.restart()
}

#[cfg(test)]
mod tests {
    use std::sync::{
        atomic::{AtomicUsize, Ordering},
        Arc,
    };

    use serde_json::json;
    use tauri::{
        async_runtime::block_on,
        test::{mock_builder, mock_context, noop_assets, MockRuntime},
        App,
    };

    use super::*;
    use crate::Builder;

    /// An update whose first `failures` installs fail.
    #[derive(Clone)]
    struct FakeUpdate {
        version: &'static str,
        failures: usize,
        calls: Arc<AtomicUsize>,
        chunks: Vec<usize>,
        total: Option<u64>,
    }

    impl FakeUpdate {
        fn new(version: &'static str, failures: usize) -> Self {
            Self {
                version,
                failures,
                calls: Arc::default(),
                chunks: vec![],
                total: None,
            }
        }
    }

    impl Installable for FakeUpdate {
        fn info(&self) -> UpdateInfo {
            UpdateInfo {
                version: self.version.into(),
                current_version: "1.0.0".into(),
                notes: None,
                date: None,
            }
        }

        async fn download_and_install(
            &self,
            mut on_chunk: impl FnMut(usize, Option<u64>) + Send,
        ) -> Result<(), String> {
            for chunk in &self.chunks {
                on_chunk(*chunk, self.total);
            }
            if self.calls.fetch_add(1, Ordering::SeqCst) < self.failures {
                Err("the download failed".into())
            } else {
                Ok(())
            }
        }
    }

    fn install(pending: &PendingUpdate<FakeUpdate>) -> Result<(), String> {
        block_on(install_pending(pending, |_| {}))
    }

    fn sent(chunks: &[usize], total: Option<u64>) -> Vec<Option<u8>> {
        let pending = PendingUpdate::default();
        let update = FakeUpdate {
            chunks: chunks.to_vec(),
            total,
            ..FakeUpdate::new("2.0.0", 0)
        };
        store_checked(&pending, Some(update));
        let mut sent = vec![];
        block_on(install_pending(&pending, |percent| sent.push(percent))).unwrap();
        sent
    }

    fn app(
        identifier: &str,
        updater_config: Option<serde_json::Value>,
        builder: Builder,
    ) -> App<MockRuntime> {
        let mut context = mock_context(noop_assets());
        context.config_mut().identifier = identifier.into();
        if let Some(config) = updater_config {
            let plugins = &mut context.config_mut().plugins.0;
            plugins.insert("updater".into(), config);
        }
        mock_builder()
            .plugin(builder.build())
            .build(context)
            .expect("the app builds with the plugin")
    }

    fn updater_config() -> Option<serde_json::Value> {
        Some(json!({ "endpoints": [], "pubkey": "key" }))
    }

    fn call_check(app: &App<MockRuntime>) -> Result<Option<UpdateInfo>, String> {
        block_on(update_check(app.handle().clone(), app.state(), app.state()))
    }

    fn call_install(app: &App<MockRuntime>) -> Result<(), String> {
        block_on(update_install(
            app.handle().clone(),
            app.state(),
            app.state(),
            Channel::new(|_| Ok(())),
        ))
    }

    /// Whether the updater is set up: `updater()` panics without its state.
    fn has_updater(app: &App<MockRuntime>) -> bool {
        let handle = app.handle().clone();
        std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let _ = handle.updater_builder();
        }))
        .is_ok()
    }

    #[test]
    fn a_failed_install_is_retried_without_a_check() {
        let pending = PendingUpdate::default();
        let update = FakeUpdate::new("2.0.0", 1);
        let calls = update.calls.clone();
        store_checked(&pending, Some(update));

        assert_eq!(install(&pending), Err("the download failed".into()));
        assert_eq!(pending.lock().as_ref().unwrap().version, "2.0.0");
        assert_eq!(install(&pending), Ok(()));
        assert_eq!(calls.load(Ordering::SeqCst), 2);
    }

    #[test]
    fn an_install_without_a_pending_update_fails() {
        assert_eq!(
            install(&PendingUpdate::default()),
            Err("There is no update to install; check for updates first".into())
        );
    }

    #[test]
    fn a_check_returns_and_keeps_the_update() {
        let pending = PendingUpdate::default();
        let info = store_checked(&pending, Some(FakeUpdate::new("2.0.0", 0)));
        assert_eq!(info.unwrap().version, "2.0.0");
        assert!(pending.lock().is_some());
    }

    #[test]
    fn a_check_without_a_newer_version_returns_null_and_clears_the_pending_update() {
        let pending = PendingUpdate::default();
        store_checked(&pending, Some(FakeUpdate::new("2.0.0", 0)));
        let info = store_checked(&pending, None);
        assert_eq!(serde_json::to_value(info).unwrap(), json!(null));
        assert!(pending.lock().is_none());
    }

    #[test]
    fn a_poisoned_pending_update_is_recovered() {
        let pending = Arc::new(PendingUpdate::default());
        store_checked(&pending, Some(FakeUpdate::new("2.0.0", 0)));
        let poisoner = pending.clone();
        let result = std::thread::spawn(move || {
            let _guard = poisoner.0.lock().unwrap();
            panic!("poison the lock");
        })
        .join();
        assert!(result.is_err() && pending.0.is_poisoned());
        assert_eq!(install(&pending), Ok(()));
    }

    #[test]
    fn the_progress_goes_from_0_to_100_when_the_length_is_known() {
        assert_eq!(
            sent(&[50, 50, 1, 99], Some(200)),
            [Some(0), Some(25), Some(50), Some(100)]
        );
        assert_eq!(sent(&[10], Some(10)), [Some(0), Some(100)]);
        assert_eq!(sent(&[1, 999], Some(1000)), [Some(0), Some(100)]);
    }

    #[test]
    fn the_progress_is_null_when_the_length_is_unknown() {
        assert_eq!(sent(&[50, 50], None), [None]);
        assert_eq!(sent(&[50], Some(0)), [None]);
    }

    #[test]
    fn the_progress_never_exceeds_100() {
        assert_eq!(sent(&[30], Some(10)), [Some(0), Some(100)]);
    }

    #[test]
    fn a_failing_progress_channel_does_not_abort_the_install() {
        let pending = PendingUpdate::default();
        let update = FakeUpdate {
            chunks: vec![5, 5],
            total: Some(10),
            ..FakeUpdate::new("2.0.0", 0)
        };
        let installs = update.calls.clone();
        store_checked(&pending, Some(update));
        let sends = Arc::new(AtomicUsize::new(0));
        let counter = sends.clone();
        let channel = Channel::new(move |_| {
            counter.fetch_add(1, Ordering::SeqCst);
            Err(tauri::Error::WebviewNotFound)
        });
        assert_eq!(
            block_on(install_pending(&pending, send_to(channel))),
            Ok(())
        );
        assert_eq!(sends.load(Ordering::SeqCst), 3);
        assert_eq!(installs.load(Ordering::SeqCst), 1);
    }

    #[test]
    fn the_info_serialises_in_camel_case() {
        let info = UpdateInfo {
            version: "2.0.0".into(),
            current_version: "1.0.0".into(),
            notes: Some("Fixes".into()),
            date: None,
        };
        assert_eq!(
            serde_json::to_value(info).unwrap(),
            json!({ "version": "2.0.0", "currentVersion": "1.0.0", "notes": "Fixes", "date": null })
        );
    }

    #[test]
    fn the_channel_is_rc_when_the_identifier_ends_in_rc() {
        for (identifier, channel) in [
            ("dev.helix.app.rc", UpdateChannel::Rc),
            ("dev.helix.app", UpdateChannel::Stable),
            ("dev.rc.app", UpdateChannel::Stable),
            ("dev.helix.arc", UpdateChannel::Stable),
            ("", UpdateChannel::Stable),
        ] {
            assert_eq!(channel_of_identifier(identifier), channel, "{identifier}");
        }
    }

    #[test]
    fn an_rc_identifier_has_no_updater_and_both_commands_say_so() {
        let app = app("dev.helix.app.rc", updater_config(), Builder::default());
        assert!(!has_updater(&app));
        assert_eq!(call_check(&app), Err(RC_BUILD.into()));
        assert_eq!(call_install(&app), Err(RC_BUILD.into()));
    }

    #[test]
    fn a_stable_identifier_has_the_updater() {
        let app = app("dev.helix.app", updater_config(), Builder::default());
        assert!(has_updater(&app));
        // Reaches the updater, which has no endpoints to ask.
        let error = call_check(&app).unwrap_err();
        assert!(error.contains("endpoints"), "{error}");
        assert_eq!(call_install(&app), Err(NO_UPDATE.into()));
    }

    #[test]
    fn an_explicit_channel_wins_over_the_identifier() {
        let rc = Builder::default().channel(UpdateChannel::Rc);
        let rc = app("dev.helix.app", updater_config(), rc);
        assert!(!has_updater(&rc));
        assert_eq!(call_check(&rc), Err(RC_BUILD.into()));

        let stable = Builder::default().channel(UpdateChannel::Stable);
        let stable = app("dev.helix.app.rc", updater_config(), stable);
        assert!(has_updater(&stable));
    }

    #[test]
    fn a_stable_app_without_updater_config_starts_and_the_commands_say_so() {
        let app = app("dev.helix.app", None, Builder::default());
        assert!(!has_updater(&app));
        assert_eq!(call_check(&app), Err(NOT_CONFIGURED.into()));
        assert_eq!(call_install(&app), Err(NOT_CONFIGURED.into()));
    }
}
