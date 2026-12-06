import {
  type HxEditorLayoutNode,
  hxEditorGroupIds,
  hxRemoveEditorGroup,
  isHxEditorLayout,
} from './editor-layout';
import type { HxEditorGroup, HxEditorTab } from './editor-tabs';

/**
 * The persisted state of the editor area (ADR 0037): the groups with their tabs and active tab, the split tree with
 * its sizes and the focused group. A plain JSON value; `version` changes with every change of the format.
 */
export interface HxEditorState {
  readonly version: 1;
  readonly groups: readonly HxEditorGroup[];
  readonly layout: HxEditorLayoutNode;
  readonly focusedId: number;
}

/** Options of `parseHxEditorState`. */
export interface HxEditorStateParseOptions {
  /** Whether a stored tab is kept; `false` drops it. Absent: every tab is kept. */
  readonly keep?: (id: string) => boolean;
  /** The most tabs a group holds; a longer stored group is cut to it, keeping its active tab. Absent: no limit. */
  readonly tabLimit?: number;
}

const SUM_TOLERANCE = 1e-6;

/**
 * Reads a stored editor state (parsed JSON) defensively. Returns `null` for anything inconsistent: another `version`,
 * no groups, a tab id in two places, a group without a leaf or a leaf without a group, an `activeId` that is not a tab
 * of its group, a `focusedId` that is no group, an invalid layout (split with fewer than two children, sizes that are
 * not positive or do not sum to 1, an id used twice), or a `keep` that throws. Never throws.
 *
 * A usable value is then brought in line with the invariants of `HxEditorTabs`: tabs `keep` rejects are dropped (the
 * active tab falls to the first remaining one), groups left empty are removed with their leaf unless none has tabs,
 * a group longer than `tabLimit` is cut to it keeping its active tab, and of several preview tabs in a group the
 * first stays the preview tab while the others are pinned. The result shares no object with `raw`.
 */
export function parseHxEditorState(
  raw: unknown,
  options: HxEditorStateParseOptions = {},
): HxEditorState | null {
  try {
    const checked = checkedState(raw);
    return checked && normalized(checked, options);
  } catch {
    return null;
  }
}

/** The highest group or split id of the state. */
export function hxEditorStateMaxId(state: HxEditorState): number {
  return Math.max(...state.groups.map((g) => g.id), ...nodeIds(state.layout));
}

/** A deep copy of the state, so that a reader's change does not reach the source. */
export function copyHxEditorState(state: HxEditorState): HxEditorState {
  return {
    version: 1,
    groups: state.groups.map((g) => ({
      id: g.id,
      tabs: g.tabs.map((t) => ({ id: t.id, pinned: t.pinned })),
      activeId: g.activeId,
    })),
    layout: copyLayout(state.layout),
    focusedId: state.focusedId,
  };
}

/** The value as a state when it is consistent, as a copy; `null` otherwise. */
function checkedState(raw: unknown): HxEditorState | null {
  if (!isRecord(raw) || raw['version'] !== 1) return null;
  const { groups, layout, focusedId } = raw;
  if (!Array.isArray(groups) || groups.length === 0) return null;
  const tabIds = new Set<string>();
  const byId = new Map<number, HxEditorGroup>();
  for (const g of groups) {
    const group = checkedGroup(g, tabIds);
    if (!group || byId.has(group.id)) return null;
    byId.set(group.id, group);
  }
  const leaves: number[] = [];
  if (!isHxEditorLayout(layout, leaves) || !hasValidSizes(layout)) return null;
  const ids = nodeIds(layout);
  if (!ids.every(Number.isSafeInteger) || new Set(ids).size !== ids.length) return null;
  if (leaves.length !== byId.size || !leaves.every((id) => byId.has(id))) return null;
  if (typeof focusedId !== 'number' || !byId.has(focusedId)) return null;
  return {
    version: 1,
    groups: hxEditorGroupIds(layout).map((id) => byId.get(id)!),
    layout: copyLayout(layout),
    focusedId,
  };
}

