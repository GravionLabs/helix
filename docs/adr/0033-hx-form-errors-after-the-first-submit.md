# ADR 0033: Errors after the first submit with `form[hxForm]`

- Status: Proposed
- Date: 2026-11-30
- Issues: #1250, #1242
- Builds on: [ADR 0011](0011-hx-field-wiring-context-and-error-visibility.md)

## Context

`hx-field` shows its error once its control is invalid and touched (ADR 0011), so already on the first blur. Nothing
knows whether a form was submitted, so an app that wants errors only after a submit writes a flag and a condition of
its own.

## Options

- Change the default of ADR 0011 for every field.
- An opt-in directive on the form that records the submit and tells the fields inside it.

For the submit: the native `submit` event, or the API of each form kind (`ngSubmit`, `submit()` of signal forms).

## Decision

- An opt-in directive `HxForm` (`form[hxForm]`) instead of a new default: no app changes behavior on update, so this
  is not a breaking change.
- It takes the submitted state from the native `submit` event, so one directive serves reactive, template-driven and
  signal forms. A native `reset` event and `HxForm.reset()` clear it.
- It hands the state to its fields through an internal context. Inside it a field shows its error while the control is
  invalid and the form was submitted; touched does not matter, so a field left after the submit shows it too.

## Consequences

- Apps opt in with `hxForm`; fields outside it behave as in ADR 0011.
- After the submit, an error of a control that turns invalid shows at once, without waiting for a blur.
- A reset of the values in code sends no event: the app calls `HxForm.reset()` as well.
