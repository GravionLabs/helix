//! The storage commands: `storage_read` and `storage_write` read and write a JSON document
//! `<key>.json` in the config directory of the app; `storage_watch` and `storage_unwatch` start
//! and stop the event for a change of it from outside.
//!
//! A write is atomic: the file is either the old document or the complete new one.

use std::{
    fs::{self, File, OpenOptions},
    io::{self, Write},
    path::{Path, PathBuf},
    process,
    sync::atomic::{AtomicU64, Ordering},
    time::Duration,
};

use serde_json::{json, Map, Value};
use tauri::{AppHandle, Emitter, Manager, Runtime, State, Webview};

use crate::{storage_watch::Watcher, CommandError, CommandResult};

const MAX_KEY_LENGTH: usize = 64;
const MAX_CONTENT_BYTES: usize = 1024 * 1024;

const WATCH_INTERVAL: Duration = Duration::from_secs(1);
const CHANGED_EVENT: &str = "helix://storage-changed";

/// The documents of a directory. Reads, writes and the checks of the watcher run one at a time.
pub(crate) struct Storage {
    pub(crate) watcher: Watcher,
}

impl Storage {
    /// The documents of the directory of `watcher`.
    pub(crate) fn new(watcher: Watcher) -> Self {
        Self { watcher }
    }

    /// The text of the document; `None` when the file does not exist. The text is not checked, so
    /// the caller can tell a damaged file; bytes that are no UTF-8 become U+FFFD.
    pub(crate) fn read(&self, key: &str) -> CommandResult<Option<String>> {
        let mut documents = self.watcher.lock();
        let bytes = read_document(self.watcher.dir(), key)?;
        documents.note(key, bytes.as_deref());
        Ok(bytes.map(|bytes| String::from_utf8_lossy(&bytes).into_owned()))
    }

    pub(crate) fn write(&self, key: &str, content: &str) -> CommandResult<()> {
        let mut documents = self.watcher.lock();
        write_document(self.watcher.dir(), key, content)?;
        documents.note(key, Some(content.as_bytes()));
        Ok(())
    }

    /// Reports changes of the document from outside until `owner` stops it.
    pub(crate) fn watch(&self, key: &str, owner: &str) -> CommandResult<()> {
        document_path(self.watcher.dir(), key)?;
        self.watcher
            .watch(key, owner)
            .map_err(|error| io_error("watch", key, &error))
    }

    pub(crate) fn unwatch(&self, key: &str, owner: &str) -> CommandResult<()> {
        document_path(self.watcher.dir(), key)?;
        self.watcher.unwatch(key, owner);
        Ok(())
    }
}

/// The storage of the app, or why it has none.
pub(crate) struct AppStorage(CommandResult<Storage>);

impl AppStorage {
    pub(crate) fn new<R: Runtime>(app: &AppHandle<R>) -> Self {
        Self(config_dir(app).map(|dir| {
            let app = app.clone();
            Storage::new(Watcher::new(dir, WATCH_INTERVAL, move |key| {
                if let Err(error) = app.emit(CHANGED_EVENT, json!({ "key": key })) {
                    let _ = writeln!(io::stderr(), "helix: could not emit a change: {error}");
                }
            }))
        }))
    }

    fn get(&self) -> CommandResult<&Storage> {
        self.0.as_ref().map_err(Clone::clone)
    }

    /// Ends the watching. Does not wait for the thread, which may be reading a file.
    pub(crate) fn stop(&self) {
        if let Ok(storage) = &self.0 {
            drop(storage.watcher.stop());
        }
    }
}

/// The bytes of `<dir>/<key>.json`; `None` when the file does not exist.
fn read_document(dir: &Path, key: &str) -> CommandResult<Option<Vec<u8>>> {
    let path = document_path(dir, key)?;
    match fs::read(&path) {
        Ok(bytes) => Ok(Some(bytes)),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(io_error("read", key, &error)),
    }
}

