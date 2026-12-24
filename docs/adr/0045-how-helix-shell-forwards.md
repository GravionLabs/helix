# ADR 0045: how helix-shell forwards to its successors

- Status: Proposed
- Date: 2026-12-24
- Issues: #1739

## Context

[ADR 0041](0041-helix-app-takes-over-helix-shell.md) says that `helix-shell` forwards to `@gravionlabs/helix-app/web`
and `helix-ui`, marks its symbols `@deprecated`, and keeps `LayoutStore` as a thin cover over the new state. It does not
say how a forwarded name carries the mark into the built typings. ng-packagr bundles them into one file and drops the
JSDoc of re-exports, so an app would not see that a name is deprecated.

## Decision

- A forwarded type is a type alias of `helix-shell` itself, not a re-export, so its `@deprecated` stays.
- A forwarded value stays a re-export, so it is the symbol of its successor. `scripts/annotate-shell-types.mjs` puts its
  comment back into the built typings. It runs in `build:lib` and fails for a name the typings do not export.
- `helix-shell` has `@gravionlabs/helix-app` as a peer.
- `LayoutStore` follows the new state where that differs from before: `reset()` also remembers the expanded rail, and
  the stored rail is read asynchronously unless the app adds `provideHxLayoutState()`.
- `HxNavigationState` of `/web` gets `setCollapsed` and `setDesktop`, which the cover needs.

## Consequences

- An app compiles without a change. One whose package manager does not install peers has to add `helix-app`.
- The build of `helix-shell` depends on the form of the bundled typings. It goes away with the package.
- `/web` has two more public methods, which stay after `helix-shell` is gone.

## Alternatives

- **Re-export the types too.** Shorter, but the mark is lost in the built typings.
- **Wrap each value in a declaration of its own.** It would carry the comment, but it would no longer be the symbol of
  its successor, which ADR 0041 asks for.
