/** State of a step, or of the way between two steps. */
export type HxFlowState = 'open' | 'current' | 'done' | 'skipped' | 'failed';

/** Direction of the flow: left to right (`LR`) or top to bottom (`TB`). */
export type HxFlowDirection = 'LR' | 'TB';

/** A step of the flow. */
export interface HxFlowNode {
  /** Unique within one flow; a second node with the same id is not shown. */
  id: string;
  label: string;
  kind?: string;
  state: HxFlowState;
  /** A short note, for example a duration. */
  note?: string;
}

/** A way from one step to another. A connection to an unknown node is not shown. */
export interface HxFlowConnection {
  from: string;
  to: string;
  label?: string;
  /** Default `open`. */
  state?: HxFlowState;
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
