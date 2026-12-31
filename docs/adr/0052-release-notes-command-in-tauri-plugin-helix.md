# ADR 0052: Release notes command in tauri-plugin-helix

- Status: Proposed
- Date: 2026-12-31
- Issues: #1814

## Context

helix-app has a view of release notes with an injected backend (ADR 0051). An app on Tauri reads the releases of its
GitHub repository with code of its own, as nixe did. The webview must not turn a command into a way to reach any
address, and every app registers the plugin, so a new dependency reaches all of them.

## Decision

- `tauri-plugin-helix` has the command `release_notes` on desktop, Android and iOS. The app names its repository as
  `owner/name` on `Builder::repository`; the command takes only the version to list from.
- It reads the newest 30 releases without a token, limited to 20 seconds and 8 MiB, and only when it is called.
- `@gravionlabs/helix-tauri` provides it as `HX_RELEASE_NOTES_BACKEND` with `provideTauriReleaseNotes()`.
- The HTTP client is `ureq` with `rustls`, bundled roots and the crypto provider `ring`, named at the request. `ring`
  is what the updater uses; `aws-lc`, the default of `ureq`, would add a second provider and a second C library.

## Consequences

- Only public repositories on GitHub, within its rate limit for requests without a token.
- The default permission set `helix:default` allows the command; an app without a repository gets an error.
- With `ring` the request has no post-quantum key exchange, and rustls marks the provider as deprecated; the request
  reads public data only.
- The provider is set through an API of `ureq` that it calls unversioned, so a minor release of `ureq` may break it.
