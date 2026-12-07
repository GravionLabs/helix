//! The error of a command: serialised as `{ code, message, detail }`, which the
//! npm package `@gravionlabs/helix-tauri` reads as `HxCommandError`.

use std::fmt;

use serde::Serialize;
use serde_json::Value;

/// The error a `#[tauri::command]` returns. It reaches the webview as
/// `{ "code": …, "message": …, "detail": … }`; a missing detail is `null`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct CommandError {
    /// A stable, machine-readable code such as `not-found`.
    pub code: String,
    /// A message for logs and developers; not translated.
    pub message: String,
    /// Optional data of the failure.
    pub detail: Option<Value>,
}

/// The result of a command.
pub type CommandResult<T> = Result<T, CommandError>;

impl CommandError {
    /// An error with a code and a message, without detail.
    pub fn new(code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
            detail: None,
        }
    }

    /// Adds the detail of the error.
    #[must_use]
    pub fn with_detail(mut self, detail: impl Into<Value>) -> Self {
        self.detail = Some(detail.into());
        self
    }
}

impl fmt::Display for CommandError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}

impl std::error::Error for CommandError {}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn serialises_as_the_shared_fixture() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../src/lib/ipc/command-error.fixture.json"
        );
        let fixture: Value =
            serde_json::from_str(&std::fs::read_to_string(path).expect("the fixture exists"))
                .expect("the fixture is JSON");
        let error = CommandError::new("not-found", "m").with_detail(json!({ "id": 1 }));
        assert_eq!(serde_json::to_value(&error).unwrap(), fixture);
    }

    #[test]
    fn a_missing_detail_is_null() {
        let value = serde_json::to_value(CommandError::new("c", "m")).unwrap();
        assert_eq!(
            value,
            json!({ "code": "c", "message": "m", "detail": null })
        );
    }

    #[test]
    fn displays_the_message() {
        assert_eq!(
            CommandError::new("c", "went wrong").to_string(),
            "went wrong"
        );
    }

    #[tauri::command]
    fn failing(fail: bool) -> CommandResult<u8> {
        if fail {
            Err(CommandError::new("failed", "it failed"))
        } else {
            Ok(1)
        }
    }

    #[test]
    fn a_command_returns_command_result() {
        let _handler: fn(tauri::ipc::Invoke<tauri::Wry>) -> bool =
            tauri::generate_handler![failing];
        assert_eq!(failing(false).unwrap(), 1);
        assert_eq!(failing(true).unwrap_err().code, "failed");
    }
}
