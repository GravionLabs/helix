import { graphlib, layout } from '@dagrejs/dagre';
import type { HxFlowConnection, HxFlowDirection, HxFlowNode, HxFlowNodeSize } from '../types';
import { endsOfSide, type SideLine } from './flow-ends';
import { type RankItem, straighten } from './flow-straighten';
import { type Line, waypointsOf } from './flow-waypoints';

export interface FlowPoint {
  x: number;
  y: number;
}

/** `forward` follows the flow, `back` leads to an earlier step, `self` leads to its own step. */
export type FlowRouteKind = 'forward' | 'back' | 'self';

/** `in` and `out` are the sides the flow enters and leaves by, `cross` the one of the loops. */
export type FlowSide = 'in' | 'out' | 'cross';

export interface FlowEnd {
  side: FlowSide;
  /** Distance from the start (top or left) of that side, in canvas pixels. */
  at: number;
}

export interface PlacedNode<T extends HxFlowNode = HxFlowNode> {
  node: T;
  /** Top-left corner. */
  position: FlowPoint;
}

export interface RoutedConnection {
  id: string;
  connection: HxFlowConnection;
  kind: FlowRouteKind;
  source: FlowEnd;
  target: FlowEnd;
  /** The corners of the line between its two ends; every segment runs along an axis. */
  waypoints: FlowPoint[];
}

export interface FlowLayout<T extends HxFlowNode = HxFlowNode> {
  /** In the order of the flow. */
  nodes: PlacedNode<T>[];
  connections: RoutedConnection[];
  /** The box around every node and every line. */
  bounds: { x: number; y: number; width: number; height: number };
}

/** Space between two ranks; the lines turn in it. */
const RANK_GAP = 96;
/** Space between two nodes of a rank; the loops run in it. */
const NODE_GAP = 56;
/** Space between two lines that pass a rank, as dagre keeps it. */
const LINE_GAP = 20;
const MARGIN = 16;
/** How far below (`TB`: right of) its node a way back turns, where it cannot drop to its lane. */
const DETOUR_MIN = 12;
const DETOUR_MAX = 26;
const DETOUR_STEP = 7;
/** Distance of the first lane for lines that lead back, and between two lanes. */
const LANE_FIRST = 44;
const LANE_GAP = 20;
/** How strongly dagre keeps a main way straight. */
const MAIN_WEIGHT = 20;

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
  forward.forEach((c, i) =>
    graph.setEdge(c.from, c.to, { weight: c.main ? MAIN_WEIGHT : 1 }, String(i)),
  );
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
  const starts = [...position.values()].map((p) => Math.round(main(p)));
  /** The start of each rank along the flow. */
  const ranks = [...new Set(starts)].sort((a, b) => a - b);
  /** Each node in its rank; `cross` is its top (`TB`: left) edge. */
  const places = new Map(
    [...position].map(([id, p]) => [
      id,
      { rank: ranks.indexOf(Math.round(main(p))), main: main(p), cross: cross(p) },
    ]),
  );
  const at = (id: string) => places.get(id)!;

  const count = new Map<string, number>();
  const passing: RankItem[][] = [];
  const lines = known.map((connection): Line => {
    const pair = JSON.stringify([connection.from, connection.to]);
    const nth = count.get(pair) ?? 0;
    count.set(pair, nth + 1);
    const from = at(connection.from);
    const to = at(connection.to);
    const kind =
      connection.from === connection.to ? 'self' : back.has(connection) ? 'back' : 'forward';
    const passed: number[] = [];
    if (kind === 'forward') {
      const edge = graph.edge(connection.from, connection.to, String(forward.indexOf(connection)));
      let last = from.cross + crossSize / 2;
      for (let rank = from.rank + 1; rank < to.rank; rank++) {
        const middle = ranks[rank] + mainSize / 2;
        const found = (edge.points ?? []).find((p: FlowPoint) => Math.abs(main(p) - middle) < 1);
        last = found ? cross(found) : last;
        passed.push(last);
      }
    }
    return {
      id: `${pair}#${nth}`,
      connection,
      kind,
      from,
      to,
      passed,
      nth,
      lane: 0,
      dropOut: false,
      dropIn: false,
      source: { side: kind === 'forward' ? 'out' : 'cross', at: 0 },
      target: { side: kind === 'forward' ? 'in' : 'cross', at: 0 },
      detourOut: DETOUR_MIN,
      detourIn: DETOUR_MIN,
      turns: [],
    };
  });

  const nodeItems = new Map(
    ids.map((id) => {
      const { rank, cross } = at(id);
      return [id, { rank, size: crossSize, center: cross + crossSize / 2 }];
    }),
  );
  const ways = lines.flatMap((line) => {
    if (line.kind !== 'forward') return [];
    const between = line.passed.map((center, i) => ({
      rank: line.from.rank + i + 1,
      size: 0,
      center,
    }));
    passing.push(between);
    const way = [
      nodeItems.get(line.connection.from)!,
      ...between,
      nodeItems.get(line.connection.to)!,
    ];
    return [{ line, between, way }];
  });
  straighten(
    [...nodeItems.values(), ...passing.flat()],
    ways.filter(({ line }) => line.connection.main).map(({ way }) => way),
    (a, b) =>
      (a.size + b.size) / 2 +
      (a.size && b.size ? NODE_GAP : a.size || b.size ? (NODE_GAP + LINE_GAP) / 2 : LINE_GAP),
  );
  for (const { line, between } of ways) line.passed = between.map((item) => item.center);
  for (const [id, item] of nodeItems) {
    const place = at(id);
    place.cross = item.center - crossSize / 2;
    position.set(id, point(place.main, place.cross));
  }

  const placed = [...position.values()];
  const crossEnd = Math.max(0, ...placed.map((p) => cross(p) + crossSize));
  const lowest = (end: { rank: number; cross: number }) =>
    [...places.values()].every((p) => p.rank !== end.rank || p.cross <= end.cross);
  for (const line of lines) {
    line.dropOut = lowest(line.from);
    line.dropIn = lowest(line.to);
  }

  // The shorter a way back, the closer its lane: ways inside one another do not cross.
  lines
    .filter((l) => l.kind === 'back')
    .sort((a, b) => a.from.main - a.to.main - (b.from.main - b.to.main))
    .forEach((line, i) => (line.lane = crossEnd + LANE_FIRST + i * LANE_GAP));

  for (const id of ids) {
    const node = byId.get(id)!;
    placeEnds(id, lines, node.shape === 'start' || node.shape === 'end', size, horizontal);
  }
  placeDetours(ids, lines);

  const waypoints = waypointsOf(lines, { horizontal, size, ranks, gap: RANK_GAP });
  const routed = lines.map(({ id, connection, kind, source, target }, i): RoutedConnection => ({
    id,
    connection,
    kind,
    source,
    target,
    waypoints: waypoints[i],
  }));

  const corners = placed.flatMap((p) => [p, { x: p.x + size.width, y: p.y + size.height }]);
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

