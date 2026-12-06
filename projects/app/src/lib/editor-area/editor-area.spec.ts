import type { Mock } from 'vitest';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxEditorArea, HxEditorEmptyTemplate, HxEditorTabTemplate } from './editor-area';
import { HxEditorTabs } from './editor-tabs';

@Component({
  imports: [HxEditorArea, HxEditorTabTemplate, HxEditorEmptyTemplate],
  template: `
    <hx-editor-area
      [tabItem]="item"
      [menu]="menu()"
      [menuLabels]="labels()"
      [builtInMenu]="builtIn()"
      ariaLabel="Editors"
      (menuAction)="actions.push($event)"
    >
      <ng-template hxEditorTab let-id let-group="group">
        <p class="content" [attr.data-group]="group">{{ id }}</p>
      </ng-template>
      <ng-template hxEditorEmpty><p class="empty">Nothing open</p></ng-template>
    </hx-editor-area>
  `,
})
class Host {
  readonly actions: { id: string; action: string }[] = [];
  readonly menu = signal([{ action: 'rename', label: 'Rename' }]);
  readonly labels = signal({});
  readonly builtIn = signal(true);
  readonly icon = signal('pi pi-file');
  readonly item = (id: string) => ({ label: id.toUpperCase(), icon: this.icon() });
}

@Component({
  imports: [HxEditorArea, HxEditorTabTemplate],
  template: `
    <hx-editor-area>
      <ng-template hxEditorTab let-id>{{ id }}</ng-template>
    </hx-editor-area>
  `,
})
class Other {}

