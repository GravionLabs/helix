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

For `hx-select-button` (#1306):

- A template `ng-template[hxSelectButtonOption]` (`HxSelectButtonOption`) replaces the content of every option,
  following the `ng-template[hx<Component><Part>]` pattern of the library. The options come from data, so one
  projected element per option is not possible. Context: the entry of `options`, `label`, `value`, `checked`.
- With a template each button gets `aria-label` = option label. Without a template none is added, so the DOM of
  existing apps is unchanged.
- One boolean input `optionTooltip` puts `HxTooltip` with the label on every option. A different tooltip text per
  option and an icon slot without a template are out of scope.
- An `svg` inside the option content is `1em` wide and high, set without specificity; it takes the text color of
  the option through `currentColor`.
- `[hxIcon]` stays with the toggle button; the select button does not use it.

## Consequences

- Apps without an icon font build icon-only toggle buttons.
- The app imports the directive next to the component; without it the `svg[hxIcon]` is projected but has neither
  the class nor `aria-hidden`.
- The selector `[hxIcon]` is generic and the class name belongs to the toggle button only.
- An icon-only select button needs the template; the app hides its SVG from assistive technology itself, although
  the `aria-label` of the button already replaces the content in the accessible name.
