import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { hxEditorGroupIds, type HxEditorLayoutNode } from './editor-layout';
import { HxEditorTabs, type HxEditorTabsOptions, provideHxEditorTabs } from './editor-tabs';

describe('HxEditorTabs', () => {
  let tabs: HxEditorTabs;

  function setup(options?: HxEditorTabsOptions): void {
    TestBed.configureTestingModule({ providers: options ? [provideHxEditorTabs(options)] : [] });
    tabs = TestBed.inject(HxEditorTabs);
  }

  /** The tabs of the focused group as `id` or `id*` for a preview tab. */
  const strip = () => tabs.tabs().map((t) => (t.pinned ? t.id : `${t.id}*`));
  const openPinned = (...ids: string[]) => ids.forEach((id) => tabs.open(id, { pin: true }));

  /** Snapshot of every public signal, compared by identity after a call that must change nothing. */
  function snapshot() {
    return [
      tabs.groups(),
      tabs.focusedId(),
      tabs.layout(),
      tabs.tabs(),
      tabs.activeId(),
      tabs.openIds(),
    ];
  }
  function expectUnchanged(before: unknown[]): void {
    snapshot().forEach((value, i) => expect(value).toBe(before[i]));
  }

  /**
   * Every group's active tab is one of its tabs, or null exactly when it has none; every id is open once; the leaves
   * of the layout in reading order are the groups; the focused group exists; only a sole group is empty.
   */
  function expectInvariants(): void {
    expect(hxEditorGroupIds(tabs.layout())).toEqual(tabs.groups().map((g) => g.id));
    expect(tabs.groups().map((g) => g.id)).toContain(tabs.focusedId());
    const empty = tabs.groups().filter((g) => g.tabs.length === 0);
    expect(empty.length).toBeLessThanOrEqual(tabs.groups().length === 1 ? 1 : 0);
    const ids = tabs.groups().flatMap((g) => g.tabs.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of tabs.groups()) {
      const activeIsATab =
        g.activeId === null ? g.tabs.length === 0 : g.tabs.some((t) => t.id === g.activeId);
      expect(activeIsATab).toBe(true);
      expect(g.tabs.filter((t) => !t.pinned).length).toBeLessThanOrEqual(1);
    }
  }

  afterEach(() => {
    if (tabs) expectInvariants();
  });

  describe('without options', () => {
    beforeEach(() => setup());

    it('starts with one empty focused group', () => {
      expect(tabs.groups()).toEqual([{ id: 1, tabs: [], activeId: null }]);
      expect(tabs.focusedId()).toBe(1);
      expect(tabs.layout()).toEqual({ kind: 'group', id: 1 });
      expect(tabs.tabs()).toEqual([]);
      expect(tabs.activeId()).toBeNull();
      expect(tabs.openIds().size).toBe(0);
      expect(tabs.groupOf('a')).toBeUndefined();
    });

    describe('open', () => {
      it('appends a preview tab and activates it', () => {
        expect(tabs.open('a')).toEqual({ status: 'opened', removed: [] });
        expect(strip()).toEqual(['a*']);
        expect(tabs.activeId()).toBe('a');
      });

      it('replaces the preview tab at its place and returns the replaced id', () => {
        openPinned('x');
        tabs.open('a');
        openPinned('y');
        expect(tabs.open('b')).toEqual({ status: 'opened', removed: ['a'] });
        expect(strip()).toEqual(['x', 'b*', 'y']);
        expect(tabs.activeId()).toBe('b');
        expect([...tabs.openIds()]).toEqual(['x', 'b', 'y']);
      });

      it('with pin appends a pinned tab and leaves the preview tab alone', () => {
        tabs.open('a');
        expect(tabs.open('b', { pin: true })).toEqual({ status: 'opened', removed: [] });
        expect(strip()).toEqual(['a*', 'b']);
        expect(tabs.activeId()).toBe('b');
      });

      it('activates an open id and opens nothing', () => {
        openPinned('a', 'b');
        const groups = tabs.groups();
        expect(tabs.open('a')).toEqual({ status: 'activated', removed: [] });
        expect(strip()).toEqual(['a', 'b']);
        expect(tabs.activeId()).toBe('a');
        expect(tabs.groups()[0].tabs).toBe(groups[0].tabs);
      });

      it('pins an open preview tab with pin', () => {
        tabs.open('a');
        openPinned('b');
        expect(tabs.open('a', { pin: true }).status).toBe('activated');
        expect(strip()).toEqual(['a', 'b']);
        expect(tabs.activeId()).toBe('a');
      });

      it('of the active open tab changes no signal', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.open('a').status).toBe('activated');
        expect(tabs.open('a', { pin: true }).status).toBe('activated');
        expectUnchanged(before);
      });
    });

    describe('pin', () => {
      it('makes the preview tab permanent so the next preview open appends', () => {
        tabs.open('a');
        expect(tabs.pin('a')).toBe(true);
        tabs.open('b');
        expect(strip()).toEqual(['a', 'b*']);
      });

      it('of a pinned tab changes no signal', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.pin('a')).toBe(true);
        expectUnchanged(before);
      });
    });

    describe('activate', () => {
      it('activates an open tab', () => {
        openPinned('a', 'b');
        expect(tabs.activate('a')).toBe(true);
        expect(tabs.activeId()).toBe('a');
        expect(tabs.groupOf('a')).toEqual({ id: 1, tabs: tabs.tabs(), activeId: 'a' });
      });
    });

    describe('move', () => {
      it('reorders the tabs and pins the moved tab', () => {
        openPinned('a', 'b');
        tabs.open('c');
        expect(tabs.move(2, 0)).toBe(true);
        expect(strip()).toEqual(['c', 'a', 'b']);
        expect(tabs.move(0, 2, 1)).toBe(true);
        expect(strip()).toEqual(['a', 'b', 'c']);
        expect(tabs.activeId()).toBe('c');
      });

      it.each([
        [0, 0],
        [-1, 0],
        [0, 3],
        [0.5, 1],
        [Number.NaN, 1],
      ])('from %s to %s changes no signal', (from, to) => {
        openPinned('a', 'b');
        tabs.open('c');
        const before = snapshot();
        tabs.move(from, to);
        expectUnchanged(before);
        expect(strip()).toEqual(['a', 'b', 'c*']);
      });

      it('in an unknown group changes nothing', () => {
        openPinned('a', 'b');
        const before = snapshot();
        expect(tabs.move(0, 1, 7)).toBe(false);
        expectUnchanged(before);
      });
    });

    describe('cycle', () => {
      beforeEach(() => openPinned('a', 'b', 'c'));

      it('activates the next and previous tab, wrapping around', () => {
        tabs.cycle(1);
        expect(tabs.activeId()).toBe('a');
        tabs.cycle(1);
        expect(tabs.activeId()).toBe('b');
        tabs.cycle(-1);
        tabs.cycle(-1);
        expect(tabs.activeId()).toBe('c');
        tabs.cycle(-4);
        expect(tabs.activeId()).toBe('b');
      });

      it('with one tab or a delta of 0 changes no signal', () => {
        const before = snapshot();
        tabs.cycle(0);
        tabs.cycle(3);
        expectUnchanged(before);
        tabs.closeOthers('a');
        const single = snapshot();
        tabs.cycle(1);
        expect(tabs.activeId()).toBe('a');
        expectUnchanged(single);
      });
    });

    describe('replace', () => {
      it('puts the new id at the place of the old one with its pinned and active state', () => {
        openPinned('a');
        tabs.open('b');
        openPinned('c');
        tabs.activate('b');
        expect(tabs.replace('b', 'x')).toEqual(['b']);
        expect(strip()).toEqual(['a', 'x*', 'c']);
        expect(tabs.activeId()).toBe('x');
        expect(tabs.replace('a', 'y')).toEqual(['a']);
        expect(strip()).toEqual(['y', 'x*', 'c']);
        expect(tabs.activeId()).toBe('x');
      });

      it('only closes the old id when the new id is open', () => {
        openPinned('a', 'b', 'c');
        tabs.activate('b');
        expect(tabs.replace('b', 'c')).toEqual(['b']);
        expect(strip()).toEqual(['a', 'c']);
        expect(tabs.activeId()).toBe('c');
      });

      it('with the same id twice changes no signal', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.replace('a', 'a')).toEqual([]);
        expectUnchanged(before);
      });
    });

    describe('close', () => {
      beforeEach(() => openPinned('a', 'b', 'c'));

      it('of the active tab activates its right neighbour, else the left one, else none', () => {
        tabs.activate('b');
        expect(tabs.close('b')).toEqual(['b']);
        expect(tabs.activeId()).toBe('c');
        expect(tabs.close('c')).toEqual(['c']);
        expect(tabs.activeId()).toBe('a');
        expect(tabs.close('a')).toEqual(['a']);
        expect(tabs.activeId()).toBeNull();
        expect(tabs.groups()).toEqual([{ id: 1, tabs: [], activeId: null }]);
      });

      it('of another tab keeps the active one', () => {
        expect(tabs.close('a')).toEqual(['a']);
        expect(strip()).toEqual(['b', 'c']);
        expect(tabs.activeId()).toBe('c');
      });
    });

    describe('closeOthers', () => {
      it('leaves only the tab and activates it', () => {
        openPinned('a', 'b', 'c');
        expect(tabs.canClose('others', 'b')).toBe(true);
        expect(tabs.closeOthers('b')).toEqual(['a', 'c']);
        expect(strip()).toEqual(['b']);
        expect(tabs.activeId()).toBe('b');
        expect(tabs.canClose('others', 'b')).toBe(false);
      });

      it('with a single tab changes no signal', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.closeOthers('a')).toEqual([]);
        expectUnchanged(before);
      });
    });

    describe('closeToTheRight', () => {
      beforeEach(() => openPinned('a', 'b', 'c', 'd'));

      it('activates the tab when the active one was removed', () => {
        expect(tabs.canClose('toTheRight', 'b')).toBe(true);
        expect(tabs.closeToTheRight('b')).toEqual(['c', 'd']);
        expect(strip()).toEqual(['a', 'b']);
        expect(tabs.activeId()).toBe('b');
      });

      it('keeps an active tab that stays', () => {
        tabs.activate('a');
        expect(tabs.closeToTheRight('b')).toEqual(['c', 'd']);
        expect(tabs.activeId()).toBe('a');
      });

      it('of the last tab changes no signal', () => {
        expect(tabs.canClose('toTheRight', 'd')).toBe(false);
        const before = snapshot();
        expect(tabs.closeToTheRight('d')).toEqual([]);
        expectUnchanged(before);
      });
    });

    describe('closeAll', () => {
      it('empties the focused group and returns its ids', () => {
        openPinned('a', 'b');
        tabs.open('c');
        expect(tabs.canClose('all')).toBe(true);
        expect(tabs.canClose('all', 'a')).toBe(true);
        expect(tabs.closeAll()).toEqual(['a', 'b', 'c']);
        expect(tabs.groups()).toEqual([{ id: 1, tabs: [], activeId: null }]);
        expect(tabs.openIds().size).toBe(0);
        expect(tabs.canClose('all')).toBe(false);
      });

      it('of an empty or unknown group changes no signal', () => {
        const empty = snapshot();
        expect(tabs.closeAll()).toEqual([]);
        expectUnchanged(empty);
        openPinned('a');
        const before = snapshot();
        expect(tabs.closeAll(7)).toEqual([]);
        expectUnchanged(before);
      });
    });

    it('canClose a tab only when it is open', () => {
      openPinned('a');
      expect(tabs.canClose('tab', 'a')).toBe(true);
      expect(tabs.canClose('tab', 'x')).toBe(false);
      expect(tabs.canClose('tab')).toBe(false);
      expect(tabs.canClose('others')).toBe(false);
    });

    it('returns the ids that left openIds', () => {
      openPinned('a', 'b');
      tabs.open('c');
      const calls: (() => readonly string[])[] = [
        () => tabs.open('d').removed,
        () => tabs.replace('a', 'e'),
        () => tabs.closeToTheRight('e'),
        () => tabs.close('e'),
      ];
      for (const call of calls) {
        const before = new Set(tabs.openIds());
        const removed = call();
        const left = [...before].filter((id) => !tabs.openIds().has(id));
        expect([...removed].sort()).toEqual(left.sort());
      }
    });

    it('called with an id that is not open changes no signal and returns the empty result', () => {
      openPinned('a', 'b');
      tabs.open('c');
      const before = snapshot();
      expect(tabs.activate('x')).toBe(false);
      expect(tabs.pin('x')).toBe(false);
      expect(tabs.replace('x', 'y')).toEqual([]);
      expect(tabs.replace('x', 'a')).toEqual([]);
      expect(tabs.close('x')).toEqual([]);
      expect(tabs.closeOthers('x')).toEqual([]);
      expect(tabs.closeToTheRight('x')).toEqual([]);
      expect(tabs.groupOf('x')).toBeUndefined();
      for (const scope of ['tab', 'others', 'toTheRight', 'all'] as const) {
        expect(tabs.canClose(scope, 'x')).toBe(false);
      }
      expectUnchanged(before);
    });
  });

  describe('groups', () => {
    beforeEach(() => setup());

    /** The layout as text: a group as its id, a split as `row#id[…]` or `column#id[…]`. */
    function shape(node: HxEditorLayoutNode = tabs.layout()): string {
      return node.kind === 'group'
        ? `${node.id}`
        : `${node.dir}#${node.id}[${node.children.map((c) => shape(c)).join(',')}]`;
    }
    function sizesOf(
      splitId: number,
      node: HxEditorLayoutNode = tabs.layout(),
    ): readonly number[] | undefined {
      if (node.kind === 'group') return undefined;
      if (node.id === splitId) return node.sizes;
      for (const c of node.children) {
        const found = sizesOf(splitId, c);
        if (found) return found;
      }
      return undefined;
    }
    function expectSizes(splitId: number, expected: number[]): void {
      const sizes = sizesOf(splitId)!;
      expect(sizes).toHaveLength(expected.length);
      sizes.forEach((s, i) => expect(s).toBeCloseTo(expected[i]));
    }
    /** The tabs of every group as `id:tab,tab` with `*` for a preview tab and `!` for the active one. */
    const board = () =>
      tabs
        .groups()
        .map(
          (g) =>
            `${g.id}:${g.tabs.map((t) => `${t.id}${t.pinned ? '' : '*'}${t.id === g.activeId ? '!' : ''}`).join(',')}`,
        );

    describe('split', () => {
      it('moves the tab into a new group right of its group with row', () => {
        openPinned('a', 'b');
        expect(tabs.split('b', 'row')).toBe(2);
        expect(board()).toEqual(['1:a!', '2:b!']);
        expect(tabs.focusedId()).toBe(2);
        expect(shape()).toBe('row#3[1,2]');
        expectSizes(3, [0.5, 0.5]);
      });

      it('moves the tab into a new group below its group with column', () => {
        openPinned('a', 'b');
        tabs.split('a', 'column');
        expect(board()).toEqual(['1:b!', '2:a!']);
        expect(shape()).toBe('column#3[1,2]');
      });

      it('pins a preview tab it moves', () => {
        openPinned('a');
        tabs.open('b');
        tabs.split('b', 'row');
        expect(board()).toEqual(['1:a!', '2:b!']);
      });

      it('adds a sibling inside a split of the same direction and nests one of the other', () => {
        openPinned('a', 'b', 'c');
        tabs.split('c', 'row');
        tabs.activate('a');
        expect(tabs.split('b', 'row')).toBe(4);
        expect(shape()).toBe('row#3[1,4,2]');
        expect(tabs.groups().map((g) => g.id)).toEqual([1, 4, 2]);
        expectSizes(3, [0.25, 0.25, 0.5]);
        openPinned('d');
        expect(tabs.split('d', 'column')).toBe(5);
        expect(shape()).toBe('row#3[1,column#6[4,5],2]');
        expect(tabs.split('a', 'row')).toBe(null);
      });

      it('of the only tab of a group or a tab that is not open changes nothing, nor the next id', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.split('a', 'row')).toBeNull();
        expect(tabs.split('x', 'column')).toBeNull();
        expectUnchanged(before);
        openPinned('b');
        expect(tabs.split('b', 'row')).toBe(2);
        expect(shape()).toBe('row#3[1,2]');
      });
    });

    describe('openToSide', () => {
      it('opens a new id in a new group beside the focused group with the ratio', () => {
        openPinned('a');
        expect(tabs.openToSide('b', { dir: 'row', ratio: 0.7 })).toEqual({
          status: 'opened',
          removed: [],
        });
        expect(board()).toEqual(['1:a!', '2:b*!']);
        expect(tabs.focusedId()).toBe(2);
        expect(shape()).toBe('row#3[1,2]');
        expectSizes(3, [0.7, 0.3]);
      });

      it('opens beside the given group and pins with pin', () => {
        openPinned('a');
        tabs.openToSide('b', { dir: 'row' });
        tabs.openToSide('c', { groupId: 1, dir: 'column', pin: true });
        expect(board()).toEqual(['1:a!', '4:c!', '2:b*!']);
        expect(shape()).toBe('row#3[column#5[1,4],2]');
        expect(tabs.focusedId()).toBe(4);
      });

      it('opens in the only group while it is empty', () => {
        expect(tabs.openToSide('a', { dir: 'row' }).status).toBe('opened');
        expect(board()).toEqual(['1:a*!']);
        expect(shape()).toBe('1');
        tabs.openToSide('b', { dir: 'row' });
        expect(shape()).toBe('row#3[1,2]');
      });

      it('only activates an id that is open', () => {
        openPinned('a', 'b');
        tabs.openToSide('c', { dir: 'row' });
        const layout = tabs.layout();
        expect(tabs.openToSide('a', { dir: 'column' })).toEqual({
          status: 'activated',
          removed: [],
        });
        expect(tabs.layout()).toBe(layout);
        expect(tabs.focusedId()).toBe(1);
        expect(tabs.activeId()).toBe('a');
      });

      it('beside an unknown group is rejected and changes nothing, nor the next id', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.openToSide('b', { groupId: 9, dir: 'row' })).toEqual({
          status: 'rejected',
          removed: [],
        });
        expectUnchanged(before);
        tabs.openToSide('b', { dir: 'row' });
        expect(shape()).toBe('row#3[1,2]');
      });
    });

    describe('open with a group id', () => {
      it('opens a new id in that group and focuses it', () => {
        openPinned('a', 'b');
        tabs.split('b', 'row');
        expect(tabs.open('c', { groupId: 1 }).status).toBe('opened');
        expect(board()).toEqual(['1:a,c*!', '2:b!']);
        expect(tabs.focusedId()).toBe(1);
      });

      it('rejects a new id for an unknown group and changes nothing', () => {
        openPinned('a');
        const before = snapshot();
        expect(tabs.open('c', { groupId: 9 })).toEqual({ status: 'rejected', removed: [] });
        expectUnchanged(before);
      });
    });

    describe('moveToGroup', () => {
      beforeEach(() => {
        openPinned('a', 'b', 'c');
        tabs.split('c', 'row');
        tabs.activate('a');
      });

      it('inserts the tab at the index, pins and activates it and focuses the target', () => {
        expect(tabs.moveToGroup('a', 2, 0)).toBe(true);
        expect(board()).toEqual(['1:b!', '2:a!,c']);
        expect(tabs.focusedId()).toBe(2);
      });

      it('appends without an index or beyond the end, and inserts first below 0', () => {
        tabs.open('p', { groupId: 1 });
        tabs.moveToGroup('p', 2);
        expect(board()).toEqual(['1:a,b!', '2:c,p!']);
        tabs.moveToGroup('b', 2, 99);
        tabs.moveToGroup('a', 2, -3);
        expect(board()).toEqual(['2:a!,c,p,b']);
      });

      it('removes the group it took the last tab from', () => {
        tabs.moveToGroup('c', 1, 1);
        expect(board()).toEqual(['1:a,c!,b']);
        expect(shape()).toBe('1');
        expect(tabs.focusedId()).toBe(1);
      });

      it('into the own group, an unknown group, or of a tab that is not open changes nothing', () => {
        const before = snapshot();
        expect(tabs.moveToGroup('a', 1)).toBe(false);
        expect(tabs.moveToGroup('a', 9)).toBe(false);
        expect(tabs.moveToGroup('x', 2)).toBe(false);
        expectUnchanged(before);
      });
    });

    describe('removal of an empty group', () => {
      beforeEach(() => {
        openPinned('a', 'b', 'c');
        tabs.split('b', 'row');
        tabs.activate('c');
        tabs.split('c', 'row');
      });

      it('gives the share to the neighbours and focuses the next group in reading order', () => {
        expect(shape()).toBe('row#3[1,4,2]');
        expect(tabs.close('c')).toEqual(['c']);
        expect(shape()).toBe('row#3[1,2]');
        expectSizes(3, [1 / 3, 2 / 3]);
        expect(tabs.focusedId()).toBe(2);
      });

      it('focuses the previous group when it was the last, and collapses a split with one child', () => {
        tabs.close('b');
        expect(tabs.focusedId()).toBe(4);
        expect(shape()).toBe('row#3[1,4]');
        tabs.close('c');
        expect(tabs.focusedId()).toBe(1);
        expect(tabs.layout()).toEqual({ kind: 'group', id: 1 });
        expect(board()).toEqual(['1:a!']);
      });

      it('keeps the focus when the group was not focused', () => {
        tabs.close('b');
        expect(tabs.focusedId()).toBe(4);
      });

      it('collapses a nested split', () => {
        tabs.open('x', { groupId: 1, pin: true });
        tabs.split('x', 'column');
        expect(shape()).toBe('row#3[column#6[1,5],4,2]');
        tabs.close('x');
        expect(shape()).toBe('row#3[1,4,2]');
        expect(tabs.focusedId()).toBe(4);
      });

      it('also after closeAll of the group, closeOthers keeps it, replace by an open id removes it', () => {
        expect(tabs.closeAll(4)).toEqual(['c']);
        expect(shape()).toBe('row#3[1,2]');
        tabs.openToSide('d', { groupId: 2, dir: 'row' });
        expect(tabs.replace('d', 'a')).toEqual(['d']);
        expect(shape()).toBe('row#3[1,2]');
      });

      it('never reuses an id', () => {
        tabs.close('c');
        tabs.close('b');
        expect(tabs.focusGroup(2)).toBe(false);
        expect(tabs.setSizes(3, [1, 1])).toBe(false);
        openPinned('x');
        expect(tabs.split('x', 'row')).toBe(5);
        expect(shape()).toBe('row#6[1,5]');
      });
    });

    it('keeps the only group when its last tab closes', () => {
      openPinned('a');
      tabs.close('a');
      expect(tabs.groups()).toEqual([{ id: 1, tabs: [], activeId: null }]);
      expect(tabs.layout()).toEqual({ kind: 'group', id: 1 });
      expect(tabs.activeId()).toBeNull();
    });

    it('closeAll without a group id resets to one empty group with a single leaf', () => {
      openPinned('a', 'b', 'c');
      tabs.split('b', 'row');
      tabs.split('c', 'column');
      expect(tabs.canClose('all')).toBe(true);
      expect([...tabs.closeAll()].sort()).toEqual(['a', 'b', 'c']);
      expect(tabs.groups()).toEqual([{ id: 4, tabs: [], activeId: null }]);
      expect(tabs.layout()).toEqual({ kind: 'group', id: 4 });
      expect(tabs.focusedId()).toBe(4);
      expect(tabs.canClose('all')).toBe(false);
      const before = snapshot();
      expect(tabs.closeAll()).toEqual([]);
      expectUnchanged(before);
    });

    describe('focus', () => {
      beforeEach(() => {
        openPinned('a', 'b');
        tabs.split('b', 'row');
      });

      it('activate focuses the group of the tab', () => {
        tabs.activate('a');
        expect(tabs.focusedId()).toBe(1);
        expect(tabs.activeId()).toBe('a');
      });

      it('focusGroup focuses a group and ignores an unknown id', () => {
        expect(tabs.focusGroup(1)).toBe(true);
        expect(tabs.focusedId()).toBe(1);
        expect(tabs.tabs().map((t) => t.id)).toEqual(['a']);
        const before = snapshot();
        expect(tabs.focusGroup(1)).toBe(true);
        expect(tabs.focusGroup(3)).toBe(false);
        expect(tabs.focusGroup(9)).toBe(false);
        expectUnchanged(before);
      });
    });

    describe('setSizes', () => {
      beforeEach(() => {
        openPinned('a', 'b');
        tabs.split('b', 'row');
      });

      it('stores the normalised sizes of the split', () => {
        expect(tabs.setSizes(3, [3, 1])).toBe(true);
        expectSizes(3, [0.75, 0.25]);
      });

      it('ignores a list of the wrong length, a bad size, an unknown split or a group id', () => {
        const before = snapshot();
        expect(tabs.setSizes(3, [1, 1, 1])).toBe(false);
        expect(tabs.setSizes(3, [1, Number.NaN])).toBe(false);
        expect(tabs.setSizes(3, [1, -1])).toBe(false);
        expect(tabs.setSizes(9, [1, 1])).toBe(false);
        expect(tabs.setSizes(2, [1, 1])).toBe(false);
        expectUnchanged(before);
      });
    });

    it('changes groups, layout and focus together for every reader of an effect', () => {
      const seen: string[] = [];
      TestBed.runInInjectionContext(() =>
        effect(() => {
          const groups = tabs.groups().map((g) => g.id);
          const leaves = hxEditorGroupIds(tabs.layout());
          const focused = tabs.focusedId();
          const ok = groups.join() === leaves.join() && groups.includes(focused);
          seen.push(ok ? 'ok' : `broken ${groups.join()} / ${leaves.join()} / ${focused}`);
        }),
      );
      const steps: (() => unknown)[] = [
        () => openPinned('a', 'b', 'c'),
        () => tabs.split('b', 'row'),
        () => tabs.openToSide('d', { groupId: 1, dir: 'column' }),
        () => tabs.moveToGroup('c', 2, 0),
        () => tabs.close('d'),
        () => tabs.moveToGroup('a', 2),
        () => tabs.split('a', 'column'),
        () => tabs.closeAll(),
      ];
      for (const step of steps) {
        step();
        TestBed.tick();
        expectInvariants();
      }
      expect(seen.length).toBeGreaterThan(1);
      expect(seen.filter((s) => s !== 'ok')).toEqual([]);
    });

    it('keeps the layout and the groups in step after any sequence of calls', () => {
      let seed = 1481;
      const random = (n: number) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return Math.floor(seed / 65536) % n;
      };
      let most = 0;
      const names = ['a', 'b', 'c', 'd', 'e', 'f'];
      const group = () => tabs.groups()[random(tabs.groups().length)].id + random(2);
      const name = () => names[random(names.length)];
      const dir = () => (random(2) === 0 ? 'row' : 'column');
      const calls: (() => unknown)[] = [
        () => tabs.open(name(), { pin: random(2) === 0 }),
        () => tabs.open(name(), { groupId: group() }),
        () => tabs.openToSide(name(), { groupId: group(), dir: dir(), ratio: random(10) / 10 }),
        () => tabs.split(name(), dir()),
        () => tabs.moveToGroup(name(), group(), random(4) - 1),
        () => tabs.close(name()),
        () => tabs.closeOthers(name()),
        () => tabs.closeAll(random(3) === 0 ? undefined : group()),
        () => tabs.replace(name(), name()),
        () => tabs.activate(name()),
        () => tabs.focusGroup(group()),
        () => tabs.setSizes(random(20), [random(3), random(3) + 1]),
      ];
      for (let i = 0; i < 2000; i++) {
        calls[random(calls.length)]();
        expectInvariants();
        most = Math.max(most, tabs.groups().length);
      }
      expect(most).toBeGreaterThan(3);
    });
  });

  describe('with a tab limit', () => {
    beforeEach(() => setup({ tabLimit: 2 }));

    it('rejects a new tab at the limit and changes no signal', () => {
      openPinned('a', 'b');
      const before = snapshot();
      expect(tabs.open('c')).toEqual({ status: 'rejected', removed: [] });
      expect(tabs.open('d', { pin: true })).toEqual({ status: 'rejected', removed: [] });
      expectUnchanged(before);
    });

    it('still replaces the preview tab at the limit', () => {
      openPinned('a');
      tabs.open('b');
      expect(tabs.open('c')).toEqual({ status: 'opened', removed: ['b'] });
      expect(strip()).toEqual(['a', 'c*']);
      expect(tabs.open('d', { pin: true }).status).toBe('rejected');
    });

    it('does not move a tab into a full group', () => {
      openPinned('a', 'b');
      tabs.split('b', 'row');
      tabs.open('c', { pin: true });
      const before = snapshot();
      expect(tabs.moveToGroup('a', 2)).toBe(false);
      expectUnchanged(before);
    });

    it('still activates an open tab at the limit', () => {
      openPinned('a', 'b');
      expect(tabs.open('a').status).toBe('activated');
      expect(tabs.activeId()).toBe('a');
    });
  });

  it.each([0, -1, Number.NaN])('treats a tab limit of %s as none', (tabLimit) => {
    setup({ tabLimit });
    openPinned('a', 'b', 'c');
    expect(strip()).toEqual(['a', 'b', 'c']);
  });
});
