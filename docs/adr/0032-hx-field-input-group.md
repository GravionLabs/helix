# ADR 0032: `hx-field` wires the input of an input group

- Status: Proposed
- Date: 2026-11-30
- Issues: #1323, #1242
- Builds on: [ADR 0031](0031-hx-field-group-mode.md)

## Context

A path picker is an `hx-input-group` with an input and a browse button. `hx-field` did not support the group, so apps
labelled and described the input by hand.

## Options

- `hx-field` treats the group as a wrapper and wires one input in it.
- An input that names which control of a group the field wires.

## Decision

- `hx-field` treats `hx-input-group` as a wrapper and wires its first `input[hx-input]` like a plain one; the form
  state is that of this input. Buttons and addons get nothing.
- Only the first `input[hx-input]` is wired; a group with several inputs stays outside the field (no carrier needed
  for it today).
- A group without an `input[hx-input]` is reported with `console.error` in development.

## Consequences

- An input group that holds only a composite control, such as `hx-input-number`, is not wired inside a field.
