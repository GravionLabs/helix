# ADR 0019: Single-input composite controls in `hx-field`

- Status: Proposed
- Date: 2026-11-29
- Issues: #1249, #1242
- Builds on: [ADR 0011](0011-hx-field-wiring-context-and-error-visibility.md)

## Context

`hx-field` wired `hx-select` and native controls only. Its search for a native control also matched the inner
`<input>` of `hx-input-number`, `hx-password`, `hx-auto-complete` and the date and time pickers, and wrote
attributes into templates that bind them themselves, which ADR 0011 rejects. Ten controls were still to be wired.

## Options

- One change for all ten controls, or sibling changes along the shape of the control (single input, popup list,
  group, wrapper).
- Wire each control on its own, or first make the field recognise composite hosts.
- Take descriptions of the app through a new `ariaDescribedby` input, or only from the field.

## Decision

- The controls are split into four sibling changes along their shape (single input, popup list, group, wrapper):
  ten controls do not fit one change.
- The field matches a composite Helix host before any inner `input`, from one list in `field.ts`, and writes nothing
  into it. This comes first because every later control relies on it.
- Each composite control reads the internal field context, as `hx-select` does, and gets a new optional
  `ariaDescribedby` input: additive, not breaking.

## Consequences

- A further composite control is supported once it is in the list and reads the context.
- Inside a field these controls show as invalid after a touch, not as soon as their signal forms value is invalid.
- An inline picker has no text field, so the field's label and ARIA attributes reach nothing there.