/// Replaces `<dir>/<key>.json` by `content`, a JSON object, and creates `dir` when missing. After
/// an error the old file is unchanged.
fn write_document(dir: &Path, key: &str, content: &str) -> CommandResult<()> {
    let path = document_path(dir, key)?;
    check_content(content)?;
    fs::create_dir_all(dir)
        .and_then(|()| replace(dir, key, &path, content))
        .map_err(|error| io_error("write", key, &error))
}

/// `<dir>/<key>.json`. The key check is what keeps the path inside `dir`.
fn document_path(dir: &Path, key: &str) -> CommandResult<PathBuf> {
    let valid = (1..=MAX_KEY_LENGTH).contains(&key.len())
        && key
            .bytes()
            .all(|byte| matches!(byte, b'a'..=b'z' | b'0'..=b'9' | b'-'));
    if !valid {
        return Err(CommandError::new(
            "invalid-key",
            format!("A storage key is 1 to {MAX_KEY_LENGTH} characters of a-z, 0-9 and -"),
        ));
    }
    Ok(dir.join(format!("{key}.json")))
}

fn check_content(content: &str) -> CommandResult<()> {
    if content.len() > MAX_CONTENT_BYTES {
        return Err(CommandError::new(
            "invalid-content",
            format!("The content is larger than {MAX_CONTENT_BYTES} bytes"),
        ));
    }
    serde_json::from_str::<Map<String, Value>>(content)
        .map(drop)
        .map_err(|error| {
            CommandError::new(
                "invalid-content",
                format!("The content is not a JSON object: {error}"),
            )
        })
}

fn io_error(action: &str, key: &str, error: &io::Error) -> CommandError {
    CommandError::new("io", format!("Could not {action} {key}.json: {error}"))
}

/// Writes a synced temporary file next to `path` and renames it over `path`. On an error the
/// temporary file is removed.
fn replace(dir: &Path, key: &str, path: &Path, content: &str) -> io::Result<()> {
    let (file, temporary) = create_temporary(dir, key)?;
    let result = write_synced(file, content).and_then(|()| fs::rename(&temporary, path));
    if result.is_err() {
        let _ = fs::remove_file(&temporary);
    }
    result
}

/// Takes the file, so it is closed before the rename.
fn write_synced(mut file: File, content: &str) -> io::Result<()> {
    file.write_all(content.as_bytes())?;
    file.sync_all()
}

/// Creates a new `.<key>.json.<pid>-<n>.tmp`. A name that exists, left by a crashed process of
/// the same id, is skipped.
fn create_temporary(dir: &Path, key: &str) -> io::Result<(File, PathBuf)> {
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let pid = process::id();
    loop {
        let n = COUNTER.fetch_add(1, Ordering::Relaxed);
        let path = dir.join(format!(".{key}.json.{pid}-{n}.tmp"));
        match OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(file) => return Ok((file, path)),
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists => {}
            Err(error) => return Err(error),
        }
    }
}

fn config_dir<R: Runtime>(app: &AppHandle<R>) -> CommandResult<PathBuf> {
    app.path()
        .app_config_dir()
        .map_err(|error| CommandError::new("io", format!("No config directory: {error}")))
}

/// Reads the document `key`; `None` when there is none.
#[tauri::command(async)]
pub(crate) fn storage_read(
    storage: State<'_, AppStorage>,
    key: String,
) -> CommandResult<Option<String>> {
    storage.get()?.read(&key)
}

/// Writes the document `key`.
#[tauri::command(async)]
pub(crate) fn storage_write(
    storage: State<'_, AppStorage>,
    key: String,
    content: String,
) -> CommandResult<()> {
    storage.get()?.write(&key, &content)
}

/// Starts the event `helix://storage-changed` for the document `key`.
#[tauri::command(async)]
pub(crate) fn storage_watch<R: Runtime>(
    webview: Webview<R>,
    storage: State<'_, AppStorage>,
    key: String,
) -> CommandResult<()> {
    storage.get()?.watch(&key, webview.label())
}

