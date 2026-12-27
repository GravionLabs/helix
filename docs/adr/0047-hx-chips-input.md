# ADR 0047: `hx-chips-input`, a field for a list of short texts

- Status: Proposed
- Date: 2026-12-27
- Issues: #1787
- Builds on: [ADR 0019](0019-hx-field-single-input-composite-controls.md)

## Context

There is `hx-chip` to show an entry and `hx-multi-select` to choose from a list, but no field for free texts such as
labels or tags. Apps take one text with commas.

## Options

- A mode of `hx-auto-complete` with `multiple`: rejected, its value are chosen suggestions of any type, and it asks
  the app for suggestions with `(complete)`.
- Chips with `removable` of `hx-chip`: rejected, each entry would be two tab stops (the chip and its button).
- Suggestions in a native `<datalist>`: rejected, it cannot be themed and a choice does not add an entry.

## Decision

- The component is `hx-chips-input` in helix-ui, value `string[]`, built on a non-removable `hx-chip` with its own
  remove button, so each entry is one tab stop.
- Its `suggestions` are a list the app gives; the component filters it and shows a listbox in a CDK overlay.
- It is a composite control of `hx-field`, wired on its text field.
- Doubles are compared exactly (case matters). What exceeds `maxEntries` stays in the text field.
- It takes the `inputtext`, `chip` and `autocomplete` tokens and adds none.

## Consequences

- The public API of helix-ui and of `helix-ui/testing` grows; nothing existing changes.
- Entries that are objects and drag and drop are not part of it.
