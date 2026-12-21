# ADR 0039: Palette button in helix-app

- Status: Proposed
- Date: 2026-12-21
- Issues: #1692

## Context

`@gravionlabs/helix-app` has a command palette (`HxCommandPalette`, `HxPaletteRegistry`) that an app reaches by
keyboard shortcut only. Apps want a button with their icon at the bottom left of the shell that opens it. Nixe and
Poimen have command palettes of their own, so the button must not depend on `HxPaletteRegistry`.

## Decision

- `HxPaletteButton` (selector `hx-palette-button`) is a standalone component in the main entry of
  `@gravionlabs/helix-app`, in `projects/app/src/lib/commands/`, exported from `projects/app/src/public-api.ts`.
- It renders one native `<button type="button">`, so it is a tab stop and Enter and Space work.
- Output `activated` fires on a click and on Enter. It injects no registry; the app opens its palette from the output
  (`(activated)="palette.open()"` with `HxPaletteRegistry`).
- Inputs: `src` (image address) and `iconPath` (path data of an SVG in a 24 × 24 box; `src` wins). The component
  ships no icon, and renders none without one of them.
- `label` (default "Command palette") is the accessible name and the tooltip text. `shortcut` (key caps) goes to
  `hxTooltipShortcut`; `ariaShortcuts` sets `aria-keyshortcuts` when given.

## Consequences

- An app puts the button at the bottom left of its shell and wires the output; Nixe and Poimen adopt it in their own
  issues after the release.
- helix-app depends on `HxTooltip` of helix-ui, which it already depends on.
- No token is added; the button uses the existing target-size and color tokens.