/** The group as a copy when it is well formed; its tab ids are added to `tabIds`, a repeated one rejects it. */
function checkedGroup(raw: unknown, tabIds: Set<string>): HxEditorGroup | null {
  if (!isRecord(raw) || !Number.isSafeInteger(raw['id']) || !Array.isArray(raw['tabs']))
    return null;
  const tabs: HxEditorTab[] = [];
  for (const t of raw['tabs'] as unknown[]) {
    if (!isRecord(t) || typeof t['id'] !== 'string' || typeof t['pinned'] !== 'boolean')
      return null;
    if (tabIds.has(t['id'])) return null;
    tabIds.add(t['id']);
    tabs.push({ id: t['id'], pinned: t['pinned'] });
  }
  const activeId = raw['activeId'];
  const activeOk = activeId === null ? tabs.length === 0 : tabs.some((t) => t.id === activeId);
  if (!activeOk) return null;
  return { id: raw['id'] as number, tabs, activeId: activeId as string | null };
}

/** The checked state with the dropped tabs, the empty groups, the tab limit and the single preview tab applied. */
function normalized(state: HxEditorState, options: HxEditorStateParseOptions): HxEditorState {
  const keep = options.keep;
  const limit = tabLimitOf(options.tabLimit);
  const groups = state.groups.map((g) => {
    const tabs = keep ? g.tabs.filter((t) => keep(t.id)) : g.tabs;
    const activeId = tabs.some((t) => t.id === g.activeId) ? g.activeId : (tabs[0]?.id ?? null);
    return singlePreview(cut({ ...g, tabs, activeId }, limit));
  });
  if (groups.every((g) => g.tabs.length === 0)) {
    const id = state.focusedId;
    return {
      version: 1,
      groups: [{ id, tabs: [], activeId: null }],
      layout: { kind: 'group', id },
      focusedId: id,
    };
  }
  let layout = state.layout;
  let focusedId = state.focusedId;
  for (const empty of groups.filter((g) => g.tabs.length === 0)) {
    const order = hxEditorGroupIds(layout);
    const at = order.indexOf(empty.id);
    if (focusedId === empty.id) focusedId = order[at + 1] ?? order[at - 1];
    layout = hxRemoveEditorGroup(layout, empty.id)!;
  }
  return { version: 1, groups: groups.filter((g) => g.tabs.length > 0), layout, focusedId };
}

/** The group cut to `limit` tabs: the first ones, with the active tab in place of the last when it is beyond. */
function cut(group: HxEditorGroup, limit: number | undefined): HxEditorGroup {
  if (limit === undefined || group.tabs.length <= limit) return group;
  const at = group.tabs.findIndex((t) => t.id === group.activeId);
  const tabs =
    at < limit ? group.tabs.slice(0, limit) : [...group.tabs.slice(0, limit - 1), group.tabs[at]];
  return { ...group, tabs };
}

/** The group with only its first preview tab left as a preview tab. */
function singlePreview(group: HxEditorGroup): HxEditorGroup {
  const first = group.tabs.findIndex((t) => !t.pinned);
  if (first < 0) return group;
  const tabs = group.tabs.map((t, i) => (i > first && !t.pinned ? { ...t, pinned: true } : t));
  return { ...group, tabs };
}

function tabLimitOf(limit: number | undefined): number | undefined {
  return limit !== undefined && limit >= 1 ? Math.floor(limit) : undefined;
}

/** Whether the sizes of every split sum to 1. */
function hasValidSizes(node: HxEditorLayoutNode): boolean {
  if (node.kind === 'group') return true;
  const sum = node.sizes.reduce((a, b) => a + b, 0);
  return Math.abs(sum - 1) <= SUM_TOLERANCE && node.children.every(hasValidSizes);
}

function nodeIds(node: HxEditorLayoutNode): number[] {
  return node.kind === 'group' ? [node.id] : [node.id, ...node.children.flatMap(nodeIds)];
}

function copyLayout(node: HxEditorLayoutNode): HxEditorLayoutNode {
  return node.kind === 'group'
    ? { kind: 'group', id: node.id }
    : {
        kind: 'split',
        id: node.id,
        dir: node.dir,
        children: node.children.map(copyLayout),
        sizes: [...node.sizes],
      };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
