import { HX_FLOW_NODE_SIZE as SIZE, type HxFlowConnection, type HxFlowNode } from '../types';
import {
  BACK_IN_AT,
  BACK_OUT_AT,
  type FlowLayout,
  type FlowPoint,
  layoutFlow,
  SELF_IN_AT,
  SELF_OUT_AT,
} from './flow-layout';
import { FlowRouteBuilder } from './flow-route';

const node = (id: string): HxFlowNode => ({ id, label: id, state: 'open' });
const nodes = ['plan', 'build', 'test', 'review', 'ship'].map(node);
const connections: HxFlowConnection[] = [
  { from: 'plan', to: 'build' },
  { from: 'build', to: 'test' },
  { from: 'test', to: 'review' },
  { from: 'review', to: 'ship' },
  { from: 'plan', to: 'review' }, // passes two ranks
  { from: 'review', to: 'build' }, // way back
  { from: 'test', to: 'plan' }, // second way back
  { from: 'test', to: 'test' }, // to itself
];

/** The whole line of a connection, from connector to connector. */
function line(flow: FlowLayout, index: number, direction: 'LR' | 'TB'): FlowPoint[] {
  const { connection, kind, waypoints } = flow.connections[index];
  const at = (id: string, m: number, c: number): FlowPoint => {
    const p = flow.nodes.find((n) => n.node.id === id)!.position;
    return direction === 'LR'
      ? { x: p.x + SIZE.width * m, y: p.y + SIZE.height * c }
      : { x: p.x + SIZE.width * c, y: p.y + SIZE.height * m };
  };
  if (kind === 'forward') {
    return [at(connection.from, 1, 0.5), ...waypoints, at(connection.to, 0, 0.5)];
  }
  const [out, into] = kind === 'self' ? [SELF_OUT_AT, SELF_IN_AT] : [BACK_OUT_AT, BACK_IN_AT];
  return [at(connection.from, out, 1), ...waypoints, at(connection.to, into, 1)];
}

/** Whether the segment runs through the inside of a node (sampled). */
function crossesNode(flow: FlowLayout, a: FlowPoint, b: FlowPoint): string | undefined {
  for (let i = 0; i <= 400; i++) {
    const x = a.x + ((b.x - a.x) * i) / 400;
    const y = a.y + ((b.y - a.y) * i) / 400;
    const hit = flow.nodes.find(
      ({ position: p }) =>
        x > p.x + 1 && x < p.x + SIZE.width - 1 && y > p.y + 1 && y < p.y + SIZE.height - 1,
    );
    if (hit) return hit.node.id;
  }
  return undefined;
}

