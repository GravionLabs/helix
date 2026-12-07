//! Notices a change of a storage document made by someone else, e.g. in an editor.
//!
//! One thread polls all watched documents; it exists only while a document is watched. The
//! plugin's own reads and writes hold the same lock as a check and tell what they saw, so they
//! are never taken for a change from outside.

use std::{
    collections::{hash_map::DefaultHasher, BTreeSet, HashMap},
    fs,
    hash::{Hash, Hasher},
    io::{self, Write},
    path::{Path, PathBuf},
    sync::{Arc, Condvar, Mutex, MutexGuard, PoisonError},
    thread::{self, JoinHandle},
    time::{Duration, SystemTime},
};

/// A file modified more recently is read at every check: a second edit could leave its modified
/// time, which has a resolution of up to two seconds, and its length as they are.
const SETTLED: Duration = Duration::from_secs(3);

/// The hash of the bytes of a document; `None` when the file does not exist.
type Content = Option<u64>;

/// The modified time and the length of a file; `None` when it does not exist.
type Stamp = Option<(SystemTime, u64)>;

pub(crate) struct Watcher(Arc<Shared>);

struct Shared {
    dir: PathBuf,
    interval: Duration,
    on_change: Box<dyn Fn(&str) + Send + Sync>,
    documents: Mutex<Documents>,
    wake: Condvar,
}

/// What the plugin knows of its documents. Holding the lock keeps the checks out.
#[derive(Default)]
pub(crate) struct Documents {
    by_key: HashMap<String, Document>,
    /// Set until the thread has seen that nothing is watched and ends.
    thread: Option<JoinHandle<()>>,
}

#[derive(Default)]
struct Document {
    /// Who watches it; empty when it is not watched.
    owners: BTreeSet<String>,
    /// What was last read, written or reported; `None` when that is not known.
    known: Option<Content>,
    /// The settled stamp of `known`; `None` makes the next check read the file.
    stamp: Option<Stamp>,
    /// The last check failed, and that was logged.
    failing: bool,
}

impl Watcher {
    /// Watches documents of `dir`; `on_change` gets the key of a changed one.
    pub(crate) fn new(
        dir: PathBuf,
        interval: Duration,
        on_change: impl Fn(&str) + Send + Sync + 'static,
    ) -> Self {
        Self(Arc::new(Shared {
            dir,
            interval,
            on_change: Box::new(on_change),
            documents: Mutex::default(),
            wake: Condvar::new(),
        }))
    }

    pub(crate) fn dir(&self) -> &Path {
        &self.0.dir
    }

    /// Keeps the checks out while the plugin reads or writes a document.
    pub(crate) fn lock(&self) -> MutexGuard<'_, Documents> {
        self.0.lock()
    }

    /// Starts watching `key`, a valid one, for `owner`; does nothing when `owner` already does.
    pub(crate) fn watch(&self, key: &str, owner: &str) -> io::Result<()> {
        let mut documents = self.lock();
        if documents.thread.is_none() {
            let shared = Arc::clone(&self.0);
            let thread = thread::Builder::new()
                .name("helix-storage-watch".into())
                .spawn(move || shared.run())?;
            documents.thread = Some(thread);
        }
        let document = documents.by_key.entry(key.into()).or_default();
        document.owners.insert(owner.into());
        if document.known.is_none() {
            document.check(&self.0.dir, key);
        }
        Ok(())
    }

    /// Stops watching `key` for `owner`; other owners still watch it.
    pub(crate) fn unwatch(&self, key: &str, owner: &str) {
        let mut documents = self.lock();
        if let Some(document) = documents.by_key.get_mut(key) {
            document.owners.remove(owner);
        }
        if !documents.any_watched() {
            self.0.wake.notify_all();
        }
    }

    /// Stops watching everything. The result is the thread, if any, which ends without delay.
    pub(crate) fn stop(&self) -> Option<JoinHandle<()>> {
        let mut documents = self.lock();
        for document in documents.by_key.values_mut() {
            document.owners.clear();
        }
        self.0.wake.notify_all();
        documents.thread.take()
    }
}

