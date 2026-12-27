/** Space between two ends on one side of a node. */
export const END_GAP = 10;
/** Space between the two ends of the innermost self loop. */
const LOOP_GAP = 40;
/** How close to a corner an end may come. */
const CORNER = 12;
/** The part of the round side of a pill that ends use: further out the border falls away. */
const PILL_ROOM = 28;

export interface SideLine {
  /** Gets its place written. */
  end: { at: number };
  /** Compared number by number, from the start of the side. */
  order: readonly number[];
  /** A main way to a place level with its node: kept in the middle, so that it runs straight. */
  main?: boolean;
  /** An end of a self loop. */
  loop?: boolean;
}

/**
 * Places the ends of one side of a node: `END_GAP` apart around its middle, closer where the side
 * has no room for that, and never beyond it. `radius` is the one of the corners of a pill, else 0.
 */
export function endsOfSide(lines: SideLine[], side: number, radius: number): void {
  if (!lines.length) return;
  lines.sort((a, b) => a.order[0] - b.order[0] || (a.order[1] ?? 0) - (b.order[1] ?? 0));
  const room = radius
    ? Math.min(side, Math.max(side - 2 * radius, PILL_ROOM))
    : side - 2 * Math.min(CORNER, side * 0.2);
  const offsets = [0];
  for (let i = 1; i < lines.length; i++) {
    const loop = lines[i - 1].loop && lines[i].loop && lines[i - 1].order[1] === -1;
    offsets.push(offsets[i - 1] + (loop ? LOOP_GAP : END_GAP));
  }
  const length = offsets[offsets.length - 1];
  const scale = length > room ? room / length : 1;
  const first = (side - room) / 2;
  const main = lines.findIndex((l) => l.main);
  const wanted = main < 0 ? (side - length * scale) / 2 : side / 2 - offsets[main] * scale;
  const start = Math.max(first, Math.min(wanted, first + room - length * scale));
  lines.forEach((line, i) => (line.end.at = start + offsets[i] * scale));
}
