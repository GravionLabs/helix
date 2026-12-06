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

/** What a close command closes: the tab, the other tabs of its group, the tabs to its right, or its whole group. */
export type HxEditorCloseScope = 'tab' | 'others' | 'toTheRight' | 'all';

interface State {
  readonly groups: readonly HxEditorGroup[];
  readonly focusedId: number;
}

const NONE: readonly string[] = [];

/**
 * The tabs of the editor area: open, preview and pinned tabs, reorder and the close commands per group. A tab id is
 * open in at most one group. The state of a group is replaced, never mutated, and a call that changes nothing leaves
 * every signal with the same value. Every method that removes tabs returns their ids, so the app can drop what it
 * keeps per tab.
 */
@Injectable({ providedIn: 'root' })
export class HxEditorTabs {
  private readonly limit = tabLimitOf(inject(HX_EDITOR_TABS_OPTIONS, { optional: true }));
  // One signal for groups and focus, so that no reader sees one changed without the other.
  private readonly state = signal<State>({
    groups: [{ id: 1, tabs: [], activeId: null }],
    focusedId: 1,
  });

  /** The editor groups. */
  readonly groups: Signal<readonly HxEditorGroup[]> = computed(() => this.state().groups);
  /** The id of the focused group. */
  readonly focusedId: Signal<number> = computed(() => this.state().focusedId);
  private readonly focused = computed(() => focusedGroup(this.state()));
  /** The tabs of the focused group. */
  readonly tabs: Signal<readonly HxEditorTab[]> = computed(() => this.focused().tabs);
  /** The active tab of the focused group. */
  readonly activeId: Signal<string | null> = computed(() => this.focused().activeId);
  /** The ids of all open tabs. */
  readonly openIds: Signal<ReadonlySet<string>> = computed(
    () => new Set(this.groups().flatMap((g) => g.tabs.map((t) => t.id))),
  );

  /** The group the tab is open in. */
  groupOf(id: string): HxEditorGroup | undefined {
    return this.state().groups.find((g) => g.tabs.some((t) => t.id === id));
  }

  /**
   * Opens a tab. An open id is activated and its group focused (and pinned with `pin`). A new id without `pin`
   * replaces the preview tab of the focused group at its place, else it is appended; with `pin` it is appended as a
   * pinned tab and the preview tab stays. The new tab is active. A new tab that would exceed the tab limit is rejected.
   */
  open(id: string, options: { readonly pin?: boolean } = {}): HxEditorOpenResult {
    const pin = options.pin === true;
    const state = this.state();
    const owner = this.groupOf(id);
    if (owner) {
      const tabs = pin ? pinned(owner.tabs, id) : owner.tabs;
      this.commit(withGroup(state, { ...owner, tabs, activeId: id }, owner.id));
      return { status: 'activated', removed: NONE };
    }
    const group = focusedGroup(state);
    const tab: HxEditorTab = { id, pinned: pin };
    const previewAt = pin ? -1 : group.tabs.findIndex((t) => !t.pinned);
    if (previewAt >= 0) {
      const replaced = group.tabs[previewAt].id;
      const tabs = group.tabs.map((t, i) => (i === previewAt ? tab : t));
      this.commit(withGroup(state, { ...group, tabs, activeId: id }));
      return { status: 'opened', removed: [replaced] };
    }
    if (this.limit !== undefined && group.tabs.length >= this.limit)
      return { status: 'rejected', removed: NONE };
    this.commit(withGroup(state, { ...group, tabs: [...group.tabs, tab], activeId: id }));
    return { status: 'opened', removed: NONE };
  }

  /** Activates a tab and focuses its group. Returns `false` when the tab is not open. */
  activate(id: string): boolean {
    const group = this.groupOf(id);
    if (!group) return false;
    this.commit(withGroup(this.state(), { ...group, activeId: id }, group.id));
    return true;
  }

  /** Makes a preview tab permanent, so the next preview open does not replace it. Returns `false` when it is not open. */
  pin(id: string): boolean {
    const group = this.groupOf(id);
    if (!group) return false;
    this.commit(withGroup(this.state(), { ...group, tabs: pinned(group.tabs, id) }));
    return true;
  }

  /**
   * Moves the tab at index `from` to index `to` in a group (default: the focused one) and pins it. Returns `false`
   * for an unknown group or an index out of range; moving a tab to its own place changes nothing.
   */
  move(from: number, to: number, groupId: number = this.state().focusedId): boolean {
    const state = this.state();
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
    const state = this.state();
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
    this.commit(withGroup(this.state(), { ...group, tabs, activeId }));
    return [oldId];
  }

  /**
   * Closes a tab. When it was active, the tab that takes its place (its right neighbour) becomes active, else the
   * left one, else none. Returns the removed ids.
   */
  close(id: string): readonly string[] {
    const group = this.groupOf(id);
    if (!group) return NONE;
    const index = group.tabs.findIndex((t) => t.id === id);
    const tabs = group.tabs.filter((t) => t.id !== id);
    const activeId =
      group.activeId === id ? (tabs[Math.min(index, tabs.length - 1)]?.id ?? null) : group.activeId;
    this.commit(withGroup(this.state(), { ...group, tabs, activeId }));
    return [id];
  }

  /** Closes every tab of the group but `id` and activates `id`. Returns the removed ids. */
  closeOthers(id: string): readonly string[] {
    const group = this.groupOf(id);
    if (!group) return NONE;
    const tab = group.tabs.find((t) => t.id === id)!;
    const removed = group.tabs.filter((t) => t !== tab).map((t) => t.id);
    if (removed.length === 0) return NONE;
    this.commit(withGroup(this.state(), { ...group, tabs: [tab], activeId: id }));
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
    this.commit(withGroup(this.state(), { ...group, tabs: group.tabs.slice(0, keep), activeId }));
    return removed;
  }

  /** Closes every tab of a group (default: the focused one). Returns the removed ids. */
  closeAll(groupId: number = this.state().focusedId): readonly string[] {
    const state = this.state();
    const group = state.groups.find((g) => g.id === groupId);
    if (!group || group.tabs.length === 0) return NONE;
    this.commit(withGroup(state, { ...group, tabs: [], activeId: null }));
    return group.tabs.map((t) => t.id);
  }

  /**
   * Whether the close command of `scope` would close something: `tab` when `id` is open, `others` when its group
   * has other tabs, `toTheRight` when tabs follow it, `all` when its group (without `id`: the focused one) has tabs.
   */
  canClose(scope: HxEditorCloseScope, id?: string): boolean {
    const group =
      id === undefined
        ? scope === 'all'
          ? focusedGroup(this.state())
          : undefined
        : this.groupOf(id);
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

  /** Sets the state unless it is the same, so a call that changes nothing notifies no reader. */
  private commit(next: State): void {
    if (next !== this.state()) this.state.set(next);
  }
}

function tabLimitOf(options: HxEditorTabsOptions | null): number | undefined {
  const limit = options?.tabLimit;
  return limit !== undefined && limit >= 1 ? Math.floor(limit) : undefined;
}

function focusedGroup(state: State): HxEditorGroup {
  return state.groups.find((g) => g.id === state.focusedId) ?? state.groups[0];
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
  };
}
