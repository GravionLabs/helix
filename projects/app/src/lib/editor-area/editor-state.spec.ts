import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { hxEditorGroupIds, type HxEditorLayoutNode } from './editor-layout';
import { type HxEditorState, parseHxEditorState } from './editor-state';
import { HxEditorTabs, type HxEditorTabsOptions, provideHxEditorTabs } from './editor-tabs';
import * as publicApi from '../../public-api';

/** Two groups side by side: 1 with a, b (b active, c preview) and 2 with d; group 2 focused. */
function twoGroups(): HxEditorState {
  return {
    version: 1,
    groups: [
      {
        id: 1,
        tabs: [
          { id: 'a', pinned: true },
          { id: 'b', pinned: true },
          { id: 'c', pinned: false },
        ],
        activeId: 'b',
      },
      { id: 2, tabs: [{ id: 'd', pinned: true }], activeId: 'd' },
    ],
    layout: {
      kind: 'split',
      id: 3,
      dir: 'row',
      children: [
        { kind: 'group', id: 1 },
        { kind: 'group', id: 2 },
      ],
      sizes: [0.25, 0.75],
    },
    focusedId: 2,
  };
}

/** A deep, mutable copy of a state, to build an invalid one from a valid one. */
function mutable(state: HxEditorState = twoGroups()): any {
  return JSON.parse(JSON.stringify(state));
}

