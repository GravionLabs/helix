# ADR 0031: Group mode of `hx-field`

- Status: Proposed
- Date: 2026-11-30
- Issues: #1322, #1242
- Builds on: [ADR 0030](0030-hx-field-popup-list-composite-controls.md)

## Context

A set of `input[hx-radio]`, `hx-slider` and `hx-select-button` have no single focusable element that a
`<label for>` can name. `hx-field` wired one radio, there is no radio group component, and apps labelled and
described these groups by hand.

## Options

- A new `hx-radio-group` component, with its own handling of the slider and the select button.
- A group mode of `hx-field`, either always on for these controls or switched on by an input.

## Decision

- A `group` input on `hx-field` instead of a new `hx-radio-group` component: one carrier for all group-shaped
  controls and no new form control (decided while refining #1249, owner unavailable).
- `group` is opt-in, so existing fields do not change.
- The box around the controls is the group element and carries the ARIA attributes; the field writes nothing into
  the controls.
- `hx-slider` and `hx-select-button` read the internal field context, bind the description to their thumbs or
  buttons, and each gets a new optional `ariaDescribedby` input: additive, not breaking.
- A slider thumb without a name of its own takes the field's label as its name.
- `hx-tooltip` adds its bubble to the `aria-describedby` of its host instead of replacing it, so an option with a
  tooltip keeps the description of the field.

## Consequences

- A click on the label of a group focuses nothing.
- Inside a group field the slider and the select button show as invalid after a touch, not as soon as their signal
  forms value is invalid.
- A group follows all its template-driven and reactive controls, so it holds the controls of one question only.
