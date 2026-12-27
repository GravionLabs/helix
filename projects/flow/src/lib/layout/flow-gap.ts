/** Space between two turns of a gap, and the most a turn may use of the gap. */
const TURN_GAP = 14;
const TURN_ROOM = 56;

/** A part of a line that runs across the flow, in the gap between two ranks. */
export interface GapSegment {
  /** The two parts that meet it: from before (-1) or towards after (1), at their cross position. */
  arms: readonly [GapArm, GapArm];
  place(main: number): void;
}

export interface GapArm {
  side: -1 | 1;
  cross: number;
}

/** What it costs to have `a` before `b` along the flow: crossings, and worse, covered lines. */
function cost(a: GapSegment, b: GapSegment): number {
  const inside = (arm: GapArm, of: GapSegment) => {
    const [x, y] = of.arms;
    return arm.cross > Math.min(x.cross, y.cross) && arm.cross < Math.max(x.cross, y.cross);
  };
  let sum = 0;
  for (const arm of a.arms) if (arm.side === 1 && inside(arm, b)) sum++;
  for (const arm of b.arms) if (arm.side === -1 && inside(arm, a)) sum++;
  for (const x of a.arms) {
    for (const y of b.arms) {
      if (x.side === 1 && y.side === -1 && Math.abs(x.cross - y.cross) < 2) sum += 10;
    }
  }
  return sum;
}

/** Gives every turn of a gap a place of its own around `middle`, with as few crossings as found. */
export function placeInGap(segments: readonly GapSegment[], middle: number): void {
  const order: GapSegment[] = [];
  for (const segment of segments) {
    const costAt = (index: number) =>
      order.reduce((sum, o, i) => sum + (i < index ? cost(o, segment) : cost(segment, o)), 0);
    let best = 0;
    for (let i = 1; i <= order.length; i++) if (costAt(i) <= costAt(best)) best = i;
    order.splice(best, 0, segment);
  }
  const step = order.length > 1 ? Math.min(TURN_GAP, TURN_ROOM / (order.length - 1)) : 0;
  order.forEach((segment, i) => segment.place(middle + (i - (order.length - 1) / 2) * step));
}
