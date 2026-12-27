/** State of a step, or of the way between two steps. */
export type HxFlowState = 'open' | 'current' | 'done' | 'skipped' | 'failed';

/** Direction of the flow: left to right (`LR`) or top to bottom (`TB`). */
export type HxFlowDirection = 'LR' | 'TB';

/** The color role of a node. None of them is the color of a state. */
export type HxFlowTone = 'neutral' | 'blue' | 'amber' | 'violet' | 'orange' | 'teal';

/** The shape of a node: a card, or a pill where the flow starts or ends (thicker border). */
export type HxFlowShape = 'card' | 'start' | 'end';

/** A step of the flow. */
export interface HxFlowNode {
  /** Unique within one flow; a second node with the same id is not shown. */
  id: string;
  label: string;
  kind?: string;
  /** Leave it out where the graph shows no run: the node then has no sign and no word of a state. */
  state?: HxFlowState;
  /** Colors a bar at the top, the icon and the kind. */
  tone?: HxFlowTone;
  /** CSS classes of an icon font, for example `pi pi-bolt`. Hidden from a screen reader. */
  icon?: string;
  /** Default `card`. */
  shape?: HxFlowShape;
  /** A step a run may do without: a dashed border, and the name says "optional". */
  optional?: boolean;
  /** A short note, for example a duration. */
  note?: string;
}

/** A way from one step to another. A connection to an unknown node is not shown. */
export interface HxFlowConnection {
  from: string;
  to: string;
  label?: string;
  /** Default `open`; none where neither of its two nodes has a state. */
  state?: HxFlowState;
  /** Part of the main way: drawn stronger, and laid out as straight as possible. */
  main?: boolean;
}

/**
 * What the app marks as chosen: a node by its `id`, or a connection by `from`, `to` and, where
 * needed, `label`. Without a `label` it is the way between the two that has none, and every way
 * between them where each has one.
 */
export type HxFlowChosen = string | Pick<HxFlowConnection, 'from' | 'to' | 'label'>;

/** Size of every node, in canvas pixels. */
export interface HxFlowNodeSize {
  width: number;
  height: number;
}

export const HX_FLOW_NODE_SIZE: Readonly<HxFlowNodeSize> = { width: 220, height: 100 };

/** The sign of each state, so that color is not the only thing that tells it. */
export const HX_FLOW_STATE_SYMBOLS: Readonly<Record<HxFlowState, string>> = {
  open: '○',
  current: '▶',
  done: '✓',
  skipped: '↷',
  failed: '✕',
};