describe.each(['LR', 'TB'] as const)('layoutFlow %s', (direction) => {
  const flow = layoutFlow(nodes, connections, direction, SIZE);
  const axis = direction === 'LR' ? 'x' : 'y';

  it('places the steps one after the other in the direction', () => {
    const at = flow.nodes.map((n) => n.position[axis]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(new Set(at).size).toBe(5);
  });

  it('tells ways back and self loops from the way forward', () => {
    expect(flow.connections.map((c) => c.kind)).toEqual([
      'forward',
      'forward',
      'forward',
      'forward',
      'forward',
      'back',
      'back',
      'self',
    ]);
  });

  it('draws no line through a node', () => {
    flow.connections.forEach((c, i) => {
      const points = line(flow, i, direction);
      points.slice(1).forEach((b, j) => {
        expect([c.id, j, crossesNode(flow, points[j], b)]).toEqual([c.id, j, undefined]);
      });
    });
  });

  it('draws a self loop clearly beside its node', () => {
    const loop = flow.connections.find((c) => c.kind === 'self')!;
    const { position } = flow.nodes.find((n) => n.node.id === loop.connection.from)!;
    const [cross, side] =
      direction === 'LR'
        ? (['y', position.y + SIZE.height] as const)
        : (['x', position.x + SIZE.width] as const);
    // Out and back: without both points the line runs flat along the border.
    expect(loop.waypoints).toHaveLength(2);
    for (const point of loop.waypoints) expect(point[cross]).toBeGreaterThanOrEqual(side + 20);
  });

  it('gives ways back and self loops segments that no other line covers', () => {
    const cross = direction === 'LR' ? 'y' : 'x';
    // The longest run along the flow of each of them: its lane, or the far side of its loop.
    const runs = flow.connections.filter((c) => c.kind !== 'forward').map((c) => c.waypoints);
    const lanes = runs.map((w) => Math.max(...w.map((p) => p[cross])));
    expect(new Set(lanes).size).toBe(3);
  });

  it('runs no part of a self loop along another line', () => {
    const own = flow.connections.findIndex((c) => c.kind === 'self');
    const segments = (i: number) => {
      const points = line(flow, i, direction);
      return points.slice(1).map((b, j) => [points[j], b] as const);
    };
    // Two segments on one straight line along an axis that share more than a point.
    const covers = ([a, b]: readonly FlowPoint[], [c, d]: readonly FlowPoint[]) =>
      (['x', 'y'] as const).some((k) => {
        const along = k === 'x' ? 'y' : 'x';
        return (
          [b, c, d].every((p) => Math.abs(p[k] - a[k]) < 1) &&
          Math.min(Math.max(a[along], b[along]), Math.max(c[along], d[along])) -
            Math.max(Math.min(a[along], b[along]), Math.min(c[along], d[along])) >
            1
        );
      });
    const others = flow.connections.flatMap((_, i) => (i === own ? [] : segments(i)));
    expect(segments(own).filter((s) => others.some((o) => covers(s, o)))).toEqual([]);
  });

  it('has bounds around every node and every line', () => {
    const { x, y, width, height } = flow.bounds;
    const points = [
      ...flow.connections.flatMap((c) => c.waypoints),
      ...flow.nodes.flatMap(({ position: p }) => [
        p,
        { x: p.x + SIZE.width, y: p.y + SIZE.height },
      ]),
    ];
    expect(Math.min(...points.map((p) => p.x))).toBe(x);
    expect(Math.min(...points.map((p) => p.y))).toBe(y);
    expect(Math.max(...points.map((p) => p.x))).toBe(x + width);
    expect(Math.max(...points.map((p) => p.y))).toBe(y + height);
  });
});

describe('layoutFlow', () => {
  it('orders the nodes by the flow, not by the input', () => {
    const flow = layoutFlow(
      ['c', 'a', 'b'].map(node),
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
        { from: 'c', to: 'a' },
      ].sort((x, y) => x.from.localeCompare(y.from)),
      'LR',
      SIZE,
    );
    // `c` is first in the input, so the cycle is entered there.
    expect(flow.nodes.map((n) => n.node.id)).toEqual(['c', 'a', 'b']);
  });

  it('starts at the step nothing leads to', () => {
    const flow = layoutFlow(['b', 'a'].map(node), [{ from: 'a', to: 'b' }], 'LR', SIZE);
    expect(flow.nodes.map((n) => n.node.id)).toEqual(['a', 'b']);
  });

  it('leaves out unknown ends and second nodes of an id, and keeps parallel ways apart', () => {
    const flow = layoutFlow(
      [node('a'), node('b'), node('a')],
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'b' },
        { from: 'a', to: 'missing' },
      ],
      'LR',
      SIZE,
    );
    expect(flow.nodes).toHaveLength(2);
    expect(new Set(flow.connections.map((c) => c.id)).size).toBe(2);
  });

  it('takes an empty flow', () => {
    expect(layoutFlow([], [], 'LR', SIZE)).toEqual({
      nodes: [],
      connections: [],
      bounds: { x: 0, y: 0, width: 0, height: 0 },
    });
  });
});

describe('FlowRouteBuilder', () => {
  it('draws the line through the waypoints and nothing else', () => {
    const result = new FlowRouteBuilder().handle({
      source: { x: 0, y: 0 },
      target: { x: 10, y: 10 },
      waypoints: [{ x: 0, y: 10 }],
    } as Parameters<FlowRouteBuilder['handle']>[0]);
    expect(result.path).toBe('M 0 0 L 0 10 L 10 10');
    expect(result.penultimatePoint).toEqual({ x: 0, y: 10 });
  });
});
