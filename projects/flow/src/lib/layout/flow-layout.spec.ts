import { HX_FLOW_NODE_SIZE as SIZE, type HxFlowConnection, type HxFlowNode } from '../types';
import { type FlowEnd, type FlowLayout, type FlowPoint, layoutFlow } from './flow-layout';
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

/** The whole line of a connection, from end to end. */
function line(flow: FlowLayout, index: number, direction: 'LR' | 'TB', size = SIZE): FlowPoint[] {
  const { connection, source, target, waypoints } = flow.connections[index];
  const at = (id: string, end: FlowEnd): FlowPoint => {
    const p = flow.nodes.find((n) => n.node.id === id)!.position;
    const main = end.side === 'in' ? 0 : end.side === 'out' ? 1 : undefined;
    return direction === 'LR'
      ? main === undefined
        ? { x: p.x + end.at, y: p.y + size.height }
        : { x: p.x + size.width * main, y: p.y + end.at }
      : main === undefined
        ? { x: p.x + size.width, y: p.y + end.at }
        : { x: p.x + end.at, y: p.y + size.height * main };
  };
  return [at(connection.from, source), ...waypoints, at(connection.to, target)];
}

type Segment = readonly [FlowPoint, FlowPoint];

const segmentsOf = (points: FlowPoint[]): Segment[] =>
  points.slice(1).map((b, j) => [points[j], b] as const);

