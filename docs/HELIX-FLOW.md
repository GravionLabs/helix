# Helix Flow

`@gravionlabs/helix-flow` draws the steps of a run and the ways between them: the graph is read-only, placed automatically, and shows the state of each step in the themes of Helix.

## Install

```bash
pnpm add @gravionlabs/helix-flow @foblex/flow
```

`@angular/core`, `@angular/common` (both `>=22`), `@foblex/flow` (`^19.5.0`) and `rxjs` (`>=7`, which Angular needs anyway) are peer dependencies; `@dagrejs/dagre` comes with the package. The component brings its styles and reads the Helix tokens (`--h-*`), so no `@foblex/flow` theme is needed.

## Use

```ts
import { HxFlow, type HxFlowConnection, type HxFlowNode } from '@gravionlabs/helix-flow';

const nodes: HxFlowNode[] = [
  { id: 'build', label: 'Build', kind: 'agent', state: 'current' },
  { id: 'test', label: 'Test', kind: 'check', state: 'failed', note: '2 tests failed' },
];
const connections: HxFlowConnection[] = [
  { from: 'build', to: 'test', state: 'done' },
  { from: 'test', to: 'build', label: 'fix' },
];
```

```html
<hx-flow
  label="Run"
  style="height: 30rem"
  [nodes]="nodes"
  [connections]="connections"
  [chosen]="chosen()"
  (nodeChosen)="chosen.set($event.id)"
  (connectionChosen)="chosen.set($event)"
  (nothingChosen)="chosen.set(null)"
/>
```

`chosen` is a signal of the app, `signal<HxFlowChosen | null>(null)`.

Give the element a height; without one it is `20rem` high. The graph fills that height and fits again when it changes.

## API

| Name               | Type                               | Description                                                     |
| ------------------ | ---------------------------------- | --------------------------------------------------------------- |
| `nodes`            | `readonly HxFlowNode[]` (required) | `{ id, label, kind?, state, note? }`.                           |
| `connections`      | `readonly HxFlowConnection[]`      | `{ from, to, label?, state? }`; the state is `open` if not set. |
| `direction`        | `'LR' \| 'TB'`                     | Left to right (default) or top to bottom.                       |
| `nodeSize`         | `{ width, height }`                | Size of every node; default `HX_FLOW_NODE_SIZE` (220×100).      |
| `label`            | `string`                           | Accessible name of the flow; default `Flow`.                    |
| `chosen`           | `HxFlowChosen \| null`             | What is marked as chosen; default `null`.                       |
| `nodeChosen`       | output, the node                   | Click, Enter or space on a node.                                |
| `connectionChosen` | output, the connection             | Click on a line or its label, Enter or space on a line.         |
| `nothingChosen`    | output                             | Click on the background, or Escape. A drag chooses nothing.     |

The states (`HxFlowState`) are `open`, `current`, `done`, `skipped` and `failed`. A connection to an unknown node is not drawn, and of two nodes with one id only the first is shown.

`fit()`, `zoomIn()` and `zoomOut()` are public methods.

## Choosing

The flow keeps no choice of its own: the app gets the outputs and says with `chosen` what is marked, a node by its `id`, a connection by `from`, `to` and, where needed, `label` (the object of `connectionChosen` will do). Without a `label` it is the way between the two that has none, and every way between them where each has one. A chosen node has a ring around it, a chosen line is wider and its label is framed, so that color is not the only thing that tells it.

The lines can be chosen only while the app listens to `connectionChosen`. Then each has a wider target than what is drawn, is reached with Tab and is named by its two ends, label and state. Without that output a line is only drawn.

## Your own nodes

A template gives the content of a node; bind the nodes to `hxFlowNode` to type the variable. Set `nodeSize` to the size of your content. The frame, the state sign on its border, the keyboard handling and the accessible name (label, kind, state, note) stay. A click on a link or a form control inside your content does not choose the node.

```html
<hx-flow [nodes]="nodes" [connections]="connections" [nodeSize]="{ width: 160, height: 56 }">
  <ng-template [hxFlowNode]="nodes" let-step>
    <strong>{{ step.label }}</strong>
  </ng-template>
</hx-flow>
```

## Layout

The nodes are ranked along the ways that follow the flow. A way that leads back to an earlier step runs in a lane of its own beside the nodes, and a step that leads to itself has a loop below it (right of it from top to bottom).

The view fits the flow on the first drawing, and again when the set of node ids, the direction or the node size changes. It also fits again when the height of the element changes. New data with the same nodes keeps zoom and position, and so does a change of the width alone.

## Keyboard and screen reader

- Tab reaches the nodes in the order of the flow; a focused node outside the view is brought into it.
- With `connectionChosen`, Tab reaches the lines before the nodes, in the order of `connections`; Enter or space chooses one, and a focused line of which nothing is in the view is brought into it.
- `+` and `-` zoom (from 5 % to 180 %), `0` fits, the arrow keys pan. The buttons in the corner zoom and fit.
- Escape in the flow chooses nothing (`nothingChosen`), as a click on the background does.
- A visually hidden list holds every step with the ways that leave it.

Each state is told by a sign and by text as well as by color: `○` open, `▶` current, `✓` done, `↷` skipped, `✕` failed. In high contrast (`forced-colors`) the system colors are used. With `prefers-reduced-motion` nothing moves.
