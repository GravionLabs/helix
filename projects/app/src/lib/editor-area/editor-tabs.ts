import {
  computed,
  type EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  type Signal,
  signal,
} from '@angular/core';
import {
  type HxEditorLayoutNode,
  type HxEditorSplitDirection,
  hxEditorGroupIds,
  hxRemoveEditorGroup,
  hxSetEditorSplitSizes,
  hxSplitEditorGroup,
} from './editor-layout';
import {
  copyHxEditorState,
  type HxEditorState,
  hxEditorStateMaxId,
  parseHxEditorState,
} from './editor-state';

/**
 * An open tab of the editor area. `id` is chosen by the app and unique across the whole editor area. A tab that is
 * not `pinned` is the preview tab of its group: the next preview open replaces it in place.
 */
export interface HxEditorTab {
  readonly id: string;
  readonly pinned: boolean;
}

/** An editor group: its tabs in order and its active tab (`null` exactly when it has no tabs). */
export interface HxEditorGroup {
  readonly id: number;
  readonly tabs: readonly HxEditorTab[];
  readonly activeId: string | null;
}

/** Options of `HxEditorTabs`. */
export interface HxEditorTabsOptions {
  /** The most tabs a group holds; an open of a new tab beyond it is rejected. Absent or below 1: no limit. */
  readonly tabLimit?: number;
}

/** The options `provideHxEditorTabs` sets. */
export const HX_EDITOR_TABS_OPTIONS = new InjectionToken<HxEditorTabsOptions>(
  'HX_EDITOR_TABS_OPTIONS',
);

/** Sets the options of `HxEditorTabs`, for example the tab limit per group. */
export function provideHxEditorTabs(options: HxEditorTabsOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: HX_EDITOR_TABS_OPTIONS, useValue: options }]);
}

/**
 * What `open` did: `activated` an open tab, `opened` a new one, or `rejected` it because the group is at its tab
 * limit. `removed` holds the preview tab a new tab replaced.
 */
export interface HxEditorOpenResult {
  readonly status: 'activated' | 'opened' | 'rejected';
  readonly removed: readonly string[];
}

/** Where `openToSide` opens a tab: beside `groupId` (default: the focused group) in direction `dir`. */
export interface HxEditorOpenToSideOptions {
  readonly groupId?: number;
  readonly dir: HxEditorSplitDirection;
  /** The share the group beside keeps (0.5 when not between 0 and 1). */
  readonly ratio?: number;
  readonly pin?: boolean;
}

/** What a close command closes: the tab, the other tabs of its group, the tabs to its right, or its whole group. */
export type HxEditorCloseScope = 'tab' | 'others' | 'toTheRight' | 'all';

interface State {
  readonly groups: readonly HxEditorGroup[];
  readonly focusedId: number;
  readonly layout: HxEditorLayoutNode;
}

const NONE: readonly string[] = [];

/**
 * The tabs of the editor area: open, preview and pinned tabs, reorder and the close commands per group, and the
 * groups themselves: split, move between groups, focus and sizes. A tab id is open in at most one group. `groups` is
 * in the reading order of `layout`, and a group that loses its last tab is removed unless it is the only one. The
 * state is replaced, never mutated, and a call that changes nothing leaves every signal with the same value. Every
 * method that removes tabs returns their ids, so the app can drop what it keeps per tab.
 */
@Injectable({ providedIn: 'root' })
export class HxEditorTabs {
  private readonly limit = tabLimitOf(inject(HX_EDITOR_TABS_OPTIONS, { optional: true }));
  // One signal for groups, focus and layout, so that no reader sees one changed without the others.
  private readonly model = signal<State>({
    groups: [{ id: 1, tabs: [], activeId: null }],
    focusedId: 1,
    layout: { kind: 'group', id: 1 },
  });
  // The next group or split id. Ids are never reused, so a late call for a removed id changes nothing.
  private nextId = 2;

