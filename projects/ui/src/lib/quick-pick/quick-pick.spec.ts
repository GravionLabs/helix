import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxQuickPick, type HxQuickPickItem } from './quick-pick';

const ITEMS: HxQuickPickItem[] = [
  {
    id: 'open',
    label: 'Open file',
    group: 'File',
    keys: ['Ctrl', 'O'],
    icon: 'ico-open',
  },
  {
    id: 'save',
    label: 'Save file',
    group: 'File',
    detail: 'to disk',
    hint: 'modified',
  },
  { id: 'lock', label: 'Lock file', group: 'File', disabled: true },
  { id: 'theme', label: 'Toggle theme', group: 'View' },
  { id: 'zoom', label: 'Zoom in', group: 'View' },
];

@Component({
  imports: [HxQuickPick],
  template: `<hx-quick-pick
    [items]="items()"
    [filter]="filter()"
    [resultsLabel]="resultsLabel()"
    [(query)]="query"
    [(active)]="active"
    (picked)="picked.push($event)"
  />`,
})
class Host {
  items = signal<HxQuickPickItem[]>(ITEMS);
  filter = signal(true);
  resultsLabel = signal((n: number) => `${n} ${n === 1 ? 'result' : 'results'}`);
  query = signal('');
  active = signal<string | undefined>(undefined);
  picked: HxQuickPickItem[] = [];
}

