# ADR 0016: SVG icons in toggle and select buttons

- Status: Proposed
- Date: 2026-11-29
- Issues: #1305, #1304, #1306

## Context

`hx-toggle-button` shows an icon only from the icon classes in `onIcon` / `offIcon` and drops projected content.
An app without an icon font draws its icons in CSS (GravionLabs/nixe#626). `hx-select-button` has the same gap
(#1306).

## Options

- A content slot with a marker directive: the app projects its own element, usually an inline SVG.
- Inputs that take SVG markup or path data. The component would have to sanitize or limit what it renders.
- An icon registry or a generic `hx-icon` component. Much more API than the case needs.

## Decision

For `hx-toggle-button`:

- A slot `<ng-content select="[hxIcon]" />` in the button content, between the class icon and the label.
- The directive `HxToggleButtonIcon` (selector `[hxIcon]`) puts the class `hx-toggle-button-icon` and
  `aria-hidden="true"` on its host. The icon color rules of the component then apply to an SVG that draws with
  `currentColor`. The accessible name comes from the label or `ariaLabel`.
- A projected `svg` is `1em` wide and high, set without specificity (`:where()`), so an app rule wins.
- A different icon per state is an `@if` / `@else` in the app template; the component does not track it.
- `onIcon` / `offIcon` stay. With a class icon and a projected icon both render, the class icon first.

`hx-select-button` (#1306) is the follow-up that extends this record.

## Consequences

- Apps without an icon font build icon-only toggle buttons.
- The app imports the directive next to the component; without it the `svg[hxIcon]` is projected but has neither
  the class nor `aria-hidden`.
- The selector `[hxIcon]` is generic and the class name belongs to the toggle button; #1306 has to decide how the
  same attribute serves `hx-select-button`.
