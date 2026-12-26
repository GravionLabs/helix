# ADR 0046: what helix-flow tells about lines and what is chosen

- Status: Proposed
- Date: 2026-12-26
- Issues: #1774

## Context

`hx-flow` tells which node was chosen, but not which line, and an app cannot mark what is chosen. partition shows the properties of a node or a line beside the graph. The public API of helix-flow grows (`governance.adrPaths`).

## Options

- The flow keeps the choice itself: rejected, the app shows the properties and may choose from elsewhere, so two places would hold it.
- `chosen` takes the node or connection object: rejected, an app with new data would have to find the object again; the `id`, and `from`, `to` and `label`, stay the same.
- Lines are always buttons with tab stops: rejected, every app that shows a flow today would get new tab stops that do nothing.

## Decision

- Outputs `connectionChosen` (the connection) and `nothingChosen` (a click on the background, or Escape), input `chosen` of the new type `HxFlowChosen`: a node's `id`, or `from`, `to` and `label` of a connection.
- A line is a button with a wide target only while the app listens to `connectionChosen`.
- `rxjs` is a peer dependency: `connectionChosen` comes from a `Subject`, which tells whether somebody listens.

## Consequences

- Apps that use none of the three see and tab through the same flow, except that it now fits again when its height changes.
- Two connections with the same `from`, `to` and `label` cannot be told apart and are marked together.
