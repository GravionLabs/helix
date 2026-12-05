# ADR 0035: `hx-splitter` is the shared resize handle

- Status: Proposed
- Date: 2026-12-05
- Issues: #1406

## Context

Areas that the user resizes by dragging each drew their own bare line or hit area (nixe terminal panel, poimen
`split-pane`, the sidebar and bottom-panel resizers of `HxAppShell`). The `splitter` tokens existed, but no
component drew them.

## Options

- Keep one CSS per app and copy the look.
- A directive that adds a grip to any element.
- An `hx-splitter` element in `helix-ui` that owns the look, the pointer drag and the keyboard.

## Decision

- `hx-splitter` (public export of `@gravionlabs/helix-ui`) is a `role="separator"` with `aria-orientation` and
  `aria-valuenow/min/max`. It handles pointer drag and arrow keys (Shift larger step, Home, End) and respects RTL.
- The look: a gutter with a line on each side and a centered grip of three squares, shown on hover, focus and drag.
  Sizes and colors come only from the `splitter` tokens and `--h-*` variables.
- `HxAppShell` uses it for its sidebar and bottom-panel resizers.

## Consequences

- Apps replace their own resizers with `hx-splitter` in follow-up issues (poimen, nixe).
- A change of the look is a change of the `splitter` tokens.
