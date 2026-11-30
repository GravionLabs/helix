# ADR 0020: A second action on a list row

- Status: Proposed
- Date: 2026-11-30
- Issues: #1256, #1242
- Builds on: [ADR 0012](0012-list-row-roles-tab-stop-and-selected-state.md)

## Context

A row of `hx-list` is one `button` or `a`, so it can hold no other button, and the list ignores keys from other
content. A trailing action such as "remove" had no carrier. ADR 0012 rejects a row component with projected slots.

## Options

- A wrapper (`hxListItem`) with the row and its actions (`hxListRowAction`) as siblings, or a row component with
  projected slots, or a button nested in the row.
- Reach the actions with Arrow Right, or with Tab.

## Decision

- A wrapper with sibling actions keeps the row a single native `button` or `a` (ADR 0012) and avoids nested
  interactive content. It is additive: rows without a wrapper keep working.
- Actions are reached with Arrow Right (grid-like), not Tab, so the list keeps one tab stop. Arrow Right and Left
  move between the actions, Arrow Left from the first action and Escape go back to the row, Arrow Up and Down go to
  the previous and next row.
- Only `role="list"` takes actions. In a `listbox` they are a dev-mode error: an option cannot hold a button.

## Consequences

- A screen reader user meets the actions as buttons next to the row; sighted keyboard users have to know Arrow
  Right, as no Tab press reaches an action.
- The keys are not mirrored in right-to-left layouts.
- Actions in a `listbox`, hover-only actions and swipe actions are not covered.
