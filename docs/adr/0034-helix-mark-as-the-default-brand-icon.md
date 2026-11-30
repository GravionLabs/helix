# ADR 0034: The Helix mark is the default brand icon of the nav rail

- Status: Proposed
- Date: 2026-11-30
- Issues: #1375, #1371

## Context

The demo, the site and the Design System show the H1 "Double strand" as the Helix icon. The nav rail of
`helix-shell` drew a stock glyph (Lucide `dna`) when an app set no `brandIcon`. The app icon is a coloured tile and
does not read as a 24 px line glyph.

## Options

- Keep a neutral glyph, because apps set their own logo.
- Show the tile of the app icon.
- Show the shape of H1 in one ink.

## Decision

- The default mark of the nav rail is the shape of H1 in one ink: two strands, the back one faded, and three rungs,
  in `--primary-color`.
- Its one source is `projects/shell/src/lib/layout/components/nav-rail/helix-mark.svg`. The nav rail uses it as a
  template and the Design System publishes the same file.
- `brandIcon` still replaces it. The mark stays internal: no new public export.

## Consequences

- An app that sets no `brandIcon` shows the Helix mark after the update; an app that sets one sees no change.
- A change of the icon changes two files: the tile (`apps/helix-demo/public/favicon.svg`, with the site's
  `favicon.ico`) and this single-ink file.