describe('HxQuickPick', () => {
  let fixture: ComponentFixture<Host>;
  const el = () => fixture.nativeElement as HTMLElement;
  const field = () => el().querySelector('input') as HTMLInputElement;
  const options = () => [...el().querySelectorAll<HTMLElement>('[role=option]')];
  const labels = () =>
    options().map((o) =>
      o.querySelector('.hx-quick-pick-label')!.textContent!.replace(/\s+/g, ' ').trim(),
    );
  const key = async (k: string, init: KeyboardEventInit = {}) => {
    field().dispatchEvent(
      new KeyboardEvent('keydown', {
        key: k,
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    );
    await fixture.whenStable();
  };
  const type = async (text: string) => {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  };
  const activeId = () => field().getAttribute('aria-activedescendant');
  const activeLabel = () =>
    options()
      .find((o) => o.id === activeId())
      ?.textContent?.trim();

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  });

  it('keeps an `active` the host bound before the first render', async () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.active.set('theme');
    await f.whenStable();
    const input = (f.nativeElement as HTMLElement).querySelector('input')!;
    const opt = (f.nativeElement as HTMLElement).querySelector(
      `[id="${input.getAttribute('aria-activedescendant')}"]`,
    );
    expect(f.componentInstance.active()).toBe('theme');
    expect(opt?.textContent).toContain('Toggle theme');
  });

  it('shows the items under group headings with an empty query, nothing marked', () => {
    const groups = [...el().querySelectorAll<HTMLElement>('[role=group]')];
    expect(groups.map((g) => g.getAttribute('aria-labelledby')).every(Boolean)).toBe(true);
    expect(
      groups.map((g) =>
        el()
          .querySelector(`#${g.getAttribute('aria-labelledby')}`)!
          .textContent!.trim(),
      ),
    ).toEqual(['File', 'View']);
    expect(el().querySelectorAll('mark').length).toBe(0);
    expect(options().length).toBe(5);
  });

  it('exposes the roles and names', () => {
    const list = el().querySelector('[role=listbox]')!;
    expect(field().getAttribute('role')).toBe('combobox');
    expect(field().getAttribute('aria-expanded')).toBe('true');
    expect(field().getAttribute('aria-controls')).toBe(list.id);
    expect(options().every((o) => o.hasAttribute('aria-selected'))).toBe(true);
    expect(options()[0].getAttribute('aria-selected')).toBe('true');
    expect(activeId()).toBe(options()[0].id);
  });

  it('filters while typing as one ranked list without headings and marks the match', async () => {
    await type('thm');
    expect(el().querySelectorAll('[role=group]').length).toBe(0);
    expect(labels()).toEqual(['Toggle theme']);
    expect([...el().querySelectorAll('mark')].map((m) => m.textContent).join('')).toBe('Thm');
    expect(fixture.componentInstance.query()).toBe('thm');
  });

  it('highlights the first row on a new query', async () => {
    await key('ArrowDown');
    await type('file');
    expect(activeId()).toBe(options()[0].id);
  });

  it('moves with the arrows, wraps and skips disabled rows', async () => {
    expect(fixture.componentInstance.active()).toBe('open');
    await key('ArrowDown');
    expect(fixture.componentInstance.active()).toBe('save');
    await key('ArrowDown');
    expect(fixture.componentInstance.active()).toBe('theme');
    await key('ArrowUp');
    expect(fixture.componentInstance.active()).toBe('save');
    await key('ArrowUp');
    await key('ArrowUp');
    expect(fixture.componentInstance.active()).toBe('zoom');
    await key('ArrowDown');
    expect(fixture.componentInstance.active()).toBe('open');
  });

  it('jumps with Ctrl+End, Ctrl+Home, PageDown and PageUp, and keeps plain Home/End for the caret', async () => {
    await key('End', { ctrlKey: true });
    expect(fixture.componentInstance.active()).toBe('zoom');
    await key('Home', { metaKey: true });
    expect(fixture.componentInstance.active()).toBe('open');
    await key('PageDown');
    expect(fixture.componentInstance.active()).toBe('zoom');
    await key('PageUp');
    expect(fixture.componentInstance.active()).toBe('open');
    const event = new KeyboardEvent('keydown', {
      key: 'End',
      cancelable: true,
      bubbles: true,
    });
    field().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps the focus in the field', async () => {
    document.body.append(el());
    field().focus();
    await key('ArrowDown');
    expect(document.activeElement).toBe(field());
  });

  it('emits the active item on Enter, but not a disabled or missing one', async () => {
    await key('ArrowDown');
    await key('Enter');
    expect(fixture.componentInstance.picked.map((i) => i.id)).toEqual(['save']);
    await type('zzzz');
    await key('Enter');
    expect(fixture.componentInstance.picked.length).toBe(1);
  });

  it('emits the item on a click, not for a disabled row', async () => {
    options()[3].click();
    options()[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.picked.map((i) => i.id)).toEqual(['theme']);
  });

  it('shows a row with icon, detail, hint and keys as hx-kbd', () => {
    const [open, save] = options();
    expect(open.querySelector('.ico-open')).not.toBeNull();
    expect([...open.querySelectorAll('hx-kbd kbd')].map((k) => k.textContent)).toEqual([
      'Ctrl',
      'O',
    ]);
    expect(open.querySelector('hx-kbd')!.classList).toContain('hx-kbd-sm');
    expect(save.querySelector('.hx-quick-pick-detail')!.textContent).toBe('to disk');
    expect(save.querySelector('.hx-quick-pick-hint')!.textContent).toBe('modified');
  });

  it('shows the empty message and announces it', async () => {
    await type('zzzz');
    expect(options().length).toBe(0);
    expect(el().querySelector('.hx-quick-pick-empty')!.textContent).toBe('No results');
    expect(el().querySelector('[role=status]')!.textContent).toBe('No results');
    expect(activeId()).toBeNull();
  });

  it('announces the number of results with the given text', async () => {
    fixture.componentInstance.resultsLabel.set((n) => `${n} Treffer`);
    await fixture.whenStable();
    expect(el().querySelector('[role=status]')!.textContent).toBe('5 Treffer');
  });

  it('announces one result in the singular by default', async () => {
    const own = TestBed.createComponent(HxQuickPick);
    own.componentRef.setInput('items', ITEMS.slice(0, 1));
    await own.whenStable();
    expect((own.nativeElement as HTMLElement).querySelector('[role=status]')!.textContent).toBe(
      '1 result',
    );
  });

  it('announces the number of results', () => {
    expect(el().querySelector('[role=status]')!.textContent).toBe('5 results');
  });

  it('shows the items as given with their ranges without filter, typing only updates the query', async () => {
    fixture.componentInstance.filter.set(false);
    fixture.componentInstance.items.set([
      { id: 'b', label: 'Beta', ranges: [{ start: 1, end: 3 }] },
      { id: 'a', label: 'Alpha' },
    ]);
    await fixture.whenStable();
    await type('al');
    expect(labels()).toEqual(['Beta', 'Alpha']);
    expect([...el().querySelectorAll('mark')].map((m) => m.textContent)).toEqual(['et']);
    expect(fixture.componentInstance.query()).toBe('al');
  });

  it('reflects the highlight in [(active)] and moves it when set', async () => {
    fixture.componentInstance.active.set('theme');
    await fixture.whenStable();
    expect(activeLabel()).toBe('Toggle theme');
    await key('ArrowDown');
    expect(fixture.componentInstance.active()).toBe('zoom');
  });

  it('move(delta) moves the highlight and focus() focuses the field', async () => {
    const pick = fixture.debugElement.children[0].componentInstance as HxQuickPick;
    document.body.append(el());
    pick.move(2);
    await fixture.whenStable();
    expect(fixture.componentInstance.active()).toBe('theme');
    pick.focus();
    expect(document.activeElement).toBe(field());
  });
});
