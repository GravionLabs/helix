/** A node or a passing line in one rank, at the middle of its width across the flow. */
export interface RankItem {
  rank: number;
  size: number;
  center: number;
}

/** A main way from its step to the next, with the places it passes in between. */
export type MainWay = readonly RankItem[];

/**
 * The weight of dagre keeps a main way short, not straight. This puts the main ways on one line,
 * one step of each rank, and moves the rest of the rank away from it in the order it has.
 */
export function straighten(
  items: readonly RankItem[],
  ways: readonly MainWay[],
  space: (a: RankItem, b: RankItem) => number,
): void {
  const fixed = new Map<number, RankItem>();
  for (const way of [...ways].sort((a, b) => a[0].rank - b[0].rank)) {
    for (const [i, item] of way.entries()) {
      if (fixed.has(item.rank)) continue;
      // The first step of a way is where its line starts; the next ones go there.
      if (i) item.center = way[i - 1].center;
      fixed.set(item.rank, item);
    }
  }
  for (const [rank, held] of fixed) {
    const others = items.filter((o) => o.rank === rank && o !== held);
    const before = others.filter((o) => o.center < held.center);
    const after = others.filter((o) => o.center >= held.center);
    let last = held;
    for (const item of before.sort((a, b) => b.center - a.center)) {
      item.center = Math.min(item.center, last.center - space(item, last));
      last = item;
    }
    last = held;
    for (const item of after.sort((a, b) => a.center - b.center)) {
      item.center = Math.max(item.center, last.center + space(last, item));
      last = item;
    }
  }
}
