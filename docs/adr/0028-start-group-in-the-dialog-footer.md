# ADR 0028: Start group in the dialog footer

- Status: Proposed
- Date: 2026-11-30
- Issues: #1255, #1242
- Builds on: [ADR 0027](0027-footer-and-size-for-service-dialogs.md)

## Context

The dialog footer is one end-aligned row, so a destructive action could only be set apart by its place in the order.
The style guide asked for it first, so that Cancel stands between it and the primary action.

## Options

1. A slot of its own: `hxDialogFooterStart` renders an element in a group at the start of the footer.
2. Keep one row and leave the separation to app CSS.

## Decision

- Option 1, with the attribute name `hxDialogFooterStart`: an additive slot, not breaking.
- The `HxDialogFooter` directive handles both attributes, so a component of a service dialog imports nothing new.
- There is only one start group; more than one destructive action is a confirmation, not a footer.

## Consequences

- The start group comes before the other actions in the DOM and in the tab order, wherever the element stands in the
  template.
- The footer always holds the element `.hx-dialog-footer-start`; the style hides it while it is empty, and a footer
  with nothing else.
- `hx-drawer` has no start group.
