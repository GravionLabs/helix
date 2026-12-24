# ADR 0044: what the web layout remembers and what it takes over

- Status: Proposed
- Date: 2026-12-24
- Issues: #1737

## Context

[ADR 0041](0041-helix-app-takes-over-helix-shell.md) moves the layout of `helix-shell` to the entry
`@gravionlabs/helix-app/web`. The collapsed navigation is remembered by `HxLayoutState` on `HX_STORAGE_BACKEND`, and the
value under `helix.nav-rail.collapsed` is taken over once. The ADR expects that `HxLayoutState` needs nothing new for
this and does not name the closed sections of the navigation, which the shell remembers too. An old value that is
removed although the new one was not written is lost, and `flush()` does not say whether a write failed.

## Decision

- `HxLayoutState` gets `saved()`: it flushes and says whether the last write reached the backend. It never rejects.
- The closed sections are a document of their own, `nav-groups`, on `HX_STORAGE_BACKEND`. They are not part of
  `HxLayout`, which every app of `helix-app` reads, also one without the web layout.
- The values under `helix.nav-rail.collapsed` and `helix.nav-rail.collapsed-groups` are taken over once. Each is removed
  from `localStorage` only after a write of that state succeeded, the takeover or a later one; otherwise the next start
  tries again.

## Consequences

- A rejected write does not lose what a user chose in the shell.
- The main entry of `helix-app` has one more public method, and `hxStorageWriter` one more option, `onWritten`.
- While the backend rejects writes, the old value stays and is applied again at each start.

## Alternatives

- **Remove the old value after `flush()`.** No new method. Rejected: a rejected write would lose the value.
- **The closed sections as a field of `HxLayout`.** One document. Rejected: only the web layout has sections.
