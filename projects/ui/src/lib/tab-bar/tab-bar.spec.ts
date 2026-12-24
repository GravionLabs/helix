import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxTabBar, type HxTabBarItem, type HxTabBarMenuItem, tabShare } from './tab-bar';

@Component({
  imports: [HxTabBar],
  template: `
    <hx-tab-bar
      id="a"
      groupId="left"
      ariaLabel="Editors"
      allTabsButton
      [modifiedLabel]="dotLabel()"
      [unreadLabel]="unreadText()"
      [missingTitle]="missingText()"
      [tabs]="left()"
      [(value)]="active"
      [menu]="menu"
      (closed)="log.push('closed:' + $event)"
      (pinned)="log.push('pinned:' + $event)"
      (moved)="log.push('moved:' + $event.from + '>' + $event.to)"
      (received)="log.push('received:' + $event.from + ':' + $event.id + '@' + $event.index)"
      (menuAction)="log.push('menu:' + $event.id + ':' + $event.action)"
    >
      <ng-template #tabContent let-tab><span class="badge">{{ tab.id }}</span></ng-template>
      <button type="button" class="extra">+</button>
    </hx-tab-bar>
    <hx-tab-bar
      id="b"
      groupId="right"
      [tabs]="right()"
      (received)="log.push('b-received:' + $event.from + ':' + $event.id + '@' + $event.index)"
    />
    <hx-tab-bar id="plain" [tabs]="left()" />
    <hx-tab-bar id="fit" fitTabs [tabs]="fit()" />
  `,
})
class Host {
  log: string[] = [];
  dotLabel = signal('Unsaved changes');
  unreadText = signal('Unread');
  missingText = signal('File missing');
  active = signal<string | null>('b');
  left = signal<HxTabBarItem[]>([
    { id: 'a', label: 'alpha' },
    { id: 'b', label: 'beta', group: 'ws', title: 'Beta tab' },
    { id: 'c', label: 'gamma', preview: true },
    { id: 'd', label: 'delta', attention: true },
    { id: 'e', label: 'epsilon', unread: true },
  ]);
  right = signal<HxTabBarItem[]>([{ id: 'x', label: 'xi' }]);
  fit = signal<HxTabBarItem[]>(['a', 'b', 'c', 'd'].map((id) => ({ id, label: `tab ${id}` })));
  menu: HxTabBarMenuItem[] = [
    { action: 'close', label: 'Close', shortcut: 'Ctrl+W' },
    { action: 'only-c', label: 'Only gamma', appliesTo: (id) => id === 'c' },
    { action: 'off', label: 'Disabled', disabled: true },
  ];
}

