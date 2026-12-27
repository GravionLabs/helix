# ADR 0050: helix-flow tells the kind of a node and the main way

- Status: Proposed
- Date: 2026-12-27
- Issues: #1797

## Context

`hx-flow` draws every node as the same box and every line alike. In a graph with loops the main way is lost, and an app cannot color a kind: app CSS may not read palette colors. A graph that shows no run still showed a state on every step. The public API of helix-flow grows (`governance.adrPaths`).

## Options

- Colors, icons and classes per node through app CSS: rejected, app CSS may not read palette colors, and contrast would be left to every app.
- A map from `kind` to its look as an input of the flow: rejected, `kind` is a text the app translates; fields on the node say it directly.
- Components for icon and kind in an own template: rejected, two classes do the same with less API.
- The weight of dagre alone for the main way: rejected, it does not put the way on one straight line; the steps are lined up after dagre.
- Another router (ELK): rejected, a dependency much larger than the routing needed.

## Decision

- `HxFlowNode` gets `tone` (`HxFlowTone`), `icon`, `shape` (`HxFlowShape`) and `optional`; `state` is optional. `HxFlowConnection` gets `main`. `hx-flow` gets the input `grid`.
- The colors of the tones belong to the component, none of them the color of a state.
- In an own template the classes `hx-flow-icon` and `hx-flow-kind` take the colors of the tone; the frame gives bar, shape and border.
- Lines run at right angles with round corners, with an end of their own each, placed by the layout. A way back is dashed, also in an app that uses none of the new fields.

## Consequences

- The lines of every app that uses `hx-flow` take another course, and ways back are dashed; nodes without the new fields look as before.
- `state` of a node and of the template's context may be `undefined`: an app that reads it has to allow for that.
- The straight line holds one step of each rank: where the main way branches, one branch is straight.