describe('parseHxEditorState', () => {
  it('reads a valid state as an equal copy', () => {
    const raw = twoGroups();
    const parsed = parseHxEditorState(raw);
    expect(parsed).toEqual(raw);
    expect(parsed).not.toBe(raw);
    expect(parsed!.groups[0]).not.toBe(raw.groups[0]);
    expect(parsed!.layout).not.toBe(raw.layout);
  });

  it('reads the groups in the reading order of the layout', () => {
    const raw = mutable();
    raw.groups.reverse();
    expect(parseHxEditorState(raw)!.groups.map((g) => g.id)).toEqual([1, 2]);
  });

  it.each([
    ['null', null],
    ['a string', 'state'],
    ['an array', [twoGroups()]],
    ['a number', 1],
  ])('returns null for %s', (_, raw) => {
    expect(parseHxEditorState(raw)).toBeNull();
  });

  const invalid: [string, (s: any) => void][] = [
    ['another version', (s) => (s.version = 2)],
    ['no version', (s) => delete s.version],
    ['no groups', (s) => delete s.groups],
    ['an empty group list', (s) => (s.groups = [])],
    ['groups that are no array', (s) => (s.groups = { 1: s.groups[0] })],
    ['a group that is null', (s) => (s.groups[1] = null)],
    ['a group without an integer id', (s) => (s.groups[0].id = '1')],
    ['a group with tabs that are no array', (s) => (s.groups[0].tabs = 'a')],
    ['a tab without a string id', (s) => (s.groups[0].tabs[0].id = 1)],
    ['a tab without a boolean pinned', (s) => (s.groups[0].tabs[0].pinned = 'yes')],
    ['a tab that is null', (s) => (s.groups[0].tabs[0] = null)],
    ['a tab id twice in one group', (s) => (s.groups[0].tabs[1].id = 'a')],
    ['a tab id in two groups', (s) => (s.groups[1].tabs[0].id = 'a')],
    ['two groups with the same id', (s) => (s.groups[1].id = 1)],
    ['an activeId that is no tab of its group', (s) => (s.groups[0].activeId = 'd')],
    ['an activeId that is missing', (s) => delete s.groups[0].activeId],
    ['an activeId null for a group with tabs', (s) => (s.groups[0].activeId = null)],
    ['an activeId for a group without tabs', (s) => (s.groups[1].tabs = [])],
    ['a group without a leaf', (s) => s.groups.push({ id: 9, tabs: [], activeId: null })],
    ['a leaf without a group', (s) => s.groups.pop()],
    ['a leaf twice', (s) => (s.layout.children[1].id = 1)],
    ['a focusedId that is no group', (s) => (s.focusedId = 3)],
    ['a focusedId that is no number', (s) => (s.focusedId = '2')],
    ['no layout', (s) => delete s.layout],
    [
      'a split with one child',
      (s) => (s.layout = { ...s.layout, children: [s.layout.children[0]], sizes: [1] }),
    ],
    ['a split of unknown direction', (s) => (s.layout.dir = 'diagonal')],
    ['sizes of the wrong length', (s) => (s.layout.sizes = [1])],
    ['sizes that are all zero', (s) => (s.layout.sizes = [0, 0])],
    ['a size that is no number', (s) => (s.layout.sizes = ['0.5', 0.5])],
    ['sizes that do not sum to 1', (s) => (s.layout.sizes = [1, 3])],
    ['a split id equal to a group id', (s) => (s.layout.id = 1)],
    ['an id that is no safe integer', (s) => (s.layout.id = 2 ** 60)],
  ];
  it.each(invalid)('returns null for %s', (_, change) => {
    const raw = mutable();
    change(raw);
    expect(parseHxEditorState(raw)).toBeNull();
  });

  it('returns null and does not throw for a layout nested too deep', () => {
    let layout: unknown = { kind: 'group', id: 1 };
    for (let i = 0; i < 100_000; i++) {
      const leaf = { kind: 'group', id: -i - 1 };
      layout = {
        kind: 'split',
        id: i + 2,
        dir: 'row',
        children: [layout, leaf],
        sizes: [0.5, 0.5],
      };
    }
    const raw = { version: 1, groups: [{ id: 1, tabs: [], activeId: null }], layout, focusedId: 1 };
    expect(parseHxEditorState(raw)).toBeNull();
  });

  it('returns null when keep throws', () => {
    const keep = () => {
      throw new Error('boom');
    };
    expect(parseHxEditorState(twoGroups(), { keep })).toBeNull();
  });

  it('accepts sizes that sum to 1 within rounding', () => {
    const raw = mutable();
    raw.layout = {
      ...raw.layout,
      children: [...raw.layout.children, { kind: 'group', id: 4 }],
      sizes: [0.1, 0.2, 0.7000000000000001],
    };
    raw.groups.push({ id: 4, tabs: [{ id: 'e', pinned: true }], activeId: 'e' });
    expect(parseHxEditorState(raw)).not.toBeNull();
  });

  describe('keep', () => {
    it('drops the tabs keep rejects and keeps the active one', () => {
      const parsed = parseHxEditorState(twoGroups(), { keep: (id) => id !== 'a' })!;
      expect(parsed.groups[0].tabs.map((t) => t.id)).toEqual(['b', 'c']);
      expect(parsed.groups[0].activeId).toBe('b');
    });

    it('lets the active tab fall to the first remaining tab', () => {
      const parsed = parseHxEditorState(twoGroups(), { keep: (id) => id !== 'b' })!;
      expect(parsed.groups[0].tabs.map((t) => t.id)).toEqual(['a', 'c']);
      expect(parsed.groups[0].activeId).toBe('a');
    });

    it('removes a group left empty with its leaf and moves the focus', () => {
      const parsed = parseHxEditorState(twoGroups(), { keep: (id) => id !== 'd' })!;
      expect(parsed.groups.map((g) => g.id)).toEqual([1]);
      expect(parsed.layout).toEqual({ kind: 'group', id: 1 });
      expect(parsed.focusedId).toBe(1);
    });

    it('gives the share of a removed group to its siblings', () => {
      const raw = mutable();
      raw.layout.children.push({ kind: 'group', id: 4 });
      raw.layout.sizes = [0.25, 0.5, 0.25];
      raw.groups.push({ id: 4, tabs: [{ id: 'e', pinned: true }], activeId: 'e' });
      const parsed = parseHxEditorState(raw, { keep: (id) => id !== 'd' })!;
      expect(parsed.layout).toEqual({
        kind: 'split',
        id: 3,
        dir: 'row',
        children: [
          { kind: 'group', id: 1 },
          { kind: 'group', id: 4 },
        ],
        sizes: [0.5, 0.5],
      });
      expect(parsed.focusedId).toBe(4);
    });

    it('keeps the focused group, empty, as the whole layout when no tab is left', () => {
      const parsed = parseHxEditorState(twoGroups(), { keep: () => false })!;
      expect(parsed).toEqual({
        version: 1,
        groups: [{ id: 2, tabs: [], activeId: null }],
        layout: { kind: 'group', id: 2 },
        focusedId: 2,
      });
    });
  });

  describe('tabLimit', () => {
    function group(activeId: string): HxEditorState {
      const tabs = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, pinned: true }));
      return {
        version: 1,
        groups: [{ id: 1, tabs, activeId }],
        layout: { kind: 'group', id: 1 },
        focusedId: 1,
      };
    }

    it('cuts a longer group to the first tabs when the active one is among them', () => {
      const parsed = parseHxEditorState(group('b'), { tabLimit: 3 })!;
      expect(parsed.groups[0].tabs.map((t) => t.id)).toEqual(['a', 'b', 'c']);
      expect(parsed.groups[0].activeId).toBe('b');
    });

    it('keeps the active tab when it is beyond the limit', () => {
      const parsed = parseHxEditorState(group('e'), { tabLimit: 3 })!;
      expect(parsed.groups[0].tabs.map((t) => t.id)).toEqual(['a', 'b', 'e']);
      expect(parsed.groups[0].activeId).toBe('e');
    });

    it('cuts nothing without a limit or with one below 1', () => {
      expect(parseHxEditorState(group('a'))!.groups[0].tabs).toHaveLength(5);
      expect(parseHxEditorState(group('a'), { tabLimit: 0 })!.groups[0].tabs).toHaveLength(5);
    });
  });

  it('pins every preview tab of a group but the first', () => {
    const raw = mutable();
    raw.groups[0].tabs = [
      { id: 'a', pinned: true },
      { id: 'b', pinned: false },
      { id: 'c', pinned: false },
      { id: 'x', pinned: false },
    ];
    const parsed = parseHxEditorState(raw)!;
    expect(parsed.groups[0].tabs).toEqual([
      { id: 'a', pinned: true },
      { id: 'b', pinned: false },
      { id: 'c', pinned: true },
      { id: 'x', pinned: true },
    ]);
  });

  it('is exported with its type from the main entry', () => {
    expect(publicApi.parseHxEditorState).toBe(parseHxEditorState);
  });
});

