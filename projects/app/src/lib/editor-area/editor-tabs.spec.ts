import { TestBed } from '@angular/core/testing';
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
    return [tabs.groups(), tabs.focusedId(), tabs.tabs(), tabs.activeId(), tabs.openIds()];
  }
  function expectUnchanged(before: unknown[]): void {
    snapshot().forEach((value, i) => expect(value).toBe(before[i]));
  }

  /** Every group's active tab is one of its tabs, or null exactly when it has none; every id is open once. */
  function expectInvariants(): void {
    const ids = tabs.groups().flatMap((g) => g.tabs.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of tabs.groups()) {
      if (g.tabs.length === 0) expect(g.activeId).toBeNull();
      else expect(g.tabs.map((t) => t.id)).toContain(g.activeId);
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