  /** The editor groups. */
  readonly groups: Signal<readonly HxEditorGroup[]> = computed(() => this.model().groups);
  /** The id of the focused group. */
  readonly focusedId: Signal<number> = computed(() => this.model().focusedId);
  /** The layout of the groups: a tree of splits whose leaves are the ids of `groups`. */
  readonly layout: Signal<HxEditorLayoutNode> = computed(() => this.model().layout);
  private readonly focused = computed(() => focusedGroup(this.model()));
  /** The tabs of the focused group. */
  readonly tabs: Signal<readonly HxEditorTab[]> = computed(() => this.focused().tabs);
  /** The active tab of the focused group. */
  readonly activeId: Signal<string | null> = computed(() => this.focused().activeId);
  /**
   * The state as a plain JSON value for the app to store. A new value after every change of tabs, active tab,
   * layout, sizes or focus, and none after a call that changes nothing.
   */
  readonly state: Signal<HxEditorState> = computed(() => toEditorState(this.model()));
  /** The ids of all open tabs. */
  readonly openIds: Signal<ReadonlySet<string>> = computed(
    () => new Set(this.groups().flatMap((g) => g.tabs.map((t) => t.id))),
  );

  /** The group the tab is open in. */
  groupOf(id: string): HxEditorGroup | undefined {
    return this.model().groups.find((g) => g.tabs.some((t) => t.id === id));
  }

  /**
   * Opens a tab. An open id is activated and its group focused (and pinned with `pin`). A new id opens in `groupId`
   * (default: the focused group) and focuses it: without `pin` it replaces the preview tab of the group at its place,
   * else it is appended; with `pin` it is appended as a pinned tab and the preview tab stays. The new tab is active.
   * A new tab that would exceed the tab limit, or a new tab for an unknown group, is rejected.
   */
  open(
    id: string,
    options: { readonly pin?: boolean; readonly groupId?: number } = {},
  ): HxEditorOpenResult {
    const pin = options.pin === true;
    const state = this.model();
    const owner = this.groupOf(id);
    if (owner) {
      const tabs = pin ? pinned(owner.tabs, id) : owner.tabs;
      this.commit(withGroup(state, { ...owner, tabs, activeId: id }, owner.id));
      return { status: 'activated', removed: NONE };
    }
    const group =
      options.groupId === undefined
        ? focusedGroup(state)
        : state.groups.find((g) => g.id === options.groupId);
    if (!group) return { status: 'rejected', removed: NONE };
    const tab: HxEditorTab = { id, pinned: pin };
    const previewAt = pin ? -1 : group.tabs.findIndex((t) => !t.pinned);
    if (previewAt >= 0) {
      const replaced = group.tabs[previewAt].id;
      const tabs = group.tabs.map((t, i) => (i === previewAt ? tab : t));
      this.commit(withGroup(state, { ...group, tabs, activeId: id }, group.id));
      return { status: 'opened', removed: [replaced] };
    }
    if (this.isFull(group)) return { status: 'rejected', removed: NONE };
    this.commit(withGroup(state, { ...group, tabs: [...group.tabs, tab], activeId: id }, group.id));
    return { status: 'opened', removed: NONE };
  }

  /**
   * Opens a new id in a new group beside `groupId` (default: the focused group): right of it with `row`, below it with
   * `column`. The group beside keeps `ratio` of its share. The new group is focused and the tab active, pinned with
   * `pin`. An open id is only activated; an unknown group is rejected. Beside the only group while it is empty, the
   * tab opens in that group, so that no empty group stays beside another.
   */
  openToSide(id: string, options: HxEditorOpenToSideOptions): HxEditorOpenResult {
    if (this.activate(id)) return { status: 'activated', removed: NONE };
    const state = this.model();
    const besideId = options.groupId ?? state.focusedId;
    const beside = state.groups.find((g) => g.id === besideId);
    if (!beside) return { status: 'rejected', removed: NONE };
    const tab: HxEditorTab = { id, pinned: options.pin === true };
    if (beside.tabs.length === 0) {
      this.commit(withGroup(state, { ...beside, tabs: [tab], activeId: id }, beside.id));
      return { status: 'opened', removed: NONE };
    }
    this.commit(this.withNewGroup(state, besideId, options.dir, tab, options.ratio));
    return { status: 'opened', removed: NONE };
  }

  /**
   * Moves a tab into a new group right of its group (`row`) or below it (`column`). The tab is pinned and active and
   * the new group focused. Returns the id of the new group, or `null` when the tab is not open or is the only tab of
   * its group.
   */
  split(id: string, dir: HxEditorSplitDirection): number | null {
    const state = this.model();
    const source = this.groupOf(id);
    if (!source || source.tabs.length < 2) return null;
    const next = this.withNewGroup(withGroup(state, withoutTab(source, id)), source.id, dir, {
      id,
      pinned: true,
    });
    this.commit(next);
    return next.focusedId;
  }

