import { graphlib, layout } from '@dagrejs/dagre';
import type { HxFlowConnection, HxFlowDirection, HxFlowNode, HxFlowNodeSize } from '../types';

export interface FlowPoint {
  x: number;
  y: number;
}

/** `forward` follows the flow, `back` leads to an earlier step, `self` leads to its own step. */
export type FlowRouteKind = 'forward' | 'back' | 'self';

export interface PlacedNode<T extends HxFlowNode = HxFlowNode> {
  node: T;
  /** Top-left corner. */
  position: FlowPoint;
}

export interface RoutedConnection {
  id: string;
  connection: HxFlowConnection;
  kind: FlowRouteKind;
  /** The points between the two ends of the line. */
  waypoints: FlowPoint[];
}

export interface FlowLayout<T extends HxFlowNode = HxFlowNode> {
  /** In the order of the flow. */
  nodes: PlacedNode<T>[];
  connections: RoutedConnection[];
  /** The box around every node and every line. */
  bounds: { x: number; y: number; width: number; height: number };
}

/** Space between two ranks; the lines that lead back run through it. */
const RANK_GAP = 96;
/** Space between two nodes of a rank; a self loop needs `SELF_DEPTH` of it. */
const NODE_GAP = 56;
const MARGIN = 16;
/** How far below (`TB`: right of) its node a line turns. */
const BACK_IN_DEPTH = 12;
const BACK_OUT_DEPTH = 20;
const SELF_DEPTH = 32;
/** Distance of the first lane for lines that lead back, and between two lanes. */
const LANE_FIRST = 44;
const LANE_GAP = 20;

/** Where the lines that lead back leave and enter a node, as a share of its side. */
export const BACK_OUT_AT = 0.75;
export const BACK_IN_AT = 0.25;
/** Ends of their own for a self loop, so that no way back covers a part of it. */
export const SELF_OUT_AT = 0.62;
export const SELF_IN_AT = 0.4;

