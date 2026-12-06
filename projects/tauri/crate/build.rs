const COMMANDS: &[&str] = &["update_check", "update_install"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).build();
}