  /**
   * Moves a tab into the group `groupId` at `index` (default and beyond the end: the end), pins and activates it and
   * focuses that group. A group left without tabs is removed. Returns `false` when the tab is not open, the group is
   * unknown or the tab's own, or the group is at its tab limit.
   */
  moveToGroup(id: string, groupId: number, index?: number): boolean {
    const state = this.model();
    const source = this.groupOf(id);
    const target = state.groups.find((g) => g.id === groupId);
    if (!source || !target || source === target || this.isFull(target)) return false;
    const tabs = [...target.tabs];
    tabs.splice(insertionIndex(index, tabs.length), 0, { id, pinned: true });
    const moved = withGroup(withGroup(state, withoutTab(source, id)), {
      ...target,
      tabs,
      activeId: id,
    });
    this.commit(removedIfEmpty({ ...moved, focusedId: target.id }, source.id));
    return true;
  }

  /** Focuses a group. Returns `false` for an unknown group. */
  focusGroup(groupId: number): boolean {
    const state = this.model();
    if (!state.groups.some((g) => g.id === groupId)) return false;
    if (state.focusedId !== groupId) this.model.set({ ...state, focusedId: groupId });
    return true;
  }

  /**
   * Sets the sizes of the children of the split `splitId`, normalised to a sum of 1. Returns `false` for an unknown
   * split, a list of the wrong length, or a size that is negative or not finite.
   */
  setSizes(splitId: number, sizes: readonly number[]): boolean {
    const state = this.model();
    const split = findSplit(state.layout, splitId);
    if (
      !split ||
      sizes.length !== split.children.length ||
      !sizes.every((s) => Number.isFinite(s) && s >= 0)
    )
      return false;
    this.model.set({ ...state, layout: hxSetEditorSplitSizes(state.layout, splitId, sizes) });
    return true;
  }

  /** Activates a tab and focuses its group. Returns `false` when the tab is not open. */
  activate(id: string): boolean {
    const group = this.groupOf(id);
    if (!group) return false;
    this.commit(withGroup(this.model(), { ...group, activeId: id }, group.id));
    return true;
  }

  /** Makes a preview tab permanent, so the next preview open does not replace it. Returns `false` when it is not open. */
  pin(id: string): boolean {
    const group = this.groupOf(id);
    if (!group) return false;
    this.commit(withGroup(this.model(), { ...group, tabs: pinned(group.tabs, id) }));
    return true;
  }

  /**
   * Moves the tab at index `from` to index `to` in a group (default: the focused one) and pins it. Returns `false`
   * for an unknown group or an index out of range; moving a tab to its own place changes nothing.
   */
  move(from: number, to: number, groupId: number = this.model().focusedId): boolean {
    const state = this.model();
    const group = state.groups.find((g) => g.id === groupId);
    if (!group || !isIndex(from, group.tabs.length) || !isIndex(to, group.tabs.length))
      return false;
    if (from === to) return true;
    const tabs = [...group.tabs];
    const [tab] = tabs.splice(from, 1);
    tabs.splice(to, 0, tab.pinned ? tab : { ...tab, pinned: true });
    this.commit(withGroup(state, { ...group, tabs }));
    return true;
  }

  /** Activates the tab `delta` places after the active one in the focused group, wrapping around. */
  cycle(delta: number): void {
    const state = this.model();
    const group = focusedGroup(state);
    const count = group.tabs.length;
    const step = Math.trunc(delta);
    if (count < 2 || !Number.isFinite(step)) return;
    const at = group.tabs.findIndex((t) => t.id === group.activeId);
    const next = (((at + step) % count) + count) % count;
    this.commit(withGroup(state, { ...group, activeId: group.tabs[next].id }));
  }

  /**
   * Puts `newId` at the place of `oldId`, with its pinned and active state. When `newId` is open already, it only
   * closes `oldId`. Returns the removed ids: `oldId`, or nothing when `oldId` is not open or both ids are the same.
   */
  replace(oldId: string, newId: string): readonly string[] {
    const group = this.groupOf(oldId);
    if (!group || oldId === newId) return NONE;
    if (this.groupOf(newId)) return this.close(oldId);
    const tabs = group.tabs.map((t) => (t.id === oldId ? { ...t, id: newId } : t));
    const activeId = group.activeId === oldId ? newId : group.activeId;
    this.commit(withGroup(this.model(), { ...group, tabs, activeId }));
    return [oldId];
  }