describe('HxEditorTabs snapshot and restore', () => {
  let tabs: HxEditorTabs;

  function setup(options?: HxEditorTabsOptions): HxEditorTabs {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: options ? [provideHxEditorTabs(options)] : [] });
    tabs = TestBed.inject(HxEditorTabs);
    return tabs;
  }

  function signals(t: HxEditorTabs = tabs): unknown[] {
    return [t.groups(), t.focusedId(), t.layout(), t.tabs(), t.activeId(), t.openIds(), t.state()];
  }

  /** Builds three groups: a nested column split right of group 1, with sizes changed and a preview tab. */
  function build(): void {
    tabs.open('a', { pin: true });
    tabs.open('b');
    tabs.openToSide('c', { dir: 'row', ratio: 0.3 });
    tabs.openToSide('d', { dir: 'column', pin: true });
    tabs.open('e', { pin: true });
    const outer = tabs.layout() as Extract<HxEditorLayoutNode, { kind: 'split' }>;
    tabs.setSizes(outer.id, [0.4, 0.6]);
    tabs.activate('a');
  }

  beforeEach(() => setup());

  it('snapshots the initial state', () => {
    expect(tabs.snapshot()).toEqual({
      version: 1,
      groups: [{ id: 1, tabs: [], activeId: null }],
      layout: { kind: 'group', id: 1 },
      focusedId: 1,
    });
  });

  it('restores a snapshot on a fresh service', () => {
    build();
    const before = { groups: tabs.groups(), layout: tabs.layout(), focusedId: tabs.focusedId() };
    const stored = tabs.snapshot();
    const fresh = setup();
    expect(fresh.restore(stored)).toBe(true);
    expect(fresh.groups()).toEqual(before.groups);
    expect(fresh.layout()).toEqual(before.layout);
    expect(fresh.focusedId()).toBe(before.focusedId);
    expect(fresh.snapshot()).toEqual(stored);
  });

  it('restores a split with a size of zero that setSizes stored', () => {
    build();
    const outer = tabs.layout() as Extract<HxEditorLayoutNode, { kind: 'split' }>;
    expect(tabs.setSizes(outer.id, [1, 0])).toBe(true);
    const stored = tabs.snapshot();
    const fresh = setup();
    expect(fresh.restore(JSON.parse(JSON.stringify(stored)))).toBe(true);
    expect(fresh.layout()).toEqual(tabs.layout());
    expect(fresh.snapshot()).toEqual(stored);
  });

  it('restores a snapshot through JSON', () => {
    build();
    const stored = tabs.snapshot();
    const fresh = setup();
    expect(fresh.restore(JSON.parse(JSON.stringify(stored)))).toBe(true);
    expect(fresh.snapshot()).toEqual(stored);
  });

  it('returns a snapshot that shares no object with the service', () => {
    build();
    const before = JSON.stringify(tabs.snapshot());
    const shot = mutable(tabs.snapshot());
    const direct = tabs.snapshot() as any;
    direct.groups[0].tabs[0].id = 'changed';
    direct.groups.pop();
    direct.layout.sizes[0] = 9;
    expect(JSON.stringify(tabs.snapshot())).toBe(before);
    expect(JSON.stringify(tabs.state())).toBe(JSON.stringify(shot));
  });

  it('does not change the state when the restored value is changed afterwards', () => {
    const raw = mutable();
    tabs.restore(raw);
    raw.groups[0].tabs[0].id = 'changed';
    raw.layout.sizes[0] = 0.9;
    expect(tabs.snapshot()).toEqual(twoGroups());
  });

  it('rejects an unusable value and changes no signal', () => {
    build();
    const before = signals();
    const bad = mutable();
    bad.focusedId = 99;
    expect(tabs.restore(bad)).toBe(false);
    expect(tabs.restore(null)).toBe(false);
    const keep = () => {
      throw new Error('boom');
    };
    expect(tabs.restore(twoGroups(), { keep })).toBe(false);
    signals().forEach((value, i) => expect(value).toBe(before[i]));
  });

  it('drops the tabs keep rejects', () => {
    expect(tabs.restore(twoGroups(), { keep: (id) => id !== 'd' })).toBe(true);
    expect(tabs.groups().map((g) => g.id)).toEqual([1]);
    expect(tabs.focusedId()).toBe(1);
    expect(tabs.openIds()).toEqual(new Set(['a', 'b', 'c']));
  });

  it('cuts a stored group to the tab limit of the service', () => {
    setup({ tabLimit: 2 });
    expect(tabs.restore(twoGroups())).toBe(true);
    expect(tabs.groups()[0].tabs.map((t) => t.id)).toEqual(['a', 'b']);
    expect(tabs.groups()[0].activeId).toBe('b');
  });

  it('gives a new group or split an id no restored group or split has', () => {
    const raw = mutable();
    raw.layout.id = 40;
    raw.groups[1].id = 17;
    raw.layout.children[1].id = 17;
    raw.focusedId = 17;
    expect(tabs.restore(raw)).toBe(true);
    tabs.split('a', 'column');
    const ids = (node: HxEditorLayoutNode): number[] =>
      node.kind === 'group' ? [node.id] : [node.id, ...node.children.flatMap(ids)];
    const all = ids(tabs.layout());
    expect(new Set(all).size).toBe(all.length);
    expect(tabs.focusedId()).toBeGreaterThan(40);
  });

  it('works on with the restored state', () => {
    expect(tabs.restore(twoGroups())).toBe(true);
    expect(tabs.tabs().map((t) => t.id)).toEqual(['d']);
    tabs.open('x');
    expect(tabs.groupOf('x')?.id).toBe(2);
    tabs.focusGroup(1);
    tabs.open('y');
    expect(tabs.groupOf('c')).toBeUndefined();
    expect(hxEditorGroupIds(tabs.layout())).toEqual([1, 2]);
  });

  describe('state', () => {
    let emitted: HxEditorState[];

    beforeEach(() => {
      emitted = [];
      TestBed.runInInjectionContext(() => effect(() => emitted.push(tabs.state())));
      TestBed.tick();
      emitted = [];
    });

    function changes(action: () => unknown): number {
      emitted = [];
      action();
      TestBed.tick();
      return emitted.length;
    }

    it('equals the snapshot', () => {
      build();
      expect(tabs.state()).toEqual(tabs.snapshot());
    });

    it('emits after a change of tabs, active tab, layout, sizes or focus', () => {
      expect(changes(() => tabs.open('a', { pin: true }))).toBe(1);
      expect(changes(() => tabs.open('b', { pin: true }))).toBe(1);
      expect(changes(() => tabs.activate('a'))).toBe(1);
      expect(changes(() => tabs.split('b', 'row'))).toBe(1);
      const split = tabs.layout() as Extract<HxEditorLayoutNode, { kind: 'split' }>;
      expect(changes(() => tabs.setSizes(split.id, [1, 3]))).toBe(1);
      expect(tabs.state().layout).toEqual({ ...split, sizes: [0.25, 0.75] });
      expect(changes(() => tabs.focusGroup(1))).toBe(1);
      expect(changes(() => tabs.restore(twoGroups()))).toBe(1);
      expect(tabs.state()).toEqual(twoGroups());
    });

    it('emits nothing after a call that changes nothing or a rejected restore', () => {
      tabs.open('a', { pin: true });
      TestBed.tick();
      expect(changes(() => tabs.activate('a'))).toBe(0);
      expect(changes(() => tabs.focusGroup(1))).toBe(0);
      expect(changes(() => tabs.restore({ version: 2 }))).toBe(0);
    });
  });
});