impl Documents {
    /// The plugin has just read or written `bytes`; `None` when the file does not exist.
    pub(crate) fn note(&mut self, key: &str, bytes: Option<&[u8]>) {
        let document = self.by_key.entry(key.into()).or_default();
        document.known = Some(bytes.map(hash));
        document.stamp = None;
    }

    fn any_watched(&self) -> bool {
        self.by_key.values().any(|d| !d.owners.is_empty())
    }
}

impl Shared {
    fn lock(&self) -> MutexGuard<'_, Documents> {
        self.documents
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
    }

    fn run(&self) {
        let mut documents = self.lock();
        while documents.any_watched() {
            documents = self
                .wake
                .wait_timeout(documents, self.interval)
                .unwrap_or_else(PoisonError::into_inner)
                .0;
            let changed: Vec<String> = documents
                .by_key
                .iter_mut()
                .filter(|(_, document)| !document.owners.is_empty())
                .filter_map(|(key, document)| document.check(&self.dir, key).then(|| key.clone()))
                .collect();
            // Without the lock: the callback may take long, or use the plugin.
            drop(documents);
            for key in &changed {
                (self.on_change)(key);
            }
            documents = self.lock();
        }
        // Under the lock that saw nothing watched, so a later `watch` starts a new thread.
        documents.thread = None;
    }
}

impl Document {
    /// Whether the file differs from what is known, which it then no longer does. An error is
    /// logged, once until a check succeeds, and changes nothing.
    fn check(&mut self, dir: &Path, key: &str) -> bool {
        match self.try_check(&dir.join(format!("{key}.json"))) {
            Ok(changed) => {
                self.failing = false;
                changed
            }
            Err(error) => {
                if !self.failing {
                    // Not `eprintln!`, which panics when stderr is closed.
                    let _ = writeln!(io::stderr(), "helix: could not check {key}.json: {error}");
                }
                self.failing = true;
                false
            }
        }
    }

    fn try_check(&mut self, path: &Path) -> io::Result<bool> {
        // Before the read: an edit in between gives another stamp at the next check.
        let stamp = match existing(fs::metadata(path))? {
            Some(metadata) => Some((metadata.modified()?, metadata.len())),
            None => None,
        };
        if self.stamp == Some(stamp) {
            return Ok(false);
        }
        let content = existing(fs::read(path))?.map(|bytes| hash(&bytes));
        self.stamp = is_settled(stamp).then_some(stamp);
        let before = self.known.replace(content);
        Ok(before.is_some_and(|known| known != content))
    }
}

fn is_settled(stamp: Stamp) -> bool {
    stamp.is_some_and(|(modified, _)| modified.elapsed().is_ok_and(|age| age > SETTLED))
}

fn existing<T>(result: io::Result<T>) -> io::Result<Option<T>> {
    match result {
        Ok(value) => Ok(Some(value)),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error),
    }
}

fn hash(bytes: &[u8]) -> u64 {
    let mut hasher = DefaultHasher::new();
    bytes.hash(&mut hasher);
    hasher.finish()
}

#[cfg(test)]
mod tests {
    use std::sync::mpsc::{self, Receiver};

    use super::*;
    use crate::storage::{tests::TestDir, Storage};

    const INTERVAL: Duration = Duration::from_millis(5);
    /// Long enough for many checks.
    const QUIET: Duration = Duration::from_millis(100);

    /// A storage with a fast watcher on a directory with `settings.json`.
    struct Fixture {
        storage: Storage,
        changes: Receiver<String>,
        dir: TestDir,
    }

    impl Fixture {
        fn new() -> Self {
            let dir = TestDir::new();
            fs::create_dir_all(&dir.0).unwrap();
            fs::write(dir.0.join("settings.json"), "{}").unwrap();
            let (sender, changes) = mpsc::channel();
            let storage = Storage::new(Watcher::new(dir.0.clone(), INTERVAL, move |key| {
                let _ = sender.send(key.into());
            }));
            Self {
                storage,
                changes,
                dir,
            }
        }

        fn watching(key: &str) -> Self {
            let fixture = Self::new();
            fixture.storage.watch(key, "main").unwrap();
            fixture
        }

        fn path(&self, key: &str) -> PathBuf {
            self.dir.0.join(format!("{key}.json"))
        }

