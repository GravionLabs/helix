# Helix Flow

`@gravionlabs/helix-flow` draws the steps of a run and the ways between them: the graph is read-only, placed automatically, tells the kind of each step and the main way, and shows the state of each step of a run, in the themes of Helix.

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

| Name               | Type                               | Description                                                             |
| ------------------ | ---------------------------------- | ----------------------------------------------------------------------- |
| `nodes`            | `readonly HxFlowNode[]` (required) | `{ id, label, kind?, state?, note?, tone?, icon?, shape?, optional? }`. |
| `connections`      | `readonly HxFlowConnection[]`      | `{ from, to, label?, state?, main? }`.                                  |
| `grid`             | `boolean`                          | A grid of dots in the background; default off.                          |
| `direction`        | `'LR' \| 'TB'`                     | Left to right (default) or top to bottom.                               |
| `nodeSize`         | `{ width, height }`                | Size of every node; default `HX_FLOW_NODE_SIZE` (220×100).              |
| `label`            | `string`                           | Accessible name of the flow; default `Flow`.                            |
| `chosen`           | `HxFlowChosen \| null`             | What is marked as chosen; default `null`.                               |
| `nodeChosen`       | output, the node                   | Click, Enter or space on a node.                                        |
| `connectionChosen` | output, the connection             | Click on a line or its label, Enter or space on a line.                 |
| `nothingChosen`    | output                             | Click on the background, or Escape. A drag chooses nothing.             |

The states (`HxFlowState`) are `open`, `current`, `done`, `skipped` and `failed`. A node without a `state` (a definition that shows no run) has no sign and no word of a state, also not in its name and the list for a screen reader. A connection without a `state` is `open`, and has none where neither of its nodes has one. A connection to an unknown node is not drawn, and of two nodes with one id only the first is shown.

`fit()`, `zoomIn()` and `zoomOut()` are public methods.

## Kinds

A node tells its kind by more than the small text:

- `tone` (`HxFlowTone`): `neutral`, `blue`, `amber`, `violet`, `orange` or `teal`. It colors a bar at the top, the icon on a tint and the text of the kind; the background stays that of the surface. No tone is the color of a state (primary, green, red). Texts keep 4.5:1, icons and bars 3:1, in light and dark.
- `icon`: CSS classes of an icon font, as `icon` of `hx-tag`, for example `pi pi-bolt`. It is hidden from a screen reader; the kind stays in the name of the node.
- `shape` (`HxFlowShape`): `card` (default), `start` (a pill) or `end` (a pill with a thicker border).
- `optional`: the border is dashed, and the node and its name say "optional". A skipped step says "skipped" and has the sign `↷`.

## The main way

A connection with `main` is drawn stronger, and the layout puts the main ways on one straight line: they weigh more for dagre, and their steps are then lined up, one step of each rank. Where the main way branches, one branch is straight. A way back is dashed with dots and strokes, unlike the lines of the states `current`, `skipped` and `failed`; on a way back with such a state the dashes of the state show.

## Choosing

The flow keeps no choice of its own: the app gets the outputs and says with `chosen` what is marked, a node by its `id`, a connection by `from`, `to` and, where needed, `label` (the object of `connectionChosen` will do). Without a `label` it is the way between the two that has none, and every way between them where each has one. A chosen node has a ring around it, a chosen line is wider and its label is framed, so that color is not the only thing that tells it.

The lines can be chosen only while the app listens to `connectionChosen`. Then each has a wider target than what is drawn, is reached with Tab and is named by its two ends, label and state. Without that output a line is only drawn.

## Your own nodes

A template gives the content of a node; bind the nodes to `hxFlowNode` to type the variable. Set `nodeSize` to the size of your content. The frame (with the bar of the tone, the shape and the dashed border), the state sign on its border, the keyboard handling and the accessible name (label, kind, "optional", state, note) stay. An element with the class `hx-flow-icon` or `hx-flow-kind` gets the colors of the tone, so the template places icon and kind itself; give the icon `aria-hidden="true"`. The `state` of the template's context is `undefined` for a node without one. A click on a link or a form control inside your content does not choose the node.

```html
<hx-flow [nodes]="nodes" [connections]="connections" [nodeSize]="{ width: 160, height: 56 }">
  <ng-template [hxFlowNode]="nodes" let-step>
    <span class="hx-flow-icon" aria-hidden="true"><i [class]="step.icon"></i></span>
    <span class="hx-flow-kind">{{ step.kind }}</span>
    <strong>{{ step.label }}</strong>
  </ng-template>
</hx-flow>
```

## Layout

The nodes are ranked along the ways that follow the flow. Lines run at right angles with round corners. Each line of a side of a node has an end of its own, 10 px apart and closer where the side has no room, in an order that adds no crossing next to the node. A way that leads back to an earlier step runs in a lane of its own beside the nodes (below from left to right, right of them from top to bottom), and a step that leads to itself has a loop there. No line runs through a node.

The view fits the flow on the first drawing, and again when the set of node ids, the direction or the node size changes. It also fits again when the height of the element changes. New data with the same nodes keeps zoom and position, and so does a change of the width alone.

## Keyboard and screen reader

- Tab reaches the nodes in the order of the flow; a focused node outside the view is brought into it.
- With `connectionChosen`, Tab reaches the lines before the nodes, in the order of `connections`; Enter or space chooses one, and a focused line of which nothing is in the view is brought into it.
- `+` and `-` zoom (from 5 % to 180 %), `0` fits, the arrow keys pan. The buttons in the corner zoom and fit.
- Escape in the flow chooses nothing (`nothingChosen`), as a click on the background does.
- A visually hidden list holds every step with the ways that leave it.

A state is told by a sign and by text as well as by color: `○` open, `▶` current, `✓` done, `↷` skipped, `✕` failed. In high contrast (`forced-colors`) the system colors are used. With `prefers-reduced-motion` nothing moves.
