# ADR 0016: Minimum window size of a desktop app

- Status: proposed
- Date: 2026-11-29
- Issues: #1244, #1242
- Builds on: [ADR 0005](0005-helix-desktop-package.md),
  [ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md)

## Context

Helix named no minimum window size, so each app picked its own and nothing said from which width up a layout must
work. A style guide rule needs a carrier (ADR 0008, decision 3).

## Options

- Two constants in `@gravionlabs/helix-desktop`, with the values shown next to their names in the docs.
- A Tauri plugin that sets the minimum at run time. More to ship and to configure for two numbers.
- A shared `tauri.conf.json` fragment. Helix ships no `tauri.conf.json`, and a JSON file cannot import a constant.

## Decision

- `@gravionlabs/helix-desktop` exports `HX_WINDOW_MIN_WIDTH = 720` and `HX_WINDOW_MIN_HEIGHT = 480` (CSS px). The
  width leaves room for a 160 px sidebar (the `minWidth` of `hx-app-shell`) and a 560 px content column.
- A Tauri app sets `minWidth` and `minHeight` of its main window to at least these values; the docs show them.
- From that size up `hx-app-shell` lays out without horizontal scroll: its main column can shrink, and only an inner
  scroll region scrolls sideways.

## Consequences

- Apps copy the numbers into `tauri.conf.json`; no check in CI compares them with the constants.
- The sidebar of `hx-app-shell` starts at 260 px, so at 720 px the content column is narrower than 560 px until the
  sidebar is made smaller.
- A mobile minimum is not covered.