/** Whether two segments along the axes cross each other, not only touch. */
function cross([a, b]: Segment, [c, d]: Segment): boolean {
  const between = (v: number, x: number, y: number) =>
    v > Math.min(x, y) + 0.5 && v < Math.max(x, y) - 0.5;
  const flat = (p: FlowPoint, q: FlowPoint) => Math.abs(p.y - q.y) < 0.5;
  if (flat(a, b) === flat(c, d)) return false;
  const [h, v] = flat(a, b)
    ? [
        [a, b],
        [c, d],
      ]
    : [
        [c, d],
        [a, b],
      ];
  return between(v[0].x, h[0].x, h[1].x) && between(h[0].y, v[0].y, v[1].y);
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

const DEFAULT_IDS = [
  'start',
  'refine',
  'implement',
  'verify',
  'review',
  'fix',
  'approve',
  'merge',
  'done',
];
const MAIN = ['start', 'refine', 'implement', 'verify', 'review', 'approve', 'merge', 'done'];
/** The shape of the flow `default` of partition: a main way, two ways to a fix, five ways back. */
const DEFAULT: HxFlowConnection[] = [
  ...MAIN.slice(1).map((to, i) => ({ from: MAIN[i], to, main: true })),
  { from: 'verify', to: 'fix' },
  { from: 'review', to: 'fix' },
  { from: 'fix', to: 'verify' },
  { from: 'review', to: 'implement' },
  { from: 'verify', to: 'implement' },
  { from: 'approve', to: 'implement' },
  { from: 'merge', to: 'verify' },
];

describe.each(['LR', 'TB'] as const)(
  'layoutFlow of a flow with five ways back, %s',
  (direction) => {
    const steps = DEFAULT_IDS.map((id) =>
      id === 'start'
        ? { ...node(id), shape: 'start' as const }
        : id === 'done'
          ? { ...node(id), shape: 'end' as const }
          : node(id),
    );
    const flow = layoutFlow(steps, DEFAULT, direction, SIZE);
    const lines = flow.connections.map((_, i) => line(flow, i, direction));
    const [along, across] = direction === 'LR' ? (['x', 'y'] as const) : (['y', 'x'] as const);

    it('has five ways back, none of them of the main way', () => {
      const back = flow.connections.filter((c) => c.kind === 'back').map((c) => c.connection);
      expect(back.map((c) => `${c.from}>${c.to}`)).toEqual(
        DEFAULT.slice(-5).map((c) => `${c.from}>${c.to}`),
      );
    });

    it('runs every line at right angles and none through a node', () => {
      lines.forEach((points, i) => {
        for (const [j, [a, b]] of segmentsOf(points).entries()) {
          const id = flow.connections[i].id;
          expect([id, j, Math.min(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) < 0.001]).toEqual([
            id,
            j,
            true,
          ]);
          expect([id, j, crossesNode(flow, a, b)]).toEqual([id, j, undefined]);
        }
      });
    });

    it('keeps the main way on one straight line', () => {
      const main = flow.connections.filter((c) => c.connection.main);
      expect(main).toHaveLength(7);
      for (const c of main) expect([c.id, c.waypoints]).toEqual([c.id, []]);
      const places = MAIN.map((id) => flow.nodes.find((n) => n.node.id === id)!.position[across]);
      expect(new Set(places.map(Math.round)).size).toBe(1);
    });

    it('gives every line of a side an end of its own, inside the side', () => {
      const ends = flow.connections.flatMap((c) => [
        `${c.connection.from} ${c.source.side} ${Math.round(c.source.at)}`,
        `${c.connection.to} ${c.target.side} ${Math.round(c.target.at)}`,
      ]);
      expect(new Set(ends).size).toBe(ends.length);
      for (const c of flow.connections) {
        for (const end of [c.source, c.target]) {
          const side = (end.side === 'cross') === (direction === 'LR') ? SIZE.width : SIZE.height;
          expect(end.at).toBeGreaterThan(0);
          expect(end.at).toBeLessThan(side);
        }
      }
    });

    it('crosses no lines of one side of a node next to it', () => {
      // Next to the node: from the end up to the second turn.
      const near = DEFAULT.map((_, i) => {
        const c = flow.connections[i];
        return [
          { key: `${c.connection.from} ${c.source.side}`, id: c.id, points: lines[i].slice(0, 3) },
          {
            key: `${c.connection.to} ${c.target.side}`,
            id: c.id,
            points: [...lines[i]].reverse().slice(0, 3),
          },
        ];
      }).flat();
      const crossing = near.flatMap((a, i) =>
        near
          .slice(i + 1)
          .filter((b) => a.key === b.key)
          .filter((b) =>
            segmentsOf(a.points).some((x) => segmentsOf(b.points).some((y) => cross(x, y))),
          )
          .map((b) => `${a.key}: ${a.id} ${b.id}`),
      );
      expect(crossing).toEqual([]);
    });

    it('turns every line of a gap at a place of its own', () => {
      // The segments across the flow, between two ranks: no two of them lie on one another.
      const turns = lines.flatMap((points, i) =>
        segmentsOf(points)
          .filter(([a, b]) => Math.abs(a[along] - b[along]) < 0.001 && a !== points[0])
          .filter(([, b]) => b !== points.at(-1))
          .map(([a, b]) => ({ i, at: a[along], from: a[across], to: b[across] })),
      );
      const covered = turns.filter((t, i) =>
        turns
          .slice(i + 1)
          .some(
            (o) =>
              o.i !== t.i &&
              Math.abs(o.at - t.at) < 1 &&
              Math.min(Math.max(t.from, t.to), Math.max(o.from, o.to)) -
                Math.max(Math.min(t.from, t.to), Math.min(o.from, o.to)) >
                1,
          ),
      );
      expect(covered).toEqual([]);
    });
  },
);

describe('layoutFlow', () => {
  it('keeps a main way straighter than the others', () => {
    // `a` leads to two steps; the main one stays in line with it, whichever comes first.
    for (const to of ['b', 'c']) {
      const flow = layoutFlow(
        ['a', 'b', 'c'].map(node),
        ['b', 'c'].map((id) => ({ from: 'a', to: id, main: id === to })),
        'LR',
        SIZE,
      );
      const y = (id: string) => flow.nodes.find((n) => n.node.id === id)!.position.y;
      expect(y(to)).toBe(y('a'));
      expect(flow.connections.find((c) => c.connection.to === to)!.waypoints).toEqual([]);
    }
  });

  it.each(['LR', 'TB'] as const)(
    'runs one branch of a main way straight, and on after the shorter one, %s',
    (direction) => {
      const across = direction === 'LR' ? 'y' : 'x';
      for (const pairs of [
        ['ab', 'ad', 'de'],
        ['ad', 'ab', 'de'],
      ]) {
        const flow = layoutFlow(
          ['a', 'b', 'd', 'e'].map(node),
          pairs.map(([from, to]) => ({ from, to, main: true })),
          direction,
          SIZE,
        );
        const at = (id: string) => flow.nodes.find((n) => n.node.id === id)!.position[across];
        const waypoints = (id: string) =>
          flow.connections.find((c) => c.connection.from + c.connection.to === id)!.waypoints;
        const straight = pairs[0];
        expect(at(straight[1])).toBe(at('a'));
        expect(waypoints(straight)).toEqual([]);
        expect(at('e')).toBe(at('d'));
        expect(waypoints('de')).toEqual([]);
      }
    },
  );

  it.each(['LR', 'TB'] as const)(
    'runs one of two main ways that join straight, %s',
    (direction) => {
      for (const from of [
        ['a', 'b'],
        ['b', 'a'],
      ]) {
        const flow = layoutFlow(
          ['a', 'b', 'c'].map(node),
          from.map((id) => ({ from: id, to: 'c', main: true })),
          direction,
          SIZE,
        );
        expect(flow.connections.filter((c) => !c.waypoints.length)).toHaveLength(1);
      }
    },
  );

  it('takes the other way for the way back where a main way is in a cycle', () => {
    const flow = layoutFlow(
      ['a', 'b', 'c'].map(node),
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'c', main: true },
        { from: 'c', to: 'b', main: true },
        { from: 'b', to: 'c' },
      ],
      'LR',
      SIZE,
    );
    expect(flow.connections.map((c) => c.kind)).toEqual(['forward', 'forward', 'forward', 'back']);
  });

  it('turns every way back of a node that cannot drop at a depth of its own', () => {
    // `c` and `d` share a rank, so the upper one has to go around the other.
    const flow = layoutFlow(
      ['r', 'a', 'b', 'c', 'd'].map(node),
      [
        ['r', 'a'],
        ['a', 'b'],
        ['b', 'c'],
        ['b', 'd'],
        ...['c', 'd'].flatMap((from) => ['r', 'a', 'b'].map((to) => [from, to])),
      ].map(([from, to]) => ({ from, to })),
      'LR',
      SIZE,
    );
    // A way back that drops starts in its lane; one that goes around turns above it first.
    const detours = flow.connections.filter(
      (c) => c.kind === 'back' && c.waypoints[0].y < Math.max(...c.waypoints.map((p) => p.y)),
    );
    const depths = detours.map((c) => `${c.connection.from} ${c.waypoints[0].y}`);
    expect(detours.length).toBeGreaterThanOrEqual(3);
    expect(new Set(depths).size).toBe(depths.length);
  });

  it('lets the ends of a crowded side come closer, never beyond it', () => {
    const size = { width: 80, height: 40 };
    const targets = Array.from({ length: 12 }, (_, i) => node(`t${i}`));
    for (const shape of ['card', 'start'] as const) {
      const flow = layoutFlow(
        [{ ...node('a'), shape }, ...targets],
        targets.map((t) => ({ from: 'a', to: t.id })),
        'LR',
        size,
      );
      const at = flow.connections.map((c) => c.source.at).sort((x, y) => x - y);
      expect(new Set(at).size).toBe(12);
      expect(at[0]).toBeGreaterThanOrEqual(0);
      expect(at.at(-1)).toBeLessThanOrEqual(size.height);
      expect(at[1] - at[0]).toBeLessThan(10);
    }
  });

  it('keeps the loops of one step inside one another', () => {
    const flow = layoutFlow(
      [node('a')],
      [
        { from: 'a', to: 'a', label: 'one' },
        { from: 'a', to: 'a', label: 'two' },
      ],
      'LR',
      SIZE,
    );
    const [first, second] = flow.connections;
    expect(second.target.at).toBeLessThan(first.target.at);
    expect(second.source.at).toBeGreaterThan(first.source.at);
    expect(second.waypoints[0].y).toBeGreaterThan(first.waypoints[0].y);
  });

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
  const draw = (target: FlowPoint, waypoints: FlowPoint[]) =>
    new FlowRouteBuilder().handle({
      source: { x: 0, y: 0 },
      target,
      waypoints,
    } as Parameters<FlowRouteBuilder['handle']>[0]);

  it('draws the line through the waypoints with round corners', () => {
    const result = draw({ x: 40, y: 40 }, [{ x: 0, y: 40 }]);
    expect(result.path).toBe('M 0 0 L 0 30 Q 0 40 10 40 L 40 40');
    expect(result.penultimatePoint).toEqual({ x: 0, y: 40 });
  });

  it('makes the corner of a short segment smaller, and keeps a point twice without one', () => {
    expect(draw({ x: 8, y: 40 }, [{ x: 0, y: 40 }]).path).toBe('M 0 0 L 0 36 Q 0 40 4 40 L 8 40');
    expect(draw({ x: 0, y: 0 }, [{ x: 0, y: 0 }]).path).toBe('M 0 0 L 0 0 Q 0 0 0 0 L 0 0');
  });
});
