# ADR 0026: A token for the minimum interactive target size

- Status: Proposed
- Date: 2026-11-30
- Issues: #1246 (Feature #1242)

## Context

Only the controls of `hx-mobile-shell` reached 44px, through literals. No token set a minimum target size for app
content, so the style guide ([ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md), decision 3:
a rule names its carrier) could not state the rule "interactive targets are at least `<n>`px high and wide" of its
template.

## Options

1. One token in px, larger inside the mobile shell.
2. A size in `rem`, which the compact density shrinks.
3. Two tokens, one for desktop and one for touch.

## Decision

Option 1 (taken while the owner was unavailable): `targetSize.min = '24px'` in the semantic layer (type
`TargetSizeTokens`), emitted as `--h-target-size-min` in `tokens.css`.

- 24px on desktop (WCAG 2.2 AA, 2.5.8) and 44px in the mobile shell (Apple HIG), in px so the density does not shrink
  it. The desktop stylesheet sets the 44px on `.hx-mobile-shell`, and on `.hx-mobile-shell-drawer` and
  `.hx-bottom-bar`: the drawer is an overlay outside the shell, and the bottom bar can be used on its own.
- `hx-button` and `hx-list-row` carry it first, the two controls apps use most: `min-block-size` in every size, and
  `min-inline-size` for an icon-only button.
- Not part of this: the hit areas of checkbox, radio and switch, and touch targets of `hx-data-table`.

## Consequences

- An app overrides one token to change the minimum.
- Inside the mobile shell every `hx-button` and list row is at least 44px high, so small controls grow there.