/// Stops the event for the document `key`, unless another webview watches it too.
#[tauri::command(async)]
pub(crate) fn storage_unwatch<R: Runtime>(
    webview: Webview<R>,
    storage: State<'_, AppStorage>,
    key: String,
) -> CommandResult<()> {
    storage.get()?.unwatch(&key, webview.label())
}

#[cfg(test)]
pub(crate) mod tests {
    use std::{sync::mpsc, thread, time::Duration};

    use super::*;

    /// A directory that does not exist yet and is removed at the end of the test.
    pub(crate) struct TestDir(pub(crate) PathBuf);

    impl TestDir {
        pub(crate) fn new() -> Self {
            static COUNTER: AtomicU64 = AtomicU64::new(0);
            let n = COUNTER.fetch_add(1, Ordering::Relaxed);
            let dir = std::env::temp_dir().join(format!("helix-storage-{}-{n}", process::id()));
            let _ = fs::remove_dir_all(&dir);
            Self(dir)
        }

        fn names(&self) -> Vec<String> {
            let mut names: Vec<_> = fs::read_dir(&self.0)
                .unwrap()
                .map(|entry| entry.unwrap().file_name().into_string().unwrap())
                .collect();
            names.sort();
            names
        }
    }

    impl Drop for TestDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn storage(dir: &TestDir) -> Storage {
        Storage::new(Watcher::new(dir.0.clone(), WATCH_INTERVAL, |_| {}))
    }

