const COMMANDS: &[&str] = &[
    "storage_read",
    "storage_write",
    "storage_watch",
    "storage_unwatch",
    "release_notes",
    "update_check",
    "update_install",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).build();
}
