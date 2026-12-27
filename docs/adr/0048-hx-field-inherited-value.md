# ADR 0048: Inherited value of `hx-field`

- Status: Proposed
- Date: 2026-12-27
- Issues: #1788, #1782
- Builds on: [ADR 0011](0011-hx-field-wiring-context-and-error-visibility.md)

## Context

A setting often has a default or the value of a level above. `hx-field` had no state for it, so apps wrote "empty is
10" into the hint and nobody saw which value holds.

## Options

- A component around `hx-field` (`hx-inherited`): the field stays small, but the text and the button would stand
  outside the field, before the label or after the error, and the component would have to reach the control's
  `aria-describedby` and form a second time.
- A state of `hx-field`: it already knows the control, its form and its description, and keeps label, hint and error in
  their order.
- A reset method on every control: works without a form, but each control needs it and a native checkbox cannot say
  "no value".

## Decision

- A state of `hx-field`, switched on by the optional `inherited` input (`{ value, source }`). Without it nothing
  changes.
- The field reads and empties the value through the form bound to the control, so it works with every control the same
  way. Without a form it shows nothing of the inherited value.
- Empty is `null`, `undefined`, `''` or an empty list.
- The text and **Reset** stand between the control and the hint, so an error that appears on leaving the control does
  not move the button; with a checkbox, radio or switch they stand beside the label.
- The texts are inputs with English defaults, as in the other controls.

## Consequences

- The public API of helix-ui grows by `HxInheritedValue` and five inputs of `HxField`.
- A checkbox in signal forms is typed `boolean`, so an inherited checkbox takes reactive or template-driven forms.
- `HxSettingsView` does not use it yet.