  /**
   * Closes a tab. When it was active, the tab that takes its place (its right neighbour) becomes active, else the
   * left one, else none. A group left without tabs is removed unless it is the only one. Returns the removed ids.
   */
  close(id: string): readonly string[] {
    const group = this.groupOf(id);
    if (!group) return NONE;
    this.commit(removedIfEmpty(withGroup(this.model(), withoutTab(group, id)), group.id));
    return [id];
  }

  /** Closes every tab of the group but `id` and activates `id`. Returns the removed ids. */
  closeOthers(id: string): readonly string[] {
    const group = this.groupOf(id);
    if (!group) return NONE;
    const tab = group.tabs.find((t) => t.id === id)!;
    const removed = group.tabs.filter((t) => t !== tab).map((t) => t.id);
    if (removed.length === 0) return NONE;
    this.commit(withGroup(this.model(), { ...group, tabs: [tab], activeId: id }));
    return removed;
  }

  /** Closes the tabs after `id` in its group; `id` becomes active when the active tab was among them. */
  closeToTheRight(id: string): readonly string[] {
    const group = this.groupOf(id);
    if (!group) return NONE;
    const keep = group.tabs.findIndex((t) => t.id === id) + 1;
    const removed = group.tabs.slice(keep).map((t) => t.id);
    if (removed.length === 0) return NONE;
    const activeId =
      group.activeId !== null && removed.includes(group.activeId) ? id : group.activeId;
    this.commit(withGroup(this.model(), { ...group, tabs: group.tabs.slice(0, keep), activeId }));
    return removed;
  }

  /**
   * Closes every tab of the group `groupId` and removes the group unless it is the only one. Without `groupId` it
   * closes every tab of the editor area and leaves one empty group (the focused one) as the whole layout. Returns
   * the removed ids.
   */
  closeAll(groupId?: number): readonly string[] {
    const state = this.model();
    if (groupId === undefined) {
      const removed = state.groups.flatMap((g) => g.tabs.map((t) => t.id));
      if (removed.length === 0 && state.groups.length === 1) return NONE;
      const id = state.focusedId;
      this.commit({
        groups: [{ id, tabs: [], activeId: null }],
        focusedId: id,
        layout: { kind: 'group', id },
      });
      return removed;
    }
    const group = state.groups.find((g) => g.id === groupId);
    if (!group || group.tabs.length === 0) return NONE;
    this.commit(removedIfEmpty(withGroup(state, { ...group, tabs: [], activeId: null }), group.id));
    return group.tabs.map((t) => t.id);
  }

  /**
   * Whether the close command of `scope` would close something: `tab` when `id` is open, `others` when its group
   * has other tabs, `toTheRight` when tabs follow it, `all` when its group (without `id`: any group) has tabs.
   */
  canClose(scope: HxEditorCloseScope, id?: string): boolean {
    if (id === undefined) return scope === 'all' && this.openIds().size > 0;
    const group = this.groupOf(id);
    if (!group) return false;
    switch (scope) {
      case 'tab':
        return true;
      case 'others':
        return group.tabs.length > 1;
      case 'toTheRight':
        return group.tabs[group.tabs.length - 1].id !== id;
      case 'all':
        return group.tabs.length > 0;
    }
  }

  /** The state as a plain JSON value that shares no object with the service. */
  snapshot(): HxEditorState {
    return copyHxEditorState(this.state());
  }

  /**
   * Replaces the state with a stored one (parsed JSON), read by `parseHxEditorState` with the tab limit of the
   * service. `keep` drops the tabs the app no longer knows. Returns `false` and changes nothing when the value is not
   * usable or `keep` throws. New groups and splits afterwards get ids no restored one has.
   */
  restore(raw: unknown, options: { readonly keep?: (id: string) => boolean } = {}): boolean {
    const parsed = parseHxEditorState(raw, { keep: options.keep, tabLimit: this.limit });
    if (!parsed) return false;
    this.nextId = Math.max(this.nextId, hxEditorStateMaxId(parsed) + 1);
    this.model.set({ groups: parsed.groups, focusedId: parsed.focusedId, layout: parsed.layout });
    return true;
  }

  private isFull(group: HxEditorGroup): boolean {
    return this.limit !== undefined && group.tabs.length >= this.limit;
  }

