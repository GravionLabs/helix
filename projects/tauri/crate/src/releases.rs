//! The command `release_notes`: the notes of the recent releases of the app's GitHub repository.
//! The app names the repository on the `Builder`; the webview cannot choose it. Read-only, without
//! a token, so only public repositories. Choosing and cutting the releases ([`notes_since`]) is a
//! function of the answer text, apart from the request ([`fetch`]).

use std::{cmp::Reverse, sync::Arc, time::Duration};

use serde::{Deserialize, Serialize};
use tauri::State;
use ureq::tls::TlsConfig;

use crate::{CommandError, CommandResult};

/// The answer of the API is read only up to here; each release names all its files.
const MAX_ANSWER_BYTES: u64 = 8 * 1024 * 1024;
/// For the whole request, from the connect to the end of the body.
const TIMEOUT: Duration = Duration::from_secs(20);

/// The GitHub repository `owner/name` the app named, if any.
pub(crate) struct Repository(pub(crate) Option<String>);

/// The notes of one release.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub(crate) struct ReleaseNote {
    version: String,
    /// Markdown.
    notes: String,
}

#[derive(Deserialize)]
struct ListedRelease {
    tag_name: String,
    draft: bool,
    prerelease: bool,
    body: Option<String>,
}

/// The notes of the recent releases newer than the version `since` (all of them without one),
/// newest first. Reaches the network.
#[tauri::command]
pub(crate) async fn release_notes(
    repository: State<'_, Repository>,
    since: Option<String>,
) -> CommandResult<Vec<ReleaseNote>> {
    let url = releases_url(repository.0.as_deref())?;
    tauri::async_runtime::spawn_blocking(move || notes_since(&fetch(&url)?, since.as_deref()))
        .await
        .map_err(|e| CommandError::new("failed", format!("the request did not finish: {e}")))?
}

/// The address of the newest releases of `repository`; older ones are on the releases page.
fn releases_url(repository: Option<&str>) -> CommandResult<String> {
    let repository = repository.ok_or_else(|| {
        CommandError::new(
            "no-repository",
            "the app named no repository; set it with tauri_plugin_helix::Builder::repository",
        )
    })?;
    // Nothing that would change the path or the query of the address.
    let is_part = |part: &str| {
        !matches!(part, "" | "." | "..")
            && part
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))
    };
    match repository.split_once('/') {
        Some((owner, name)) if is_part(owner) && is_part(name) => Ok(format!(
            "https://api.github.com/repos/{owner}/{name}/releases?per_page=30"
        )),
        _ => Err(CommandError::new(
            "invalid-repository",
            format!("not a repository of the form owner/name: {repository}"),
        )),
    }
}

/// The body of the answer to `url`, limited in size and time. An error status is an error.
fn fetch(url: &str) -> CommandResult<String> {
    // rustls marks `ring` deprecated for its missing post-quantum key exchange; see ADR 0052.
    #[allow(deprecated)]
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(TIMEOUT))
        // GitHub refuses a request without one.
        .user_agent("tauri-plugin-helix")
        .tls_config(
            TlsConfig::builder()
                .unversioned_rustls_crypto_provider(provider)
                .build(),
        )
        .build()
        .into();
    agent
        .get(url)
        .header("Accept", "application/vnd.github+json")
        .call()
        .and_then(|mut answer| {
            answer
                .body_mut()
                .with_config()
                .limit(MAX_ANSWER_BYTES)
                .read_to_string()
        })
        .map_err(|e| CommandError::new("network", e.to_string()))
}

/// The notes of the releases of `answer` that are newer than `since`, newest first, without drafts,
/// pre-releases and tags that are no version.
fn notes_since(answer: &str, since: Option<&str>) -> CommandResult<Vec<ReleaseNote>> {
    let releases: Vec<ListedRelease> = serde_json::from_str(answer).map_err(|e| {
        CommandError::new(
            "invalid-answer",
            format!("the answer is no list of releases: {e}"),
        )
    })?;
    let since = since
        .map(|v| {
            order(v)
                .ok_or_else(|| CommandError::new("invalid-version", format!("not a version: {v}")))
        })
        .transpose()?;
    let mut found: Vec<_> = releases
        .into_iter()
        .filter(|release| !release.draft && !release.prerelease)
        .filter_map(|release| {
            let tag = &release.tag_name;
            let version = tag.strip_prefix('v').unwrap_or(tag);
            // A tag such as `v1.2.0-rc.1` is a pre-release, also when it is not marked as one.
            let key = order(version).filter(|&(.., released)| released)?;
            since.is_none_or(|since| key > since).then(|| {
                let note = ReleaseNote {
                    version: version.to_string(),
                    notes: notes_of(release.body.as_deref().unwrap_or_default()),
                };
                (key, note)
            })
        })
        .collect();
    found.sort_by_key(|(key, _)| Reverse(*key));
    Ok(found.into_iter().map(|(_, note)| note).collect())
}