describe('HxEditorArea', () => {
  let tabs: HxEditorTabs;
  let fixture: ComponentFixture<Host>;

  /** Every split measures 1000 px along its axis; a splitter takes no room. */
  function stubExtent(width = 1000): void {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const size = this.classList.contains('hx-editor-split') ? width : 0;
      return { width: size, height: size, top: 0, left: 0, right: size, bottom: size } as DOMRect;
    });
  }

  function setup(): void {
    TestBed.configureTestingModule({});
    tabs = TestBed.inject(HxEditorTabs);
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  }

  const root = () => fixture.nativeElement as HTMLElement;
  const bars = () => Array.from(root().querySelectorAll<HTMLElement>('hx-tab-bar'));
  const splitters = () => Array.from(root().querySelectorAll<HTMLElement>('hx-splitter'));
  const tabEls = (bar: HTMLElement) =>
    Array.from(bar.querySelectorAll<HTMLElement>('.hx-tab-bar-tab'));
  const update = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const key = async (el: HTMLElement, k: string, shiftKey = false) => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }),
    );
    await update();
  };

  afterEach(() => vi.restoreAllMocks());

  it('renders one bar and no splitter for one group, then rows and nested columns', async () => {
    stubExtent();
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.open('c', { pin: true });
    await update();
    expect(bars()).toHaveLength(1);
    expect(splitters()).toHaveLength(0);
    tabs.split('b', 'row');
    await update();
    expect(bars()).toHaveLength(2);
    const [vertical] = splitters();
    expect(splitters()).toHaveLength(1);
    expect(vertical.getAttribute('aria-orientation')).toBe('vertical');
    expect(root().querySelector('.hx-editor-split-row')).not.toBeNull();
    tabs.split('c', 'column');
    await update();
    expect(bars()).toHaveLength(3);
    expect(root().querySelector('.hx-editor-split-row .hx-editor-split-column')).not.toBeNull();
    const horizontal = root().querySelector('.hx-editor-split-column > hx-splitter');
    expect(horizontal?.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('gives each child the share of the layout', async () => {
    stubExtent();
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.split('b', 'row');
    const layout = tabs.layout();
    if (layout.kind !== 'split') throw new Error('expected a split');
    tabs.setSizes(layout.id, [0.25, 0.75]);
    await update();
    const panes = Array.from(root().querySelectorAll<HTMLElement>('.hx-editor-pane'));
    expect(panes.map((p) => Number(p.style.flexGrow))).toEqual([0.25, 0.75]);
  });

  it('resizes with the keyboard and a drag and keeps both neighbours at 0.1 or more', async () => {
    stubExtent();
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.split('b', 'row');
    await update();
    const [splitter] = splitters();
    const sizes = () => (tabs.layout() as { sizes: readonly number[] }).sizes;
    expect(splitter.getAttribute('aria-valuenow')).toBe('500');
    await key(splitter, 'ArrowRight');
    expect(sizes()[0]).toBeCloseTo(0.52, 2);
    expect(sizes()[1]).toBeCloseTo(0.48, 2);
    await key(splitter, 'ArrowLeft', true);
    expect(sizes()[0]).toBeCloseTo(0.44, 2);
    await key(splitter, 'Home');
    expect(sizes()[0]).toBeCloseTo(0.1, 2);
    expect(sizes()[1]).toBeCloseTo(0.9, 2);
    await key(splitter, 'End');
    expect(sizes()[0]).toBeCloseTo(0.9, 2);
    expect(sizes()[1]).toBeCloseTo(0.1, 2);
    const pointer = async (type: string, x: number) => {
      splitter.dispatchEvent(
        new PointerEvent(type, {
          clientX: x,
          pointerId: 1,
          button: 0,
          bubbles: true,
          cancelable: true,
        }),
      );
      await update();
    };
    await pointer('pointerdown', 900);
    await pointer('pointermove', 400);
    await pointer('pointerup', 400);
    expect(sizes()[0]).toBeCloseTo(0.4, 1);
    await pointer('pointerdown', 400);
    await pointer('pointermove', -2000);
    await pointer('pointerup', -2000);
    expect(Math.min(...sizes())).toBeGreaterThanOrEqual(0.0999);
  });

  it('marks exactly the unpinned tab as preview and shows the fields of tabItem', async () => {
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b');
    await update();
    const [first, second] = tabEls(bars()[0]);
    expect(first.classList).not.toContain('hx-tab-bar-tab-preview');
    expect(second.classList).toContain('hx-tab-bar-tab-preview');
    expect(first.querySelector('.hx-tab-bar-label')?.textContent).toBe('A');
    expect(first.querySelector('.hx-tab-bar-icon')?.classList).toContain('pi-file');
    expect(root().querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Editors');
  });

  it('chooses, closes, pins and reorders through the model', async () => {
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.open('c');
    await update();
    tabEls(bars()[0])[0].click();
    await update();
    expect(tabs.activeId()).toBe('a');
    tabEls(bars()[0])[2].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await update();
    expect(tabs.tabs().find((t) => t.id === 'c')?.pinned).toBe(true);
    tabEls(bars()[0])[1].querySelector<HTMLElement>('.hx-tab-bar-close')!.click();
    await update();
    expect(tabs.tabs().map((t) => t.id)).toEqual(['a', 'c']);
    const move = vi.spyOn(tabs, 'move');
    const bar = bars()[0];
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    const [from, to] = tabEls(bar);
    const drag = (el: HTMLElement, type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      el.dispatchEvent(event);
    };
    drag(to, 'dragstart');
    drag(from, 'dragover');
    drag(from, 'drop');
    await update();
    expect(move).toHaveBeenCalledWith(1, 0, tabs.focusedId());
    expect(tabs.tabs().map((t) => t.id)).toEqual(['c', 'a']);
  });

  it('moves a tab dropped on another group and removes the group it leaves', async () => {
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.split('b', 'row');
    await update();
    expect(bars()).toHaveLength(2);
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    const drag = (el: HTMLElement, type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      el.dispatchEvent(event);
    };
    const moved = tabEls(bars()[1])[0];
    drag(moved, 'dragstart');
    drag(tabEls(bars()[0])[0], 'dragover');
    drag(tabEls(bars()[0])[0], 'drop');
    await update();
    expect(tabs.groups()).toHaveLength(1);
    expect(tabs.tabs().map((t) => t.id)).toEqual(['b', 'a']);
    expect(bars()).toHaveLength(1);
    expect(splitters()).toHaveLength(0);
  });

  it('renders only the active tab of each group and the empty template for an empty group', async () => {
    setup();
    expect(root().querySelector('.empty')?.textContent).toBe('Nothing open');
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.open('c', { pin: true });
    tabs.split('c', 'row');
    await update();
    const contents = Array.from(root().querySelectorAll('.content')).map((e) => [
      e.textContent,
      e.getAttribute('data-group'),
    ]);
    expect(contents).toEqual([
      ['b', String(tabs.groups()[0].id)],
      ['c', String(tabs.groups()[1].id)],
    ]);
    expect(root().querySelector('.empty')).toBeNull();
    tabs.closeAll(tabs.groups()[0].id);
    tabs.closeAll();
    await update();
    expect(root().querySelector('.content')).toBeNull();
    expect(root().querySelector('.empty')).not.toBeNull();
  });

  it('focuses a group on a press or focus and marks it only with more than one group', async () => {
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    await update();
    expect(root().querySelector('.hx-editor-group-focused')).toBeNull();
    tabs.split('b', 'row');
    await update();
    const groups = Array.from(root().querySelectorAll<HTMLElement>('.hx-editor-group'));
    expect(groups.map((g) => g.classList.contains('hx-editor-group-focused'))).toEqual([
      false,
      true,
    ]);
    groups[0].dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await update();
    expect(tabs.focusedId()).toBe(tabs.groups()[0].id);
    expect(groups[0].classList).toContain('hx-editor-group-focused');
    groups[1].dispatchEvent(new Event('focusin', { bubbles: true }));
    await update();
    expect(tabs.focusedId()).toBe(tabs.groups()[1].id);
  });

  it('does not accept the tab of another area', async () => {
    setup();
    tabs.open('a', { pin: true });
    tabs.open('b', { pin: true });
    tabs.split('b', 'row');
    const second = TestBed.createComponent(Other);
    second.detectChanges();
    await update();
    const bar = (f: ComponentFixture<unknown>) =>
      f.nativeElement.querySelector('hx-tab-bar') as HTMLElement;
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    const drag = (el: HTMLElement, type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      el.dispatchEvent(event);
    };
    const moveToGroup = vi.spyOn(tabs, 'moveToGroup');
    drag(tabEls(bars()[1])[0], 'dragstart');
    drag(tabEls(bar(second))[0] ?? bar(second).querySelector('[role="tablist"]')!, 'drop');
    await update();
    expect(moveToGroup).not.toHaveBeenCalled();
  });

  it('reports the tab and action of a context menu entry', async () => {
    setup();
    tabs.open('a', { pin: true });
    await update();
    const host = fixture.componentInstance;
    const tab = tabEls(bars()[0])[0];
    tab.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await update();
    const entry = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
      (e) => e.textContent?.includes('Rename'),
    );
    expect(entry).toBeDefined();
    entry!.click();
    await update();
    expect(host.actions).toEqual([{ id: 'a', action: 'rename' }]);
  });

  describe('tab menu', () => {
    async function openMenu(id: string, bar = 0): Promise<void> {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const tab = tabEls(bars()[bar]).find((t) => t.textContent?.trim() === id.toUpperCase())!;
      tab.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      await update();
    }
    const entries = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const labels = () => entries().map((e) => e.textContent!.trim());
    const entry = (label: string) => entries().find((e) => e.textContent!.trim() === label)!;
    const disabled = (label: string) =>
      entry(label).getAttribute('aria-disabled') === 'true' ||
      entry(label).hasAttribute('data-disabled');

    it('lists the built-in entries, then the entries of menu', async () => {
      setup();
      tabs.open('a', { pin: true });
      tabs.open('b', { pin: true });
      await update();
      await openMenu('a');
      expect(labels()).toEqual([
        'Close',
        'Close Others',
        'Close to the Right',
        'Close All',
        'Split Right',
        'Split Down',
        'Rename',
      ]);
    });

    it('disables entries that cannot apply and offers Keep Open for a preview tab', async () => {
      setup();
      tabs.open('a');
      await update();
      await openMenu('a');
      expect(labels()).toContain('Keep Open');
      expect(disabled('Close Others')).toBe(true);
      expect(disabled('Close to the Right')).toBe(true);
      expect(disabled('Split Right')).toBe(true);
      expect(disabled('Split Down')).toBe(true);
      tabs.open('b', { pin: true });
      await update();
      await openMenu('b');
      expect(labels()).not.toContain('Keep Open');
      expect(disabled('Close Others')).toBe(false);
      expect(disabled('Close to the Right')).toBe(true);
      expect(disabled('Split Right')).toBe(false);
      await openMenu('a');
      expect(disabled('Close to the Right')).toBe(false);
    });

    it('runs the model method and does not report a built-in action', async () => {
      setup();
      for (const id of ['a', 'b', 'c']) tabs.open(id, { pin: true });
      await update();
      await openMenu('b');
      entry('Close to the Right').click();
      await update();
      expect(tabs.tabs().map((t) => t.id)).toEqual(['a', 'b']);
      await openMenu('b');
      entry('Split Right').click();
      await update();
      expect(tabs.groups().length).toBe(2);
      expect(fixture.componentInstance.actions).toEqual([]);
      await openMenu('b', 1);
      entry('Close').click();
      await update();
      expect(tabs.groups().length).toBe(1);
      await openMenu('a');
      entry('Close All').click();
      await update();
      expect(tabs.openIds().size).toBe(0);
    });

    it('pins a preview tab with Keep Open and closes others', async () => {
      setup();
      tabs.open('a', { pin: true });
      tabs.open('b');
      await update();
      await openMenu('b');
      entry('Keep Open').click();
      await update();
      expect(tabs.tabs().every((t) => t.pinned)).toBe(true);
      await openMenu('b');
      entry('Close Others').click();
      await update();
      expect(tabs.tabs().map((t) => t.id)).toEqual(['b']);
    });

    it('replaces the texts with menuLabels', async () => {
      setup();
      tabs.open('a', { pin: true });
      fixture.componentInstance.labels.set({ close: 'Schließen' });
      await update();
      await openMenu('a');
      expect(labels()[0]).toBe('Schließen');
      expect(labels()[1]).toBe('Close Others');
    });

    it('shows only the entries of the app without builtInMenu and none leaves the browser menu', async () => {
      setup();
      tabs.open('a', { pin: true });
      fixture.componentInstance.builtIn.set(false);
      await update();
      await openMenu('a');
      expect(labels()).toEqual(['Rename']);
      fixture.componentInstance.menu.set([]);
      await update();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      tabEls(bars()[0])[0].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('reports an app entry with the action of a built-in one and runs nothing', async () => {
      setup();
      tabs.open('a', { pin: true });
      fixture.componentInstance.menu.set([{ action: 'hx-editor-area:close', label: 'My Close' }]);
      await update();
      await openMenu('a');
      expect(labels().filter((l) => l.includes('Close') && l !== 'My Close').length).toBe(3);
      entry('My Close').click();
      await update();
      expect(fixture.componentInstance.actions).toEqual([
        { id: 'a', action: 'hx-editor-area:close' },
      ]);
      expect(tabs.openIds().has('a')).toBe(true);
    });
  });

  it('observes the size of a split and disconnects when the split goes away', async () => {
    const observers: { observe: Mock<() => void>; disconnect: Mock<() => void> }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
        constructor() {
          observers.push(this);
        }
      },
    );
    try {
      stubExtent();
      setup();
      tabs.open('a', { pin: true });
      tabs.open('b', { pin: true });
      tabs.split('b', 'row');
      await update();
      expect(observers.length).toBeGreaterThan(0);
      expect(observers.every((o) => o.observe.mock.calls.length === 1)).toBe(true);
      fixture.destroy();
      expect(observers.every((o) => o.disconnect.mock.calls.length === 1)).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
