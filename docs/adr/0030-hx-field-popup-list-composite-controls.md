# ADR 0030: Popup-list composite controls in `hx-field`

- Status: Proposed
- Date: 2026-11-30
- Issues: #1321, #1242
- Builds on: [ADR 0019](0019-hx-field-single-input-composite-controls.md)

## Context

ADR 0019 split the remaining composite controls into sibling changes along their shape. `hx-multi-select` and
`hx-date-time-range-picker` open a popup from one focusable element. The trigger of the multi-select is a
`div role="combobox"`, which a `<label for>` does not name.

## Options

- Group the controls with a popup list in one change, because they share the combobox wiring, or one change each.
- Name the multi-select trigger from the field's label id, or turn the trigger into a labelable element (a button
  cannot hold the chip remove buttons).
- Take descriptions of the app through a new `ariaDescribedby` input, or only from the field.

## Decision

- Both controls are wired in one change: the popup-list controls share the combobox wiring.
- Each reads the internal field context as `hx-select` does and gets a new optional `ariaDescribedby` input:
  additive, not breaking.
- The range picker is wired on its single text field, the target of the label.
- The field context carries the id of the field's label; the multi-select trigger uses it as `aria-labelledby`
  unless the app set `ariaLabel` or `ariaLabelledby`.

## Consequences

- Inside a field both controls show as invalid after a touch, not as soon as their signal forms value is invalid.
- A click on the field's label does not focus the multi-select trigger.