    /// A JSON object of exactly `length` bytes.
    fn object_of(length: usize) -> String {
        format!(r#"{{"a":"{}"}}"#, "x".repeat(length - 8))
    }

    #[test]
    fn a_written_document_reads_as_the_same_text() {
        let dir = TestDir::new();
        let text = "{ \"theme\": \"dark\",\n  \"name\": \"Jürg\" }\n";
        write_document(&dir.0, "settings", text).unwrap();
        assert_eq!(
            storage(&dir).read("settings").unwrap().as_deref(),
            Some(text)
        );
    }

    #[test]
    fn a_missing_file_or_directory_reads_as_none() {
        let dir = TestDir::new();
        assert_eq!(storage(&dir).read("settings"), Ok(None));
        write_document(&dir.0, "settings", "{}").unwrap();
        assert_eq!(storage(&dir).read("other"), Ok(None));
    }

    #[test]
    fn a_write_replaces_the_document_and_leaves_no_temporary_file() {
        let dir = TestDir::new();
        write_document(&dir.0, "settings", r#"{"long":"old content"}"#).unwrap();
        write_document(&dir.0, "settings", "{}").unwrap();
        assert_eq!(dir.names(), ["settings.json"]);
        assert_eq!(
            fs::read_to_string(dir.0.join("settings.json")).unwrap(),
            "{}"
        );
    }

    #[test]
    fn an_invalid_key_is_refused_and_creates_nothing() {
        let dir = TestDir::new();
        let long = "a".repeat(65);
        for key in [
            "", "/", "a/b", "/etc/x", "..", "../x", "a\\b", "Settings", "a.b", ".", "a b", "a_b",
            "ä", "a\0", "c:", &long,
        ] {
            let read = storage(&dir).read(key).unwrap_err();
            let write = write_document(&dir.0, key, "{}").unwrap_err();
            assert_eq!(read.code, "invalid-key", "{key:?}");
            assert_eq!(write.code, "invalid-key", "{key:?}");
            assert!(!dir.0.exists(), "{key:?}");
        }
    }

    #[test]
    fn the_longest_and_the_shortest_key_are_accepted() {
        let dir = TestDir::new();
        for key in ["a", "window-2", &"a".repeat(64)] {
            write_document(&dir.0, key, "{}").unwrap();
            assert_eq!(
                storage(&dir).read(key).unwrap().as_deref(),
                Some("{}"),
                "{key}"
            );
        }
    }

    #[test]
    fn invalid_content_is_refused_and_the_file_keeps_its_bytes() {
        let dir = TestDir::new();
        write_document(&dir.0, "settings", r#"{"old":1}"#).unwrap();
        let large = object_of(1_048_577);
        for content in [
            "[1]",
            "\"x\"",
            "1",
            "null",
            "",
            "{",
            "{\"a\":1,}",
            "{} {}",
            &large,
        ] {
            let error = write_document(&dir.0, "settings", content).unwrap_err();
            assert_eq!(error.code, "invalid-content");
            assert_eq!(
                fs::read_to_string(dir.0.join("settings.json")).unwrap(),
                r#"{"old":1}"#
            );
            assert_eq!(dir.names(), ["settings.json"]);
        }
    }

    #[test]
    fn content_of_1_mib_is_accepted() {
        let dir = TestDir::new();
        let content = object_of(1_048_576);
        assert_eq!(content.len(), 1_048_576);
        write_document(&dir.0, "settings", &content).unwrap();
    }

    #[test]
    fn a_failing_rename_leaves_no_temporary_file() {
        let dir = TestDir::new();
        fs::create_dir_all(dir.0.join("settings.json")).unwrap();
        let error = write_document(&dir.0, "settings", "{}").unwrap_err();
        assert_eq!(error.code, "io");
        assert_eq!(dir.names(), ["settings.json"]);
        assert!(dir.0.join("settings.json").is_dir());
    }

    #[test]
    fn a_config_directory_that_is_a_file_is_an_error() {
        let dir = TestDir::new();
        fs::write(&dir.0, "x").unwrap();
        let error = write_document(&dir.0, "settings", "{}").unwrap_err();
        assert_eq!(error.code, "io");
        fs::remove_file(&dir.0).unwrap();
    }

    #[test]
    fn a_damaged_file_reads_as_its_raw_text() {
        let dir = TestDir::new();
        fs::create_dir_all(&dir.0).unwrap();
        for (bytes, text) in [
            (&b"{\"a\": "[..], "{\"a\": "),
            (b"", ""),
            (b"{\xff", "{\u{fffd}"),
        ] {
            fs::write(dir.0.join("settings.json"), bytes).unwrap();
            assert_eq!(
                storage(&dir).read("settings").unwrap().as_deref(),
                Some(text)
            );
        }
    }

    #[test]
    fn a_reader_sees_only_complete_documents() {
        let dir = TestDir::new();
        let documents = [object_of(50_000), object_of(90_000)];
        write_document(&dir.0, "settings", &documents[0]).unwrap();
        thread::scope(|scope| {
            for document in &documents {
                scope.spawn(|| {
                    for _ in 0..20 {
                        write_document(&dir.0, "settings", document).unwrap();
                    }
                });
            }
            for _ in 0..200 {
                let text = storage(&dir).read("settings").unwrap().unwrap();
                assert!(documents.contains(&text), "{} bytes", text.len());
            }
        });
        assert_eq!(dir.names(), ["settings.json"]);
    }

    #[test]
    fn a_write_waits_for_the_write_before_it() {
        let dir = TestDir::new();
        let storage = storage(&dir);
        thread::scope(|scope| {
            let running = storage.watcher.lock();
            let (sender, receiver) = mpsc::channel();
            let (storage, path) = (&storage, &dir.0);
            scope.spawn(move || {
                storage.write("settings", "{}").unwrap();
                sender.send(()).unwrap();
            });
            let waiting = receiver.recv_timeout(Duration::from_millis(100));
            let written = path.exists();
            drop(running);
            assert!(waiting.is_err());
            assert!(!written);
            receiver.recv().unwrap();
        });
        assert_eq!(dir.names(), ["settings.json"]);
    }
}
