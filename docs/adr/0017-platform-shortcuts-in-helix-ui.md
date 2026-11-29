# ADR 0017: Platform shortcuts in helix-ui

- Status: Proposed
- Date: 2026-11-29
- Issues: #1245, #1242
- Builds on: [ADR 0006](0006-key-cap-component-and-tooltip-shortcut.md),
  [ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md)

## Context

The style guide asks for Command or Control per platform, but Helix had no carrier for it. Apps built the labels,
`aria-keyshortcuts` and key handlers by hand, helix-shell and helix-desktop accepted either modifier, and
`getHxPlatform()` of helix-desktop answers `web` in a browser build.

## Options

- Where the helper lives: helix-desktop, next to `getHxPlatform()`, or helix-ui. helix-ui must not import
  helix-desktop, and `hx-kbd` and the tooltip are in helix-ui.
- How Apple is detected: `data-platform` only, the navigator only, or `data-platform` first and the navigator second.
- How a shortcut is written: a string (`Mod+K`) or an object.

## Decision

- `hxShortcut(spec)` and `HxShortcut` (`keys`, `aria`, `matches`) are part of helix-ui.
- Apple is read from `data-platform` of `<html>` first and from the navigator when it is absent or `web`, so the
  helper also works in a browser build. `hx-kbd` uses the same detection.
- A shortcut is a string spec, which is short in templates and menu items.

## Consequences

- `HxShortcut` is public API. `Mod` is Command on Apple and Control elsewhere.
- `matches` is exact on the modifiers: the filter of the nav rail and the search of the settings view no longer react
  to Control and Command alike, nor does the nav rail to Ctrl+K with Shift or Alt.
- The platform is read when the shortcut is created, so a later change of `data-platform` does not change it.
- An app that sets `data-platform` to another system than the one it runs on gets the shortcuts of that value.