/** Gives every line an end of its own on the sides of the node `id`. */
function placeEnds(
  id: string,
  lines: readonly Line[],
  pill: boolean,
  size: HxFlowNodeSize,
  horizontal: boolean,
): void {
  const mainSize = horizontal ? size.width : size.height;
  const crossSize = horizontal ? size.height : size.width;
  const radius = Math.min(size.width, size.height) / 2;
  const sides: Record<FlowSide, SideLine[]> = { in: [], out: [], cross: [] };
  /** Whether `center`, across the flow, is level with the middle of `node`. */
  const level = (center: number, node: { cross: number }) =>
    Math.abs(center - node.cross - crossSize / 2) < 0.5;
  for (const line of lines) {
    const { connection, kind, from, to, passed } = line;
    const main = connection.main;
    if (kind === 'forward') {
      // In the order of where they come from or go to next, so that they do not cross at once.
      if (connection.from === id) {
        const next = passed[0] ?? to.cross + crossSize / 2;
        sides.out.push({
          end: line.source,
          order: [next, to.rank],
          main: main && level(next, from),
        });
      }
      if (connection.to === id) {
        const previous = passed.at(-1) ?? from.cross + crossSize / 2;
        sides.in.push({
          end: line.target,
          order: [previous, -from.rank],
          main: main && level(previous, to),
        });
      }
    } else if (kind === 'back') {
      // From the start of the side: detours in, drops out, the loops, drops in, detours out.
      if (connection.from === id) {
        const order = line.dropOut ? [1, line.lane] : [4, -line.lane];
        sides.cross.push({ end: line.source, order });
      }
      if (connection.to === id) {
        const order = line.dropIn ? [3, -line.lane] : [0, -line.lane];
        sides.cross.push({ end: line.target, order });
      }
    } else if (connection.from === id) {
      // The loops of one step lie inside one another.
      sides.cross.push({ end: line.target, order: [2, -line.nth - 1], loop: true });
      sides.cross.push({ end: line.source, order: [2, line.nth + 1], loop: true });
    }
  }
  endsOfSide(sides.in, crossSize, pill ? radius : 0);
  endsOfSide(sides.out, crossSize, pill ? radius : 0);
  endsOfSide(sides.cross, mainSize, pill ? radius : 0);
}

/** How deep each way back that cannot drop turns: the further out its end, the less deep. */
function placeDetours(ids: readonly string[], lines: readonly Line[]): void {
  // With more ways than the room holds at `DETOUR_STEP` they come closer, each still on its own.
  const depth = (nth: number, deepest: number) =>
    DETOUR_MIN + nth * Math.min(DETOUR_STEP, (DETOUR_MAX - DETOUR_MIN) / Math.max(1, deepest));
  for (const id of ids) {
    lines
      .filter((l) => l.kind === 'back' && !l.dropOut && l.connection.from === id)
      .sort((a, b) => b.source.at - a.source.at)
      .forEach((l, i, all) => (l.detourOut = depth(i + 1, all.length)));
    lines
      .filter((l) => l.kind === 'back' && !l.dropIn && l.connection.to === id)
      .sort((a, b) => a.target.at - b.target.at)
      .forEach((l, i, all) => (l.detourIn = depth(i, all.length - 1)));
  }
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
    // The main ways first, so that none of them becomes the way back of a cycle.
    const leaving = connections.filter((c) => c.from === id && c.to !== id);
    for (const c of leaving.sort((a, b) => Number(!!b.main) - Number(!!a.main))) {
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