  /**
   * The state with a new group that holds only `tab`, placed beside `besideId` in direction `dir` and focused. Takes
   * the new ids from the counter, so call it only for a state that is committed.
   */
  private withNewGroup(
    state: State,
    besideId: number,
    dir: HxEditorSplitDirection,
    tab: HxEditorTab,
    ratio?: number,
  ): State {
    const groupId = this.nextId;
    const splitId = groupId + 1;
    const layout = hxSplitEditorGroup(state.layout, besideId, groupId, dir, splitId, ratio);
    this.nextId = findSplit(layout, splitId) ? splitId + 1 : splitId;
    const group: HxEditorGroup = { id: groupId, tabs: [tab], activeId: tab.id };
    return { groups: inLayoutOrder([...state.groups, group], layout), focusedId: groupId, layout };
  }

  /** Sets the state unless it is the same, so a call that changes nothing notifies no reader. */
  private commit(next: State): void {
    if (next !== this.model()) this.model.set(next);
  }
}

function toEditorState(state: State): HxEditorState {
  return { version: 1, groups: state.groups, layout: state.layout, focusedId: state.focusedId };
}

function tabLimitOf(options: HxEditorTabsOptions | null): number | undefined {
  const limit = options?.tabLimit;
  return limit !== undefined && limit >= 1 ? Math.floor(limit) : undefined;
}

function focusedGroup(state: State): HxEditorGroup {
  return state.groups.find((g) => g.id === state.focusedId) ?? state.groups[0];
}

function insertionIndex(index: number | undefined, length: number): number {
  if (index === undefined || Number.isNaN(index)) return length;
  return Math.min(Math.max(Math.trunc(index), 0), length);
}

function findSplit(
  node: HxEditorLayoutNode,
  splitId: number,
): Extract<HxEditorLayoutNode, { kind: 'split' }> | undefined {
  if (node.kind === 'group') return undefined;
  if (node.id === splitId) return node;
  for (const child of node.children) {
    const found = findSplit(child, splitId);
    if (found) return found;
  }
  return undefined;
}

function inLayoutOrder(
  groups: readonly HxEditorGroup[],
  layout: HxEditorLayoutNode,
): readonly HxEditorGroup[] {
  const byId = new Map(groups.map((g) => [g.id, g]));
  return hxEditorGroupIds(layout).map((id) => byId.get(id)!);
}

/** The group without the tab `id`; when it was active, its right neighbour becomes active, else the left one. */
function withoutTab(group: HxEditorGroup, id: string): HxEditorGroup {
  const index = group.tabs.findIndex((t) => t.id === id);
  const tabs = group.tabs.filter((t) => t.id !== id);
  const activeId =
    group.activeId === id ? (tabs[Math.min(index, tabs.length - 1)]?.id ?? null) : group.activeId;
  return { ...group, tabs, activeId };
}

/**
 * The state without the group `groupId` when it has no tabs and is not the only group: its leaf is removed, its share
 * goes to its neighbours, and when it was focused, the next group in reading order is focused, else the previous.
 */
function removedIfEmpty(state: State, groupId: number): State {
  const group = state.groups.find((g) => g.id === groupId);
  if (!group || group.tabs.length > 0 || state.groups.length < 2) return state;
  const order = hxEditorGroupIds(state.layout);
  const at = order.indexOf(groupId);
  const layout = hxRemoveEditorGroup(state.layout, groupId)!;
  const focusedId =
    state.focusedId === groupId ? (order[at + 1] ?? order[at - 1]) : state.focusedId;
  return { groups: state.groups.filter((g) => g !== group), focusedId, layout };
}

function isIndex(value: number, length: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < length;
}

function pinned(tabs: readonly HxEditorTab[], id: string): readonly HxEditorTab[] {
  return tabs.some((t) => t.id === id && !t.pinned)
    ? tabs.map((t) => (t.id === id ? { ...t, pinned: true } : t))
    : tabs;
}

/**
 * The state with `group` in place of the group of the same id, and focused on `focusId` when given. Returns `state`
 * itself when nothing differs, and keeps an unchanged group by identity.
 */
function withGroup(state: State, group: HxEditorGroup, focusId: number = state.focusedId): State {
  const current = state.groups.find((g) => g.id === group.id);
  const same =
    current !== undefined && current.tabs === group.tabs && current.activeId === group.activeId;
  if (same && focusId === state.focusedId) return state;
  return {
    groups: same ? state.groups : state.groups.map((g) => (g.id === group.id ? group : g)),
    focusedId: focusId,
    layout: state.layout,
  };
}