/** Places the nodes (dagre) and routes the connections; no node is placed by hand. */
export function layoutFlow<T extends HxFlowNode>(
  nodes: readonly T[],
  connections: readonly HxFlowConnection[],
  direction: HxFlowDirection,
  size: HxFlowNodeSize,
): FlowLayout<T> {
  const byId = new Map<string, T>();
  for (const node of nodes) if (!byId.has(node.id)) byId.set(node.id, node);
  const ids = [...byId.keys()];
  const known = connections.filter((c) => byId.has(c.from) && byId.has(c.to));
  const back = backConnections(ids, known);
  const forward = known.filter((c) => c.from !== c.to && !back.has(c));

  const graph = new graphlib.Graph({ multigraph: true });
  graph.setGraph({
    rankdir: direction,
    nodesep: NODE_GAP,
    ranksep: RANK_GAP,
    marginx: MARGIN,
    marginy: MARGIN,
  });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const id of ids) graph.setNode(id, { width: size.width, height: size.height });
  forward.forEach((c, i) => graph.setEdge(c.from, c.to, {}, String(i)));
  if (ids.length) layout(graph);

  const position = new Map<string, FlowPoint>(
    ids.map((id) => {
      const placed = graph.node(id);
      return [id, { x: placed.x! - size.width / 2, y: placed.y! - size.height / 2 }];
    }),
  );

  // Everything below is worked out along the flow (`main`) and across it (`cross`).
  const horizontal = direction === 'LR';
  const mainSize = horizontal ? size.width : size.height;
  const crossSize = horizontal ? size.height : size.width;
  const main = (p: FlowPoint) => (horizontal ? p.x : p.y);
  const cross = (p: FlowPoint) => (horizontal ? p.y : p.x);
  const point = (m: number, c: number): FlowPoint => (horizontal ? { x: m, y: c } : { x: c, y: m });
  const crossEnd = Math.max(0, ...[...position.values()].map((p) => cross(p) + crossSize));
  const ranks = [...new Set([...position.values()].map((p) => main(p) + mainSize / 2))];

  let lane = 0;
  const count = new Map<string, number>();
  const routed = known.map((connection): RoutedConnection => {
    const pair = JSON.stringify([connection.from, connection.to]);
    const nth = count.get(pair) ?? 0;
    count.set(pair, nth + 1);
    const id = `${pair}#${nth}`;
    const from = position.get(connection.from)!;
    const to = position.get(connection.to)!;
    const outAt = cross(from) + crossSize;
    const inAt = cross(to) + crossSize;
    const outMain = main(from) + mainSize * BACK_OUT_AT;
    const inMain = main(to) + mainSize * BACK_IN_AT;

    if (connection.from === connection.to) {
      // A second loop of the same step runs further out.
      const turn = outAt + SELF_DEPTH + nth * 6;
      const loop = [SELF_OUT_AT, SELF_IN_AT].map((at) => point(main(from) + mainSize * at, turn));
      return { id, connection, kind: 'self', waypoints: loop };
    }
    if (back.has(connection)) {
      const shift = (lane % 6) * 6;
      const laneAt = crossEnd + LANE_FIRST + lane++ * LANE_GAP;
      const after = main(from) + mainSize + BACK_OUT_DEPTH + shift;
      const before = main(to) - BACK_OUT_DEPTH - shift;
      return {
        id,
        connection,
        kind: 'back',
        waypoints: [
          point(outMain, outAt + BACK_OUT_DEPTH),
          point(after, outAt + BACK_OUT_DEPTH),
          point(after, laneAt),
          point(before, laneAt),
          point(before, inAt + BACK_IN_DEPTH),
          point(inMain, inAt + BACK_IN_DEPTH),
        ],
      };
    }
    const edge = graph.edge(connection.from, connection.to, String(forward.indexOf(connection)));
    const inner: FlowPoint[] = (edge.points ?? []).slice(1, -1);
    const waypoints = inner.flatMap((p) => {
      // A line that passes a rank stays beside its nodes for the whole depth of that rank.
      const rank = ranks.find((r) => Math.abs(r - main(p)) < 1);
      return rank === undefined
        ? [{ x: p.x, y: p.y }]
        : [point(rank - mainSize / 2, cross(p)), point(rank + mainSize / 2, cross(p))];
    });
    return { id, connection, kind: 'forward', waypoints };
  });

  const corners = [...position.values()].flatMap((p) => [
    p,
    { x: p.x + size.width, y: p.y + size.height },
  ]);
  const all = [...corners, ...routed.flatMap((c) => c.waypoints)];
  const span = (axis: 'x' | 'y') => {
    const values = all.map((p) => p[axis]);
    const start = values.length ? Math.min(...values) : 0;
    return [start, values.length ? Math.max(...values) - start : 0];
  };
  const [x, width] = span('x');
  const [y, height] = span('y');
  return {
    nodes: flowOrder(ids, forward).map((id) => ({
      node: byId.get(id)!,
      position: position.get(id)!,
    })),
    connections: routed,
    bounds: { x, y, width, height },
  };
}

/** The connections that close a cycle, found depth first from the steps nothing leads to. */
function backConnections(
  ids: readonly string[],
  connections: readonly HxFlowConnection[],
): Set<HxFlowConnection> {
  const back = new Set<HxFlowConnection>();
  const state = new Map<string, 'open' | 'done'>();
  const targets = new Set(connections.filter((c) => c.from !== c.to).map((c) => c.to));
  const visit = (id: string): void => {
    state.set(id, 'open');
    for (const c of connections) {
      if (c.from !== id || c.to === id) continue;
      if (state.get(c.to) === 'open') back.add(c);
      else if (!state.has(c.to)) visit(c.to);
    }
    state.set(id, 'done');
  };
  for (const id of [...ids.filter((i) => !targets.has(i)), ...ids]) {
    if (!state.has(id)) visit(id);
  }
  return back;
}

/** Topological order of the forward connections; among the ready steps the order of the input. */
function flowOrder(ids: readonly string[], forward: readonly HxFlowConnection[]): string[] {
  const waiting = new Map(ids.map((id) => [id, forward.filter((c) => c.to === id).length]));
  const order: string[] = [];
  while (waiting.size) {
    const next = ids.find((id) => waiting.get(id) === 0)!;
    waiting.delete(next);
    order.push(next);
    for (const c of forward) {
      if (c.from === next) waiting.set(c.to, waiting.get(c.to)! - 1);
    }
  }
  return order;
}
