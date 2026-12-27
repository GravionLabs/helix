import type { HxFlowConnection, HxFlowNodeSize } from '../types';
import { type GapSegment, placeInGap } from './flow-gap';
import type { FlowEnd, FlowPoint, FlowRouteKind } from './flow-layout';

/** How far below (`TB`: right of) its node a self loop turns, and what more loops may add. */
const SELF_DEPTH = 32;
const SELF_DEPTH_ROOM = 16;

/** A connection while it is routed; `rank` counts along the flow. */
export interface Line {
  id: string;
  connection: HxFlowConnection;
  kind: FlowRouteKind;
  from: { rank: number; main: number; cross: number };
  to: { rank: number; main: number; cross: number };
  /** The cross position in each rank a forward line passes. */
  passed: number[];
  lane: number;
  /** Whether a way back drops straight to its lane: no node is below its end in that rank. */
  dropOut: boolean;
  dropIn: boolean;
  /** The nth loop of its step. */
  nth: number;
  source: FlowEnd;
  target: FlowEnd;
  detourOut: number;
  detourIn: number;
  /** The place along the flow of each turn in a gap. */
  turns: number[];
}

export interface Frame {
  /** Whether the flow runs from left to right. */
  horizontal: boolean;
  size: HxFlowNodeSize;
  /** The start of each rank along the flow. */
  ranks: readonly number[];
  /** Space between two ranks. */
  gap: number;
}

/** The corners of every line, from its ends and lanes; gives each turn in a gap its place. */
export function waypointsOf(
  lines: readonly Line[],
  { horizontal, size, ranks, gap: rankGap }: Frame,
): FlowPoint[][] {
  const mainSize = horizontal ? size.width : size.height;
  const crossSize = horizontal ? size.height : size.width;
  const point = (m: number, c: number): FlowPoint => (horizontal ? { x: m, y: c } : { x: c, y: m });
  // The turns in the gaps between the ranks; gap `i` follows rank `i`, gap -1 comes before all.
  const gaps = new Map<number, GapSegment[]>();
  const turn = (line: Line, index: number, gap: number, arms: GapSegment['arms']) => {
    const segments = gaps.get(gap) ?? [];
    gaps.set(gap, segments);
    segments.push({ arms, place: (place) => (line.turns[index] = place) });
  };
  /** The cross positions a forward line runs at, one after the other. */
  const crosses = (l: Line) => [l.from.cross + l.source.at, ...l.passed, l.to.cross + l.target.at];
  for (const line of lines) {
    if (line.kind === 'forward') {
      const steps = crosses(line);
      for (let i = 0; i + 1 < steps.length; i++) {
        if (Math.abs(steps[i] - steps[i + 1]) < 0.5) continue;
        turn(line, i, line.from.rank + i, [
          { side: -1, cross: steps[i] },
          { side: 1, cross: steps[i + 1] },
        ]);
      }
    } else if (line.kind === 'back') {
      if (!line.dropOut) {
        turn(line, 0, line.from.rank, [
          { side: -1, cross: line.from.cross + crossSize + line.detourOut },
          { side: -1, cross: line.lane },
        ]);
      }
      if (!line.dropIn) {
        turn(line, 1, line.to.rank - 1, [
          { side: 1, cross: line.to.cross + crossSize + line.detourIn },
          { side: 1, cross: line.lane },
        ]);
      }
    }
  }
  for (const [gap, segments] of gaps) {
    const middle = gap < 0 ? ranks[0] - rankGap / 2 : ranks[gap] + mainSize + rankGap / 2;
    placeInGap(segments, middle);
  }

  const loops = (line: Line) =>
    lines.filter((l) => l.kind === 'self' && l.connection.from === line.connection.from).length;
  return lines.map((line) => {
    const { kind, source, target, from, to } = line;
    const outMain = from.main + source.at;
    const inMain = to.main + target.at;
    const points: FlowPoint[] = [];
    if (kind === 'self') {
      const count = loops(line);
      const step = count > 1 ? Math.min(6, SELF_DEPTH_ROOM / (count - 1)) : 0;
      const depth = from.cross + crossSize + SELF_DEPTH + line.nth * step;
      points.push(point(outMain, depth), point(inMain, depth));
    } else if (kind === 'back') {
      if (line.dropOut) points.push(point(outMain, line.lane));
      else {
        const depth = from.cross + crossSize + line.detourOut;
        points.push(point(outMain, depth), point(line.turns[0], depth));
        points.push(point(line.turns[0], line.lane));
      }
      if (line.dropIn) points.push(point(inMain, line.lane));
      else {
        const depth = to.cross + crossSize + line.detourIn;
        points.push(point(line.turns[1], line.lane), point(line.turns[1], depth));
        points.push(point(inMain, depth));
      }
    } else {
      const steps = crosses(line);
      for (let i = 0; i + 1 < steps.length; i++) {
        const place = line.turns[i];
        if (place !== undefined) points.push(point(place, steps[i]), point(place, steps[i + 1]));
      }
    }
    return points;
  });
}