/// The sections of a release body: git-cliff puts the header of the changelog and a heading with
/// the version and date before them, which the view does not repeat.
fn notes_of(body: &str) -> String {
    let lines: Vec<&str> = body.lines().collect();
    let start = lines
        .iter()
        .position(|line| line.starts_with("## ["))
        .map_or(0, |heading| heading + 1);
    lines[start..].join("\n").trim().to_string()
}

/// What a version `[v]major.minor.patch[-pre][+build]` is ordered by. The last part is `false` for
/// a pre-release, which comes before its release.
fn order(version: &str) -> Option<(u64, u64, u64, bool)> {
    let version = version.strip_prefix('v').unwrap_or(version);
    let version = version.split_once('+').map_or(version, |(v, _)| v);
    let (numbers, pre) = match version.split_once('-') {
        Some((numbers, _)) => (numbers, true),
        None => (version, false),
    };
    let mut parts = numbers.split('.').map(|part| part.parse::<u64>().ok());
    let found = (parts.next()??, parts.next()??, parts.next()??, !pre);
    parts.next().is_none().then_some(found)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{json, Value};

    fn listed(tag: &str, draft: bool, prerelease: bool, body: &str) -> Value {
        json!({ "tag_name": tag, "draft": draft, "prerelease": prerelease, "body": body })
    }

    fn answer() -> String {
        json!([
            listed("v1.9.0", false, false, "nine"),
            listed(
                "v1.10.0",
                false,
                false,
                "# Changelog\r\n\r\n---\r\n\r\n## [1.10.0](https://x) - 2026-12-01\r\n\r\n### Added\r\n- ten\r\n\r\n"
            ),
            listed("v1.11.0", true, false, "draft"),
            listed("v1.12.0", false, true, "marked as pre-release"),
            listed("v1.13.0-rc.1", false, false, "pre-release by its tag"),
            listed("nightly", false, false, "no version"),
            listed("v2.0", false, false, "no version"),
            { "tag_name": "1.8.0", "draft": false, "prerelease": false, "body": null },
        ])
        .to_string()
    }

    fn note(version: &str, notes: &str) -> ReleaseNote {
        ReleaseNote {
            version: version.into(),
            notes: notes.into(),
        }
    }

    #[test]
    fn the_newer_releases_are_listed_newest_first_and_cut_to_their_sections() {
        // 1.10.0 is newer than 1.9.0: numbers, not text.
        for since in ["1.8.0", "v1.8.0", "1.8.0+7", "1.9.0-rc.1"] {
            let found = notes_since(&answer(), Some(since)).unwrap();
            assert_eq!(found[0], note("1.10.0", "### Added\n- ten"), "{since}");
            assert_eq!(found[1], note("1.9.0", "nine"), "{since}");
        }
        assert_eq!(notes_since(&answer(), Some("1.8.0")).unwrap().len(), 2);
        assert_eq!(notes_since(&answer(), Some("1.10.0")), Ok(vec![]));
    }

    #[test]
    fn without_a_version_every_published_release_is_listed() {
        assert_eq!(
            notes_since(&answer(), None),
            Ok(vec![
                note("1.10.0", "### Added\n- ten"),
                note("1.9.0", "nine"),
                note("1.8.0", ""),
            ])
        );
    }

    #[test]
    fn an_answer_or_a_version_that_cannot_be_read_is_an_error() {
        for answer in [r#"{"message":"rate limit"}"#, "", "[{}]"] {
            let error = notes_since(answer, None).unwrap_err();
            assert_eq!(error.code, "invalid-answer", "{answer}");
        }
        for since in ["", "x", "1.2", "1.2.3.4"] {
            let error = notes_since("[]", Some(since)).unwrap_err();
            assert_eq!(error.code, "invalid-version", "{since}");
        }
    }

    #[test]
    fn the_address_is_of_the_named_repository_only() {
        assert_eq!(
            releases_url(Some("GravionLabs/nixe.app")).unwrap(),
            "https://api.github.com/repos/GravionLabs/nixe.app/releases?per_page=30"
        );
        assert_eq!(releases_url(None).unwrap_err().code, "no-repository");
        for repository in ["", "nixe", "a/", "/b", "a/b/c", "a/..", "a/b?x=1", "a/b#"] {
            let error = releases_url(Some(repository)).unwrap_err();
            assert_eq!(error.code, "invalid-repository", "{repository}");
        }
    }
}