describe('HxTabBar', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const bar = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const tabs = (id = 'a') => [...bar(id).querySelectorAll<HTMLElement>('[role=tab]')];
  const closes = (id = 'a') => [...bar(id).querySelectorAll<HTMLElement>('.hx-tab-bar-close')];
  const cells = (id = 'a') => [...bar(id).querySelectorAll<HTMLElement>('.hx-tab-bar-close-cell')];
  const scroller = (id = 'a') => bar(id).querySelector('.hx-tab-scroller') as HTMLElement;
  const navButtons = (id = 'a') => [...bar(id).querySelectorAll<HTMLElement>('.hx-tab-nav')];
  const allButton = (id = 'a') => bar(id).querySelector('.hx-tab-bar-all') as HTMLElement | null;
  const menuItems = () => [
    ...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [role=menuitem]'),
  ];
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const key = (target: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  const drag = (target: HTMLElement, type: string) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };
  /** Makes the strip of bar `id` overflow (or not) and lets the bar notice. */
  const overflow = async (width: number, id = 'a') => {
    const el = scroller(id);
    Object.defineProperty(el, 'scrollWidth', { configurable: true, value: width });
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 300 });
    el.dispatchEvent(new Event('scroll'));
    await settle();
  };
  const place = (el: HTMLElement, left: number, right: number) =>
    (el.getBoundingClientRect = () => ({ left, right, top: 0, bottom: 30 }) as DOMRect);

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
  });

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  describe('markup and accessibility', () => {
    it('has a named tablist of tabs, without panels', () => {
      const list = bar('a').querySelector('[role=tablist]') as HTMLElement;
      expect(list.getAttribute('aria-label')).toBe('Editors');
      expect(list.getAttribute('aria-orientation')).toBe('horizontal');
      expect(tabs().length).toBe(5);
      expect(bar('a').querySelector('[role=tabpanel]')).toBeNull();
    });

    it('marks the active tab selected, with a roving tabindex', async () => {
      expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual([
        'false',
        'true',
        'false',
        'false',
        'false',
      ]);
      expect(tabs().map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
      host.active.set(null);
      await settle();
      expect(tabs().map((t) => t.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    });

    it('shows the group before the label, the tooltip, preview and unread marks and the tab content', () => {
      const [a, b, c, , e] = tabs();
      expect(b.querySelector('.hx-tab-bar-group')?.textContent?.trim()).toBe('ws /');
      expect(a.querySelector('.hx-tab-bar-group')).toBeNull();
      expect(b.title).toBe('Beta tab');
      expect(a.title).toBe('alpha');
      expect(tabs().map((t) => t.classList.contains('hx-tab-bar-tab-preview'))).toEqual([
        false,
        false,
        true,
        false,
        false,
      ]);
      expect(tabs().map((t) => t.querySelector('.hx-tab-bar-unread') !== null)).toEqual([
        false,
        false,
        false,
        false,
        true,
      ]);
      expect(c.querySelector('.badge')?.textContent).toBe('c');
      expect(e.querySelector('.badge')?.textContent).toBe('e');
      expect(bar('a').querySelector('.extra')).toBeTruthy();
    });

    it('rings a tab that needs attention and says so in its name', () => {
      expect(tabs().map((t) => t.classList.contains('hx-tab-bar-tab-attention'))).toEqual([
        false,
        false,
        false,
        true,
        false,
      ]);
      expect(tabs().map((t) => t.getAttribute('aria-label'))).toEqual([
        'alpha',
        'ws / beta',
        'gamma',
        'delta, needs attention',
        'epsilon, Unread',
      ]);
    });

    it('draws an icon before the label and a note after it, both part of the tab', async () => {
      host.left.set([
        { id: 'a', label: 'one', icon: 'pi pi-file' },
        { id: 'b', label: 'two', note: 'Controlled elsewhere', unread: true },
      ]);
      await settle();
      const [one, two] = tabs();
      const icon = one.querySelector('.hx-tab-bar-icon');
      expect(icon?.classList.contains('pi-file')).toBe(true);
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      expect(icon?.nextElementSibling?.classList.contains('hx-tab-bar-label')).toBe(true);
      expect(two.querySelector('.hx-tab-bar-icon')).toBeNull();
      const note = two.querySelector('.hx-tab-bar-note');
      expect(note?.getAttribute('role')).toBe('img');
      expect(note?.getAttribute('aria-label')).toBe('Controlled elsewhere');
      expect(note?.getAttribute('title')).toBe('Controlled elsewhere');
      expect(two.getAttribute('aria-label')).toBe('two, Controlled elsewhere, Unread');
    });

    it('reserves the space of the unread dot on a tab with a note', async () => {
      host.left.set([{ id: 'b', label: 'two', note: 'Controlled elsewhere' }]);
      await settle();
      const slotOf = () => tabs()[0].querySelector('.hx-tab-bar-unread-slot');
      const before = slotOf();
      expect(before).not.toBeNull();
      expect(before?.querySelector('.hx-tab-bar-unread')).toBeNull();
      host.left.set([{ id: 'b', label: 'two', note: 'Controlled elsewhere', unread: true }]);
      await settle();
      expect(slotOf()).toBe(before);
      expect(slotOf()?.querySelector('.hx-tab-bar-unread')).not.toBeNull();
    });

    it('names an unread tab with the text of unreadLabel', async () => {
      host.unreadText.set('Ungelesen');
      await settle();
      expect(tabs()[4].getAttribute('aria-label')).toBe('epsilon, Ungelesen');
    });

    it('names the close button with the group so equal labels differ', async () => {
      host.left.set([
        { id: '1', label: 'terminal', group: 'alpha' },
        { id: '2', label: 'terminal', group: 'beta' },
        { id: '3', label: 'solo' },
      ]);
      await settle();
      expect(
        [...bar('a').querySelectorAll('.hx-tab-bar-close')].map((b) =>
          b.getAttribute('aria-label'),
        ),
      ).toEqual(['Close alpha / terminal', 'Close beta / terminal', 'Close solo']);
    });
  });

  describe('close buttons outside the tabs', () => {
    const shown = () => cells().map((c) => c.classList.contains('hx-tab-bar-close-cell-shown'));
    const mouse = (target: HTMLElement, type: string, button = 0) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button });
      target.dispatchEvent(event);
      return event;
    };

    /** jsdom has no heuristic for `:focus-visible`: says whether the focus of `el` is visible. */
    const visibleFocus = (el: HTMLElement, visible = true) => {
      const matches = Element.prototype.matches;
      el.matches = ((selector: string) =>
        selector === ':focus-visible' ? visible : matches.call(el, selector)) as Element['matches'];
    };

    it('has no control in a tab, and only tabs in the tablist', () => {
      const list = bar('a').querySelector('[role=tablist]') as HTMLElement;
      for (const tab of tabs()) {
        expect(tab.querySelector('button, a, input, [tabindex]')).toBeNull();
      }
      expect([...list.children].map((c) => c.getAttribute('role'))).toEqual(Array(5).fill('tab'));
      expect(list.querySelector('button')).toBeNull();
      expect(closes().length).toBe(5);
    });

    it('puts each close button in the column of its tab', () => {
      expect(cells().map((c) => c.style.gridColumn)).toEqual(['1', '2', '3', '4', '5']);
    });

    it('is no tablist while it has no tabs', async () => {
      host.left.set([]);
      await settle();
      expect(bar('a').querySelector('[role=tablist]')).toBeNull();
      expect(bar('a').querySelector('.hx-tab-bar-tabs')?.getAttribute('aria-label')).toBeNull();
      expect(closes()).toEqual([]);
    });

    it('shows the button of the active tab and of the tab under the pointer or keyboard focus', async () => {
      expect(shown()).toEqual([false, true, false, false, false]);
      mouse(tabs()[2], 'mouseenter');
      await settle();
      expect(shown()).toEqual([false, true, true, false, false]);
      mouse(tabs()[2], 'mouseleave');
      visibleFocus(tabs()[3]);
      key(tabs()[3], 'x');
      await settle();
      expect(shown()).toEqual([false, true, false, true, false]);
      tabs()[3].dispatchEvent(new FocusEvent('blur'));
      await settle();
      expect(shown()).toEqual([false, true, false, false, false]);
    });

    it('hides the button of the active tab with unsaved changes until it is hovered', async () => {
      host.left.set([{ id: 'b', label: 'beta', modified: true }]);
      await settle();
      expect(shown()).toEqual([false]);
      mouse(closes()[0], 'mouseenter');
      await settle();
      expect(shown()).toEqual([true]);
    });

    it('takes a key for keyboard focus only if the focus becomes visible by it', async () => {
      host.left.set([{ id: 'b', label: 'beta', modified: true }]);
      await settle();
      const tab = tabs()[0];
      const focused = () => tab.classList.contains('hx-tab-bar-tab-focused');
      visibleFocus(tab, false);
      key(tab, 'Control');
      key(tab, 's', { ctrlKey: true });
      await settle();
      expect([shown()[0], focused()]).toEqual([false, false]);
      // a browser may make the focus visible only after the keydown
      visibleFocus(tab);
      tab.dispatchEvent(new KeyboardEvent('keyup', { key: 'x', bubbles: true }));
      await settle();
      expect([shown()[0], focused()]).toEqual([true, true]);
    });

    it('keeps the hover look of the tab while the pointer is on its button', async () => {
      mouse(closes()[2], 'mouseenter');
      await settle();
      expect(tabs()[2].classList).toContain('hx-tab-bar-tab-hover');
      mouse(closes()[2], 'mouseleave');
      await settle();
      expect(tabs()[2].classList).not.toContain('hx-tab-bar-tab-hover');
    });

    it('forgets the pointer and the keyboard focus of a tab that is closed', async () => {
      const gamma: HxTabBarItem = { id: 'c', label: 'gamma' };
      for (const enter of [
        () => mouse(tabs()[0], 'mouseenter'),
        () => mouse(closes()[0], 'mouseenter'),
        () => {
          visibleFocus(tabs()[0]);
          key(tabs()[0], 'x');
        },
      ]) {
        host.left.set([gamma]);
        await settle();
        enter();
        await settle();
        expect(shown()).toEqual([true]);
        host.left.set([]);
        await settle();
        host.left.set([gamma]);
        await settle();
        expect(tabs()[0].classList).not.toContain('hx-tab-bar-tab-hover');
        expect(shown()).toEqual([false]);
      }
    });

    it('lays a button over a slot that is before the end of its tab', async () => {
      const at = (el: Element, right: () => number) =>
        (el.getBoundingClientRect = () => ({ right: right() }) as DOMRect);
      const button = closes()[0];
      at(tabs()[0].querySelector('.hx-tab-bar-slot') as HTMLElement, () => 80);
      at(button, () => 120 - (Number.parseFloat(button.style.marginInlineEnd) || 0));
      mouse(tabs()[0], 'mouseenter');
      await settle();
      expect(button.style.marginInlineEnd).toBe('40px');
      at(tabs()[0].querySelector('.hx-tab-bar-slot') as HTMLElement, () => 120);
      mouse(tabs()[0], 'mouseleave');
      await settle();
      expect(button.style.marginInlineEnd).toBe('');
    });

    it('lays a button over its slot in a right-to-left page without drifting', async () => {
      (bar('a') as HTMLElement).style.direction = 'rtl';
      const button = closes()[0];
      const slot = tabs()[0].querySelector('.hx-tab-bar-slot') as HTMLElement;
      slot.getBoundingClientRect = () => ({ left: 90, right: 110 }) as DOMRect;
      // aligned to the left end of its cell, so only the margin there moves it
      button.getBoundingClientRect = () => {
        const left = 50 + (Number.parseFloat(button.style.marginInlineEnd) || 0);
        return { left, right: left + 20 } as DOMRect;
      };
      for (const type of ['mouseenter', 'mouseleave', 'mouseenter']) {
        mouse(tabs()[0], type);
        await settle();
        expect(button.style.marginInlineEnd).toBe('40px');
      }
    });

    it('takes the tooltip of the tab', () => {
      expect(closes()[1].title).toBe('Beta tab');
    });

    it('closes on a middle click on the button', () => {
      expect(mouse(closes()[2], 'mousedown', 1).defaultPrevented).toBe(true);
      mouse(closes()[2], 'auxclick', 1);
      expect(host.log).toEqual(['closed:c']);
    });

    it('opens the menu of the tab from the button and stays open through the release', async () => {
      expect(mouse(closes()[2], 'contextmenu', 2).defaultPrevented).toBe(true);
      await settle();
      mouse(closes()[2], 'auxclick', 2);
      await settle();
      expect(menuItems().length).toBe(3);
      menuItems()[1].click();
      await settle();
      expect(host.log).toEqual(['menu:c:only-c']);
    });

    it('has the keys of the tab on a focused button, and leaves Enter and Space to the button', async () => {
      expect(key(closes()[2], 'Enter').defaultPrevented).toBe(false);
      expect(key(closes()[2], ' ').defaultPrevented).toBe(false);
      key(closes()[2], 'Delete');
      expect(host.log).toEqual(['closed:c']);
      key(closes()[2], 'ArrowRight');
      await settle();
      expect(host.active()).toBe('d');
    });

    it('drags and drops by the button as by the tab', async () => {
      drag(closes()[0], 'dragstart');
      drag(closes()[3], 'dragover');
      await settle();
      expect(tabs()[3].classList).toContain('hx-tab-bar-drop-after');
      drag(closes()[3], 'drop');
      expect(host.log).toEqual(['moved:0>3']);
    });

    it('takes a tab of another bar on a button and drops the mark when it leaves', async () => {
      drag(tabs('b')[0], 'dragstart');
      drag(closes()[2], 'dragover');
      await settle();
      expect(tabs()[2].classList).toContain('hx-tab-bar-drop-before');
      drag(closes()[2], 'dragleave');
      await settle();
      expect(tabs()[2].classList).not.toContain('hx-tab-bar-drop-before');
      drag(closes()[2], 'drop');
      expect(host.log).toEqual(['received:right:x@2']);
    });
  });

  describe('unsaved and missing marks', () => {
    beforeEach(async () => {
      host.left.set([
        { id: 'a', label: 'alpha', modified: true },
        { id: 'b', label: 'beta', missing: true, title: 'Own title' },
        { id: 'c', label: 'gamma', attention: true, unread: true },
      ]);
      await settle();
    });

    it('puts a dot with an accessible text in the slot of the close button', () => {
      const [modified, missing] = tabs();
      const dot = modified.querySelector('.hx-tab-bar-slot .hx-tab-bar-modified') as HTMLElement;
      expect(dot.getAttribute('role')).toBe('img');
      expect(dot.getAttribute('aria-label')).toBe('Unsaved changes');
      expect(cells()[0].querySelector('.hx-tab-bar-close')).not.toBeNull();
      expect(modified.getAttribute('aria-label')).toBe('alpha, unsaved changes');
      expect(missing.querySelector('.hx-tab-bar-modified')).toBeNull();
    });

    it('takes the texts from the inputs', async () => {
      host.dotLabel.set('Ungespeichert');
      host.missingText.set('Datei fehlt');
      await settle();
      const [modified, missing] = tabs();
      expect(modified.querySelector('.hx-tab-bar-modified')?.getAttribute('aria-label')).toBe(
        'Ungespeichert',
      );
      expect(missing.title).toBe('Datei fehlt');
    });

    it('strikes a missing file through, with the tooltip from the input', () => {
      const missing = tabs()[1];
      expect(missing.classList.contains('hx-tab-bar-tab-missing')).toBe(true);
      expect(missing.title).toBe('File missing');
      expect(missing.getAttribute('aria-label')).toBe('beta, file missing');
      expect(tabs()[0].title).toBe('alpha');
    });

    it('keeps attention and unread and the close button', () => {
      const other = tabs()[2];
      expect(other.classList.contains('hx-tab-bar-tab-attention')).toBe(true);
      expect(other.querySelector('.hx-tab-bar-unread')).not.toBeNull();
      expect(other.getAttribute('aria-label')).toBe('gamma, needs attention, Unread');
      closes()[2].click();
      expect(host.log).toContain('closed:c');
    });
  });

  describe('selecting and closing', () => {
    it('selects by click and writes the value', async () => {
      tabs()[3].click();
      await settle();
      expect(host.active()).toBe('d');
      expect(tabs()[3].getAttribute('aria-selected')).toBe('true');
    });

    it('reports a double click as pinned', () => {
      tabs()[2].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      expect(host.log).toEqual(['pinned:c']);
    });

    it('closes with the close button without selecting the tab', () => {
      closes()[0].click();
      expect(host.log).toEqual(['closed:a']);
      expect(host.active()).toBe('b');
    });

    it('closes with the middle button only', () => {
      tabs()[4].dispatchEvent(new MouseEvent('auxclick', { button: 2, bubbles: true }));
      expect(host.log).toEqual([]);
      tabs()[4].dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }));
      expect(host.log).toEqual(['closed:e']);
    });
  });

  describe('keyboard', () => {
    it('moves with the arrows, wrapping, and with Home and End, selecting the tab it reaches', async () => {
      tabs()[1].focus();
      key(tabs()[1], 'ArrowRight');
      await settle();
      expect(host.active()).toBe('c');
      expect(document.activeElement).toBe(tabs()[2]);
      key(tabs()[2], 'End');
      await settle();
      expect(host.active()).toBe('e');
      key(tabs()[4], 'ArrowRight');
      await settle();
      expect(host.active()).toBe('a');
      key(tabs()[0], 'ArrowLeft');
      await settle();
      expect(host.active()).toBe('e');
      key(tabs()[4], 'Home');
      await settle();
      expect(host.active()).toBe('a');
      expect(document.activeElement).toBe(tabs()[0]);
    });

    it('selects with Enter and Space', async () => {
      key(tabs()[3], 'Enter');
      await settle();
      expect(host.active()).toBe('d');
      key(tabs()[0], ' ');
      await settle();
      expect(host.active()).toBe('a');
    });

    it('closes the focused tab with Delete or Ctrl+W, and ignores a plain w', () => {
      expect(key(tabs()[2], 'Delete').defaultPrevented).toBe(true);
      expect(key(tabs()[3], 'w', { ctrlKey: true }).defaultPrevented).toBe(true);
      key(tabs()[4], 'w');
      expect(host.log).toEqual(['closed:c', 'closed:d']);
    });

    it('moves the focus to the neighbour of a tab closed with the keyboard', async () => {
      tabs()[2].focus();
      key(tabs()[2], 'Delete');
      host.left.set(host.left().filter((t) => t.id !== 'c'));
      await settle();
      expect(tabs().map((t) => t.getAttribute('aria-label'))).not.toContain('gamma');
      expect(document.activeElement).toBe(tabs()[2]);
      expect(tabs()[2].getAttribute('aria-label')).toBe('delta, needs attention');
    });

    it('does nothing for other keys', () => {
      expect(key(tabs()[0], 'x').defaultPrevented).toBe(false);
      expect(host.log).toEqual([]);
    });
  });

  describe('drag and drop', () => {
    it('moves a tab to the tab it is dropped on, forwards and backwards', async () => {
      drag(tabs()[0], 'dragstart');
      drag(tabs()[3], 'dragover');
      await settle();
      expect(tabs()[3].classList.contains('hx-tab-bar-drop-after')).toBe(true);
      drag(tabs()[3], 'drop');
      expect(host.log).toEqual(['moved:0>3']);
      drag(tabs()[4], 'dragstart');
      drag(tabs()[1], 'dragover');
      await settle();
      expect(tabs()[1].classList.contains('hx-tab-bar-drop-before')).toBe(true);
      drag(tabs()[1], 'drop');
      expect(host.log).toEqual(['moved:0>3', 'moved:4>1']);
    });

    it('reports nothing when dropped on itself or when nothing was dragged', () => {
      drag(tabs()[2], 'dragstart');
      drag(tabs()[2], 'drop');
      drag(tabs()[1], 'drop');
      expect(host.log).toEqual([]);
    });

    it('clears the drop marks when the drag ends', async () => {
      drag(tabs()[0], 'dragstart');
      drag(tabs()[2], 'dragover');
      await settle();
      expect(bar('a').querySelector('.hx-tab-bar-drop-after')).toBeTruthy();
      drag(tabs()[0], 'dragend');
      await settle();
      expect(bar('a').querySelector('.hx-tab-bar-drop-after')).toBeNull();
    });

    it('hands a tab from another bar over with its bar, id and position', async () => {
      drag(tabs('b')[0], 'dragstart');
      const over = drag(tabs()[2], 'dragover');
      expect(over.defaultPrevented).toBe(true);
      await settle();
      expect(tabs()[2].classList.contains('hx-tab-bar-drop-before')).toBe(true);
      drag(tabs()[2], 'drop');
      expect(host.log).toEqual(['received:right:x@2']);
    });

    it('drops a tab from another bar at the end on the free part of the strip', async () => {
      drag(tabs('b')[0], 'dragstart');
      const tablist = bar('a').querySelector('[role=tablist]') as HTMLElement;
      drag(tablist, 'dragover');
      await settle();
      expect(tablist.classList.contains('hx-tab-bar-drop-end')).toBe(true);
      drag(tablist, 'drop');
      expect(host.log).toEqual(['received:right:x@5']);
    });

    it('works while the strip is scrolled', async () => {
      await overflow(1200);
      scroller().scrollLeft = 400;
      drag(tabs()[1], 'dragstart');
      drag(tabs()[4], 'dragover');
      drag(tabs()[4], 'drop');
      expect(host.log).toEqual(['moved:1>4']);
    });
  });

  describe('context menu', () => {
    const rightClick = async (index: number) => {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 30,
        clientY: 20,
      });
      tabs()[index].dispatchEvent(event);
      await settle();
      return event;
    };

    it('opens an hx-menu with the entries that apply to the tab', async () => {
      const event = await rightClick(0);
      expect(event.defaultPrevented).toBe(true);
      expect(
        document.querySelector('.hx-menu-overlay [role=menu]')?.getAttribute('aria-label'),
      ).toBe('Tab actions');
      expect(menuItems().map((i) => i.textContent?.trim())).toEqual(['CloseCtrl+W', 'Disabled']);
      await rightClick(2); // the open menu closes first
      expect(menuItems().map((i) => i.textContent?.trim())).toEqual([
        'CloseCtrl+W',
        'Only gamma',
        'Disabled',
      ]);
    });

    it('stays open through the mouse release of the right click that opened it', async () => {
      await rightClick(3);
      // the browser fires auxclick (button 2) on the tab after the contextmenu event
      tabs()[3].dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 2 }));
      await settle();
      expect(menuItems().length).toBe(2);
      menuItems()[0].click();
      await settle();
      expect(host.log).toEqual(['menu:d:close']);
      expect(menuItems()).toEqual([]);
    });

    it('closes on a click outside and on Escape', async () => {
      await rightClick(3);
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await settle();
      expect(menuItems()).toEqual([]);
      await rightClick(3);
      menuItems()[0].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await settle();
      expect(menuItems()).toEqual([]);
      expect(host.log).toEqual([]);
    });

    it('opens with the ContextMenu key, activates an item and closes the menu', async () => {
      // Enter on a menu item is the native activation of its button (a click); a synthetic keydown cannot drive it.
      key(tabs()[3], 'ContextMenu');
      await settle();
      await settle();
      expect(menuItems()[0].matches(':focus')).toBe(true);
      menuItems()[0].click();
      await settle();
      expect(host.log).toEqual(['menu:d:close']);
      expect(menuItems()).toEqual([]);
    });

    it('reopens at the new tab on a right click on another tab while open', async () => {
      await rightClick(0);
      tabs()[2].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      await settle();
      expect(menuItems().length).toBe(3);
      menuItems()[1].click();
      await settle();
      expect(host.log).toEqual(['menu:c:only-c']);
    });

    it('stays open with the same entries on a right click on the same tab again', async () => {
      await rightClick(3);
      await rightClick(3);
      expect(menuItems().length).toBe(2);
      tabs()[3].dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 2 }));
      await settle();
      expect(menuItems().length).toBe(2);
    });

    it('closes on a middle click while open', async () => {
      await rightClick(3);
      document.body.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
      await settle();
      expect(menuItems()).toEqual([]);
    });

    it('stays open through the release of a macOS ctrl+click that opened it', async () => {
      await rightClick(3);
      tabs()[3].dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0, ctrlKey: true }));
      await settle();
      expect(menuItems().length).toBe(2);
    });

    it('closes on a plain left click on the opener tab', async () => {
      await rightClick(3);
      tabs()[3].dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
      await settle();
      expect(menuItems()).toEqual([]);
    });

    it('reports the chosen action with the tab id and closes the menu', async () => {
      await rightClick(3);
      menuItems()[0].click();
      await settle();
      expect(host.log).toEqual(['menu:d:close']);
      expect(menuItems()).toEqual([]);
    });

    it('does not run a disabled entry', async () => {
      await rightClick(0);
      menuItems()[1].click();
      await settle();
      expect(host.log).toEqual([]);
    });

    it('opens from the keyboard with the Menu key and Shift+F10 and returns the focus on Escape', async () => {
      tabs()[1].focus();
      expect(key(tabs()[1], 'ContextMenu').defaultPrevented).toBe(true);
      await settle();
      await settle();
      expect(menuItems().length).toBe(2);
      expect(menuItems()[0].matches(':focus')).toBe(true);
      document
        .querySelector('.cdk-overlay-pane')
        ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle();
      expect(menuItems()).toEqual([]);
      expect(document.activeElement).toBe(tabs()[1]);
      key(tabs()[1], 'F10', { shiftKey: true });
      await settle();
      expect(menuItems().length).toBe(2);
    });

    it('leaves the browser menu alone without a menu', async () => {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      tabs('plain')[0].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('fitTabs', () => {
    const list = (id: string) => bar(id).querySelector('.hx-tab-bar-tabs') as HTMLElement;
    const items = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `t${i}`, label: `t${i}` }));

    it('divides the strip between the tabs, rounded down', () => {
      expect(tabShare(800, 4)).toBe(200);
      expect(tabShare(800, 2)).toBe(400);
      expect(tabShare(800, 10)).toBe(80);
      expect(tabShare(100, 3)).toBe(33);
      expect(tabShare(800, 0)).toBe(0);
      expect(tabShare(0, 4)).toBe(0);
    });

    it('sets the share of the strip on the tab list', async () => {
      await overflow(100, 'fit');
      expect(list('fit').style.getPropertyValue('--hx-tab-fit-width')).toBe('75px');
      expect(list('fit').classList).toContain('hx-tab-bar-fit');
    });

    it('recomputes when the strip is resized or a tab is added or removed', async () => {
      const el = scroller('fit');
      Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 100 });
      Object.defineProperty(el, 'clientWidth', { configurable: true, value: 800 });
      el.dispatchEvent(new Event('scroll'));
      await settle();
      expect(list('fit').style.getPropertyValue('--hx-tab-fit-width')).toBe('200px');
      host.fit.set(items(2));
      await settle();
      el.dispatchEvent(new Event('scroll'));
      await settle();
      expect(list('fit').style.getPropertyValue('--hx-tab-fit-width')).toBe('400px');
      host.fit.set(items(10));
      await settle();
      el.dispatchEvent(new Event('scroll'));
      await settle();
      expect(list('fit').style.getPropertyValue('--hx-tab-fit-width')).toBe('80px');
    });

    it('leaves a bar without fitTabs as it is', async () => {
      await overflow(100, 'plain');
      expect(list('plain').getAttribute('style')).toBeNull();
      expect(list('plain').classList).not.toContain('hx-tab-bar-fit');
    });
  });

  describe('overflow', () => {
    it('shows the scroll buttons and the all tabs button only while the strip overflows', async () => {
      expect(navButtons()).toEqual([]);
      expect(allButton()).toBeNull();
      await overflow(1200);
      expect(navButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
        'Scroll tabs left',
        'Scroll tabs right',
      ]);
      expect(allButton()).toBeTruthy();
      await overflow(200);
      expect(navButtons()).toEqual([]);
      expect(allButton()).toBeNull();
    });

    it('offers the all tabs button only when asked for', async () => {
      await overflow(1200, 'b');
      expect(navButtons('b').length).toBe(2);
      expect(allButton('b')).toBeNull();
    });

    it('scrolls by a share of the strip width with the buttons', async () => {
      await overflow(1200);
      const scrollBy = vi.fn<(options: ScrollToOptions) => void>();
      scroller().scrollBy = scrollBy as HTMLElement['scrollBy'];
      navButtons()[1].click();
      navButtons()[0].click();
      expect(scrollBy.mock.calls.map(([o]) => o.left)).toEqual([180, -180]);
    });

    it('scrolls sideways with the vertical wheel while it overflows', async () => {
      const wheel = (init: WheelEventInit) => {
        const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
        scroller().dispatchEvent(event);
        return event;
      };
      expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(false); // nothing to scroll
      await overflow(1200);
      const down = wheel({ deltaY: 100 });
      expect(down.defaultPrevented).toBe(true);
      expect(scroller().scrollLeft).toBe(100);
      wheel({ deltaY: -40 });
      expect(scroller().scrollLeft).toBe(60);
      expect(wheel({ deltaX: 50, deltaY: 5 }).defaultPrevented).toBe(false);
      expect(scroller().scrollLeft).toBe(60);
    });

    it('lists every tab with its attention mark and activates the chosen one', async () => {
      await overflow(1200);
      (allButton() as HTMLElement).click();
      await settle();
      expect(menuItems().map((i) => i.textContent?.trim())).toEqual([
        'alpha',
        'ws / beta',
        'gamma',
        'delta!',
        'epsilon○',
      ]);
      expect(menuItems()[3].getAttribute('aria-label')).toBe('delta, needs attention');
      menuItems()[4].click();
      await settle();
      expect(host.active()).toBe('e');
      expect(menuItems()).toEqual([]);
    });

    it('shows the unsaved and missing marks in the all-tabs menu', async () => {
      host.left.set([
        { id: 'a', label: 'alpha', modified: true },
        { id: 'b', label: 'beta', missing: true },
      ]);
      await overflow(1200);
      (allButton() as HTMLElement).click();
      await settle();
      expect(menuItems().map((i) => i.textContent?.trim())).toEqual(['alpha●', 'betaFile missing']);
      expect(menuItems()[0].getAttribute('aria-label')).toBe('alpha, unsaved changes');
      expect(menuItems()[1].getAttribute('aria-label')).toBe('beta, file missing');
    });

    it('marks the active tab, the unread mark and the icon in the all-tabs menu', async () => {
      host.left.set([
        { id: 'a', label: 'alpha', icon: 'pi pi-file', unread: true },
        { id: 'b', label: 'beta', attention: true, unread: true },
        { id: 'c', label: 'gamma' },
      ]);
      host.active.set('c');
      await overflow(1200);
      (allButton() as HTMLElement).click();
      await settle();
      const items = menuItems();
      expect(items.map((i) => i.getAttribute('aria-current'))).toEqual([null, null, 'true']);
      expect(items[0].textContent).toContain('○');
      expect(items[0].getAttribute('aria-label')).toBe('alpha, Unread');
      expect(items[1].querySelector('.hx-menu-badge')?.textContent?.trim()).toBe('! ○');
      expect(items[0].querySelector('.hx-menu-icon')?.classList).toContain('pi-file');
      expect(items[2].querySelector('.hx-menu-icon')).toBeNull();
    });

    it('scrolls the active tab into view when it changes', async () => {
      await overflow(1200);
      scroller().getBoundingClientRect = () => ({ left: 0, right: 300 }) as DOMRect;
      place(tabs()[4], 520, 620);
      host.active.set('e');
      await settle();
      expect(scroller().scrollLeft).toBe(320);
      place(tabs()[0], -150, -50);
      host.active.set('a');
      await settle();
      expect(scroller().scrollLeft).toBe(170);
    });

    it('leaves the strip alone when the active tab is already visible', async () => {
      await overflow(1200);
      scroller().getBoundingClientRect = () => ({ left: 0, right: 300 }) as DOMRect;
      place(tabs()[2], 100, 200);
      host.active.set('c');
      await settle();
      expect(scroller().scrollLeft).toBe(0);
    });

    describe('scrolling by itself', () => {
      const withView = async () => {
        await overflow(1200);
        scroller().getBoundingClientRect = () => ({ left: 0, right: 300 }) as DOMRect;
      };

      it('leaves the scroll position alone when only the tabs array changes', async () => {
        await withView();
        scroller().scrollLeft = 250;
        host.left.set(host.left().map((tab) => ({ ...tab, label: `${tab.label}!` })));
        await settle();
        expect(scroller().scrollLeft).toBe(250);
      });

      /** Places every tab whose text contains `text` at `left`..`right` for the duration of `run`. */
      const placing = async (
        text: string,
        left: number,
        right: number,
        run: () => Promise<void>,
      ) => {
        const proto = HTMLElement.prototype.getBoundingClientRect;
        HTMLElement.prototype.getBoundingClientRect = function () {
          return this.classList.contains('hx-tab-bar-tab') && this.textContent?.includes(text)
            ? ({ left, right } as DOMRect)
            : proto.call(this);
        };
        try {
          await run();
        } finally {
          HTMLElement.prototype.getBoundingClientRect = proto;
        }
      };

      it('reveals the active tab again after it was removed and added again', async () => {
        await withView();
        const all = host.left();
        host.left.set(all.filter((tab) => tab.id !== 'b'));
        await settle();
        await placing('beta', 520, 620, async () => {
          host.left.set(all);
          await settle();
        });
        expect(scroller().scrollLeft).toBe(320);
      });

      const added = { id: 'f', label: 'zeta' };

      it('reveals a background tab at once when the pointer is outside the strip', async () => {
        await withView();
        await placing('zeta', 700, 800, async () => {
          host.left.set([...host.left(), added]);
          await settle();
        });
        expect(scroller().scrollLeft).toBe(500);
      });

      it('waits for pointerleave while the pointer is over the strip', async () => {
        await withView();
        const strip = bar('a').querySelector('.hx-tab-bar-strip') as HTMLElement;
        strip.dispatchEvent(new Event('pointerenter'));
        host.left.set([...host.left(), added]);
        await settle();
        const el = tabs()[5];
        place(el, 700, 800);
        expect(scroller().scrollLeft).toBe(0);
        strip.dispatchEvent(new Event('pointerleave'));
        expect(scroller().scrollLeft).toBe(500);
      });

      it('does not reveal a tab that was added and removed before the pointer left', async () => {
        await withView();
        const strip = bar('a').querySelector('.hx-tab-bar-strip') as HTMLElement;
        strip.dispatchEvent(new Event('pointerenter'));
        host.left.set([...host.left(), added]);
        await settle();
        place(tabs()[5], 700, 800);
        host.left.set(host.left().filter((t) => t.id !== 'f'));
        await settle();
        strip.dispatchEvent(new Event('pointerleave'));
        expect(scroller().scrollLeft).toBe(0);
      });
    });
  });
});