        /// Writes in place. The lock keeps a check from seeing the truncated file.
        fn edit(&self, key: &str, content: &str) {
            let _lock = self.storage.watcher.lock();
            fs::write(self.path(key), content).unwrap();
        }

        /// Exactly one change is reported.
        fn assert_change(&self, key: &str) {
            let change = self.changes.recv_timeout(Duration::from_secs(2));
            assert_eq!(change.as_deref(), Ok(key));
            self.assert_quiet();
        }

        fn assert_quiet(&self) {
            assert!(self.changes.recv_timeout(QUIET).is_err());
        }

        fn has_thread(&self) -> bool {
            self.storage.watcher.lock().thread.is_some()
        }

        fn wait_for_end(&self) {
            for _ in 0..400 {
                if !self.has_thread() {
                    return;
                }
                thread::sleep(INTERVAL);
            }
            panic!("the thread still runs");
        }
    }

    impl Drop for Fixture {
        fn drop(&mut self) {
            if let Some(thread) = self.storage.watcher.stop() {
                thread.join().unwrap();
            }
        }
    }

    #[test]
    fn an_edit_is_reported_once_and_a_write_of_the_plugin_is_not() {
        let fixture = Fixture::watching("settings");
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.assert_change("settings");
        fixture.storage.write("settings", r#"{"a":2}"#).unwrap();
        fixture.assert_quiet();
        fixture.edit("settings", r#"{"a":3}"#);
        fixture.assert_change("settings");
    }

    #[test]
    fn the_plugin_can_read_and_write_all_the_time_without_a_report() {
        let fixture = Fixture::watching("settings");
        thread::scope(|scope| {
            scope.spawn(|| {
                for n in 0..100 {
                    let content = format!(r#"{{"n":{n}}}"#);
                    fixture.storage.write("settings", &content).unwrap();
                }
            });
            scope.spawn(|| {
                for _ in 0..500 {
                    fixture.storage.read("settings").unwrap();
                }
            });
        });
        fixture.assert_quiet();
    }

    #[test]
    fn a_failed_write_does_not_hide_an_edit() {
        let fixture = Fixture::watching("settings");
        fixture.storage.write("settings", "[1]").unwrap_err();
        fixture.assert_quiet();
        fixture.edit("settings", "[1]");
        fixture.assert_change("settings");
    }

    #[test]
    fn a_replace_by_rename_a_deletion_and_a_creation_are_reported() {
        let fixture = Fixture::watching("settings");
        let temporary = fixture.dir.0.join("settings.json~");
        fs::write(&temporary, r#"{"a":1}"#).unwrap();
        fs::rename(&temporary, fixture.path("settings")).unwrap();
        fixture.assert_change("settings");
        fs::remove_file(fixture.path("settings")).unwrap();
        fixture.assert_change("settings");
        fixture.edit("settings", "{}");
        fixture.assert_change("settings");
    }

    #[test]
    fn the_same_bytes_again_are_not_reported() {
        let fixture = Fixture::watching("settings");
        fixture.edit("settings", "{}");
        fixture.assert_quiet();
    }

    #[test]
    fn an_edit_of_the_same_length_is_reported() {
        let fixture = Fixture::watching("settings");
        for content in ["{1", "{2", "{3"] {
            fixture.edit("settings", content);
            fixture.assert_change("settings");
        }
    }

    #[test]
    fn a_file_with_an_old_modified_time_is_read_again_only_when_that_changes() {
        let dir = TestDir::new();
        fs::create_dir_all(&dir.0).unwrap();
        let path = dir.0.join("settings.json");
        let write = |content: &str, modified: SystemTime| {
            fs::write(&path, content).unwrap();
            let file = fs::OpenOptions::new().write(true).open(&path).unwrap();
            file.set_modified(modified).unwrap();
        };
        let old = SystemTime::now() - Duration::from_secs(60);
        let mut document = Document::default();
        write("{1", old);
        assert!(!document.try_check(&path).unwrap());
        write("{2", old);
        assert!(!document.try_check(&path).unwrap());
        write("{2", old - Duration::from_secs(60));
        assert!(document.try_check(&path).unwrap());
    }

    #[test]
    fn an_unwatched_key_is_not_reported() {
        let fixture = Fixture::watching("settings");
        fixture.storage.read("other").unwrap();
        fixture.edit("other", "{}");
        fixture.assert_quiet();
        fixture.storage.unwatch("settings", "main").unwrap();
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.assert_quiet();
    }

    #[test]
    fn an_edit_between_the_read_and_the_watch_is_reported() {
        let fixture = Fixture::new();
        fixture.storage.read("settings").unwrap();
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.storage.watch("settings", "main").unwrap();
        fixture.assert_change("settings");
    }

    #[test]
    fn two_watches_report_a_change_once_and_one_unwatch_ends_both() {
        let fixture = Fixture::watching("settings");
        fixture.storage.watch("settings", "main").unwrap();
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.assert_change("settings");
        fixture.storage.unwatch("settings", "main").unwrap();
        fixture.wait_for_end();
    }

    #[test]
    fn an_unwatch_of_one_window_leaves_the_watch_of_another() {
        let fixture = Fixture::watching("settings");
        fixture.storage.watch("settings", "second").unwrap();
        fixture.storage.unwatch("settings", "main").unwrap();
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.assert_change("settings");
        fixture.storage.unwatch("settings", "second").unwrap();
        fixture.wait_for_end();
    }

    #[test]
    fn the_thread_runs_only_while_a_key_is_watched() {
        let fixture = Fixture::new();
        assert!(!fixture.has_thread());
        for _ in 0..2 {
            fixture.storage.watch("settings", "main").unwrap();
            fixture.storage.watch("other", "main").unwrap();
            fixture.storage.unwatch("settings", "main").unwrap();
            thread::sleep(QUIET);
            assert!(fixture.has_thread());
            fixture.storage.unwatch("other", "main").unwrap();
            fixture.wait_for_end();
        }
        fixture.storage.watch("settings", "main").unwrap();
        fixture.storage.watcher.stop().unwrap().join().unwrap();
        fixture.edit("settings", r#"{"a":1}"#);
        fixture.assert_quiet();
    }

    #[test]
    fn a_stop_does_not_wait_for_the_interval() {
        let dir = TestDir::new();
        let watcher = Watcher::new(dir.0.clone(), Duration::from_secs(3600), |_| {});
        watcher.watch("settings", "main").unwrap();
        watcher.stop().unwrap().join().unwrap();
    }

    #[test]
    fn a_file_that_cannot_be_read_stops_neither_the_thread_nor_the_other_keys() {
        let fixture = Fixture::watching("settings");
        fixture.storage.watch("other", "main").unwrap();
        // A directory has metadata and cannot be read.
        {
            let _lock = fixture.storage.watcher.lock();
            fs::remove_file(fixture.path("settings")).unwrap();
            fs::create_dir(fixture.path("settings")).unwrap();
        }
        fixture.assert_quiet();
        fixture.edit("other", "{}");
        fixture.assert_change("other");
        {
            let _lock = fixture.storage.watcher.lock();
            fs::remove_dir(fixture.path("settings")).unwrap();
            fs::write(fixture.path("settings"), r#"{"a":1}"#).unwrap();
        }
        fixture.assert_change("settings");
    }

    #[test]
    fn the_callback_can_use_the_storage() {
        let dir = TestDir::new();
        let (sender, changes) = mpsc::channel();
        let storage = Arc::new_cyclic(|weak: &std::sync::Weak<Storage>| {
            let weak = weak.clone();
            Storage::new(Watcher::new(dir.0.clone(), INTERVAL, move |key| {
                let text = weak.upgrade().unwrap().read(key).unwrap();
                sender.send(text).unwrap();
            }))
        });
        storage.watch("settings", "main").unwrap();
        fs::create_dir_all(&dir.0).unwrap();
        fs::write(dir.0.join("new"), "{}").unwrap();
        fs::rename(dir.0.join("new"), dir.0.join("settings.json")).unwrap();
        let text = changes.recv_timeout(Duration::from_secs(2)).unwrap();
        assert_eq!(text.as_deref(), Some("{}"));
        storage.watcher.stop().unwrap().join().unwrap();
    }
}
