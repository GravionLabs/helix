/** How a split lays out its children: side by side (`row`) or stacked (`column`). */
export type HxEditorSplitDirection = 'row' | 'column';

/** The layout of the editor area: a tree of splits whose leaves are editor groups. */
export type HxEditorLayoutNode =
  | { kind: 'group'; id: number }
  | {
      kind: 'split';
      id: number;
      dir: HxEditorSplitDirection;
      children: readonly HxEditorLayoutNode[];
      sizes: readonly number[];
    };

/** Ids of the groups in reading order (left to right, top to bottom). */
export function hxEditorGroupIds(node: HxEditorLayoutNode): number[] {
  return node.kind === 'group' ? [node.id] : node.children.flatMap(hxEditorGroupIds);
}

function normalize(sizes: readonly number[]): number[] {
  const total = sizes.reduce((a, b) => a + b, 0);
  return total > 0 ? sizes.map((s) => s / total) : sizes.map(() => 1 / sizes.length);
}

/**
 * Puts a new group `newId` after group `groupId` in direction `dir`. The group keeps `ratio` of its
 * share (0.5 when `ratio` is not between 0 and 1). Inside a split of the same direction the new
 * group becomes the next sibling, else a nested split (`splitId`) takes the place of the group.
 */
export function hxSplitEditorGroup(
  node: HxEditorLayoutNode,
  groupId: number,
  newId: number,
  dir: HxEditorSplitDirection,
  splitId: number,
  ratio = 0.5,
): HxEditorLayoutNode {
  const keep = ratio > 0 && ratio < 1 ? ratio : 0.5;
  if (node.kind === 'group') {
    if (node.id !== groupId) return node;
    return {
      kind: 'split',
      id: splitId,
      dir,
      children: [node, { kind: 'group', id: newId }],
      sizes: [keep, 1 - keep],
    };
  }
  const at = node.children.findIndex((c) => c.kind === 'group' && c.id === groupId);
  if (at >= 0 && node.dir === dir) {
    const children = [...node.children];
    children.splice(at + 1, 0, { kind: 'group', id: newId });
    const sizes = [...node.sizes];
    sizes.splice(at, 1, node.sizes[at] * keep, node.sizes[at] * (1 - keep));
    return { ...node, children, sizes };
  }
  return {
    ...node,
    children: node.children.map((c) => hxSplitEditorGroup(c, groupId, newId, dir, splitId, ratio)),
  };
}

/** Removes a group; its share goes to the siblings in proportion and a split left with one child collapses. */
export function hxRemoveEditorGroup(
  node: HxEditorLayoutNode,
  groupId: number,
): HxEditorLayoutNode | null {
  if (node.kind === 'group') return node.id === groupId ? null : node;
  const kept: { child: HxEditorLayoutNode; size: number }[] = [];
  node.children.forEach((child, i) => {
    const next = hxRemoveEditorGroup(child, groupId);
    if (next) kept.push({ child: next, size: node.sizes[i] });
  });
  if (kept.length === 0) return null;
  if (kept.length === 1) return kept[0].child;
  return {
    ...node,
    children: kept.map((k) => k.child),
    sizes: normalize(kept.map((k) => k.size)),
  };
}

/** Replaces the sizes of the split `splitId`, normalised to a sum of 1; a list of the wrong length is ignored. */
export function hxSetEditorSplitSizes(
  node: HxEditorLayoutNode,
  splitId: number,
  sizes: readonly number[],
): HxEditorLayoutNode {
  if (node.kind === 'group') return node;
  if (node.id === splitId) {
    return sizes.length === node.children.length ? { ...node, sizes: normalize(sizes) } : node;
  }
  return {
    ...node,
    children: node.children.map((c) => hxSetEditorSplitSizes(c, splitId, sizes)),
  };
}

/**
 * Moves the divider after pane `index` by `delta` (a fraction of the whole), taking from and giving
 * to its two neighbors only, keeping their sum. Neither goes below `min` (or below half of the pair
 * when the pair is smaller than twice `min`).
 */
export function hxResizeEditorSizes(
  sizes: readonly number[],
  index: number,
  delta: number,
  min = 0.1,
): number[] {
  if (index < 0 || index >= sizes.length - 1) return [...sizes];
  const pair = sizes[index] + sizes[index + 1];
  const floor = Math.min(min, pair / 2);
  const first = Math.min(Math.max(sizes[index] + delta, floor), pair - floor);
  const next = [...sizes];
  next[index] = first;
  next[index + 1] = pair - first;
  return next;
}

/**
 * Type guard for stored layouts: a tree of groups and splits with at least two children per split,
 * one finite size of zero or more per child (a size of zero is a collapsed pane, as `setSizes` allows)
 * and a known direction. The ids of the groups found are pushed
 * to `seenGroupIds`, so the caller can compare them with its own groups.
 */
export function isHxEditorLayout(raw: unknown, seenGroupIds: number[]): raw is HxEditorLayoutNode {
  if (typeof raw !== 'object' || raw === null) return false;
  const n = raw as Record<string, unknown>;
  if (!Number.isInteger(n['id'])) return false;
  if (n['kind'] === 'group') {
    seenGroupIds.push(n['id'] as number);
    return true;
  }
  const { children, sizes, dir } = n;
  return (
    n['kind'] === 'split' &&
    (dir === 'row' || dir === 'column') &&
    Array.isArray(children) &&
    children.length >= 2 &&
    Array.isArray(sizes) &&
    sizes.length === children.length &&
    sizes.every((s) => typeof s === 'number' && Number.isFinite(s) && s >= 0) &&
    children.every((c) => isHxEditorLayout(c, seenGroupIds))
  );
}
