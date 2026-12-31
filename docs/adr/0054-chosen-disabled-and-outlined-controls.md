# ADR 0054: the look of chosen, disabled and outlined controls

- Status: Proposed
- Date: 2026-12-31
- Issues: #1826, #1829, #1830, #1831
- Supersedes: in part [ADR 0048](0048-contrast-of-the-outlined-button-border.md), "in light the colored severities have
  a border darker than their text", and [ADR 0053](0053-contrast-of-the-borders-of-controls.md), "A disabled control is
  exempt and keeps its look"

## Context

The visible borders of ADR 0053 showed what was drawn for faint ones. The raised segment of a chosen toggle or select
button became a white box behind its text, and its fill hardly differs from the other options. Disabled fields kept the
strong border, disabled toggle buttons had none, disabled date fields were faded as a whole. An outlined button had a
text two steps lighter than its border, below 4.5:1 in light.

## Options

- The highlight tint for the chosen option: rejected, `primary.50` is nearly white next to `surface.100`, and with a
  near-black primary color it has no hue at all.
- A border token per disabled component: rejected, a new control misses it again.

## Decision

- A chosen toggle or select button is filled up to its border with the primary color and carries its contrast color,
  like a checked checkbox. A disabled one is filled with a grey (`checked.disabled.background`).
- A role `border.control.disabled` (`surface.300` in light, `surface.600` in dark) is the border of every disabled
  field, checkbox, radio, toggle and select button. A disabled date or time field looks like a disabled input.
- The text of the outlined `success`, `info`, `warn`, `help` and `danger` button takes the step of its border in light.
- Tests hold the contrast of the chosen option and of the outlined text, and one border color for disabled controls.

## Consequences

- Every app looks different; nothing moves. A chosen option is as strong as a primary button.
- An app that overrides `--h-togglebutton-content-checked-background` keeps its inner box until it removes it.
- The `text` variant of a button keeps its lighter text.
