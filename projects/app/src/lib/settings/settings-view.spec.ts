import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type {
  HxSettingItem,
  HxSettingsPage,
  HxSettingsSection,
  HxShortcutSettingItem,
} from './settings-model';
import { HxCommandRegistry } from '../commands/command-registry';
import { HxShortcutRegistry } from '../shortcuts/shortcut-registry';
import { HX_SETTINGS_GROUP_GENERAL, HxSettingsRegistry } from './settings-registry';
import { HxSettingItemTemplate, HxSettingsView } from './settings-view';

const version = signal('1.0.0');

@Component({
  imports: [HxSettingsView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<hx-settings-view [(page)]="page" [(collapsed)]="collapsed" />',
})
class Host {
  readonly page = signal('');
  readonly collapsed = signal<readonly string[]>([]);
}

@Component({
  imports: [HxSettingsView, HxSettingItemTemplate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<hx-settings-view>
    <ng-template hxSettingItem let-item><b>custom {{ item.id }}</b></ng-template>
  </hx-settings-view>`,
})
class SlotHost {}

function page(id: string, group: string, title: string, extra: Partial<HxSettingsPage> = {}) {
  return { id, group, title, sections: () => [], ...extra } satisfies HxSettingsPage;
}

function register(): void {
  const registry = TestBed.inject(HxSettingsRegistry);
  registry.registerGroup({ id: 'tools', title: 'Tools', order: 10 });
  registry.registerPage(
    page('git', 'tools', 'Git', {
      order: 1,
      sections: () => [
        {
          id: 'repo',
          title: 'Repository',
          description: 'Where the code lives',
          items: [{ id: 'ver', kind: 'readonly', label: 'Git version', value: version }],
        },
        {
          id: 'plain',
          items: [{ id: 'fetch', kind: 'action', label: 'Fetch', buttonLabel: 'Go', run() {} }],
        },
      ],
    }),
  );
  registry.registerPage(page('shell', 'tools', 'Shell', { order: 2, wide: true }));
  registry.registerPage(page('network', HX_SETTINGS_GROUP_GENERAL, 'Network'));
}

describe('HxSettingsView', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let root: HTMLElement;

  const settle = () => fixture.whenStable();
  const nodes = () => [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const keys = () => nodes().map((n) => n.dataset['key']);
  const node = (key: string) => root.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const click = (key: string) =>
    node(key).querySelector<HTMLElement>('.hx-tree-node-content')!.click();
  const tabStops = () =>
    nodes()
      .filter((n) => n.tabIndex === 0)
      .map((n) => n.dataset['key']);
  const search = () => root.querySelector<HTMLInputElement>('input[type="search"]')!;
  const crumb = () => root.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim();
  const status = () => root.querySelector('[role="status"]')!.textContent?.trim();

  async function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
  }

  /** Presses `key` on the focused node and returns the key of the node focused afterwards. */
  async function move(key: string) {
    await press(document.activeElement as HTMLElement, key);
    return (document.activeElement as HTMLElement).dataset['key'];
  }

  async function type(text: string) {
    search().value = text;
    search().dispatchEvent(new Event('input'));
    await settle();
  }

  async function create() {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  }

  beforeEach(async () => {
    version.set('1.0.0');
    register();
    await create();
  });

  afterEach(() => root.remove());

  describe('tree', () => {
    it('lists the groups with pages in registry order, the first page selected', () => {
      expect(keys()).toEqual(['g:tools', 'p:git', 'p:shell', 'g:general', 'p:network']);
      expect(node('p:git').getAttribute('aria-selected')).toBe('true');
      expect(node('p:shell').getAttribute('aria-selected')).toBe('false');
      expect(node('g:tools').getAttribute('aria-expanded')).toBe('true');
      expect(tabStops()).toEqual(['p:git']);
    });

    it('moves the focus and the one tab stop with Up, Down, Home and End', async () => {
      node('p:git').focus();
      await settle();

      expect(await move('ArrowDown')).toBe('p:shell');
      expect(tabStops()).toEqual(['p:shell']);
      expect(await move('ArrowUp')).toBe('p:git');
      expect(await move('End')).toBe('p:network');
      expect(await move('ArrowDown')).toBe('p:network');
      expect(await move('Home')).toBe('g:tools');
      expect(await move('ArrowUp')).toBe('g:tools');
      expect(host.page()).toBe('');
    });

    it.each(['Enter', ' '])('selects a page with "%s"', async (key) => {
      node('p:shell').focus();
      await press(node('p:shell'), key);

      expect(host.page()).toBe('shell');
      expect(node('p:shell').getAttribute('aria-selected')).toBe('true');
      expect(crumb()).toBe('Tools › Shell');
    });

    it('selects a page with a click', async () => {
      click('p:network');
      await settle();

      expect(host.page()).toBe('network');
      expect(crumb()).toBe('General › Network');
    });

    it('closes, opens and enters a group with Left and Right', async () => {
      node('g:tools').focus();
      await settle();

      expect(await move('ArrowLeft')).toBe('g:tools');
      expect(host.collapsed()).toEqual(['tools']);
      expect(keys()).toEqual(['g:tools', 'g:general', 'p:network']);
      expect(await move('ArrowLeft')).toBe('g:tools');
      expect(host.collapsed()).toEqual(['tools']);

      expect(await move('ArrowRight')).toBe('g:tools');
      expect(host.collapsed()).toEqual([]);
      expect(await move('ArrowRight')).toBe('p:git');
      expect(await move('ArrowRight')).toBe('p:git');
      expect(await move('ArrowLeft')).toBe('g:tools');
    });

    it('leaves other keys and modified keys alone', async () => {
      node('p:git').focus();

      expect((await press(node('p:git'), 'a')).defaultPrevented).toBe(false);
      expect((await press(node('p:git'), 'ArrowDown', { altKey: true })).defaultPrevented).toBe(
        false,
      );
      expect(document.activeElement).toBe(node('p:git'));
    });
  });

  describe('collapsed model', () => {
    it('closes the groups the host names', async () => {
      host.collapsed.set(['general']);
      await settle();

      expect(keys()).toEqual(['g:tools', 'p:git', 'p:shell', 'g:general']);
      expect(node('g:general').getAttribute('aria-expanded')).toBe('false');
    });

    it('reports toggles by click, keeping the other ids', async () => {
      host.collapsed.set(['unknown']);
      await settle();

      click('g:general');
      await settle();
      expect(host.collapsed()).toEqual(['unknown', 'general']);
      expect(node('p:network')).toBeNull();
      expect(node('p:git').getAttribute('aria-selected')).toBe('true');
      expect(node('g:general').getAttribute('aria-selected')).toBe('false');

      click('g:general');
      await settle();
      expect(host.collapsed()).toEqual(['unknown']);
    });

    it('keeps one tab stop when the group of the current page is closed', async () => {
      host.page.set('network');
      host.collapsed.set(['general']);
      await settle();

      expect(tabStops()).toEqual(['g:tools']);
    });

    it.each(['Enter', ' '])('toggles a group with "%s", keeping the page', async (key) => {
      node('g:tools').focus();
      await press(node('g:tools'), key);
      expect(host.collapsed()).toEqual(['tools']);
      expect(node('g:tools').getAttribute('aria-expanded')).toBe('false');
      expect(host.page()).toBe('');

      await press(node('g:tools'), key);
      expect(host.collapsed()).toEqual([]);
      expect(node('p:git').getAttribute('aria-selected')).toBe('true');
    });

    it('reports the toggle icon of a group', async () => {
      node('g:tools').querySelector<HTMLElement>('.hx-tree-node-toggle')!.click();
      await settle();

      expect(host.collapsed()).toEqual(['tools']);
    });
  });

  describe('search', () => {
    it('filters the tree by items and opens every group without changing the model', async () => {
      host.collapsed.set(['tools', 'general']);
      await settle();

      await type('git version');

      expect(keys()).toEqual(['g:tools', 'p:git']);
      expect(node('g:tools').getAttribute('aria-expanded')).toBe('true');
      expect(tabStops()).toEqual(['p:git']);
      expect(host.collapsed()).toEqual(['tools', 'general']);

      await type('');
      expect(keys()).toEqual(['g:tools', 'g:general']);
    });

    it('keeps the current page selected on a Ctrl+click on it', async () => {
      node('p:git')
        .querySelector('.hx-tree-node-content')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
      await settle();

      expect(node('p:git').getAttribute('aria-selected')).toBe('true');
      expect(host.page()).toBe('');
    });

    it('does not change the model by a click on a group while searching', async () => {
      host.collapsed.set(['general']);
      await type('network');

      click('g:general');
      await settle();

      expect(host.collapsed()).toEqual(['general']);
      expect(keys()).toEqual(['g:general', 'p:network']);
    });

    it('cannot close a group with Left while searching', async () => {
      await type('network');
      node('g:general').focus();
      await press(node('g:general'), 'ArrowLeft');

      expect(host.collapsed()).toEqual([]);
      expect(keys()).toEqual(['g:general', 'p:network']);
    });

    it('says when nothing matches and keeps the current page', async () => {
      expect(status()).toBe('');

      await type('zzz');

      expect(status()).toBe('No settings match.');
      expect(root.querySelector('[role="tree"]')).toBeNull();
      expect(crumb()).toBe('Tools › Git');
    });

    it.each([
      ['windows', { ctrlKey: true }, { metaKey: true }],
      ['macos', { metaKey: true }, { ctrlKey: true }],
    ])('on %s is focused by %o + F, not by %o + F', async (platform, modifier, other) => {
      // The shortcut is resolved when the view is created.
      document.documentElement.setAttribute('data-platform', platform);
      root.remove();
      await create();
      node('p:git').focus();

      await press(node('p:git'), 'f', other);
      expect(document.activeElement).toBe(node('p:git'));
      const event = await press(node('p:git'), 'f', modifier);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(search());
      document.documentElement.removeAttribute('data-platform');
    });

    it('leaves a plain F and Ctrl+Shift+F to others', async () => {
      node('p:git').focus();

      await press(node('p:git'), 'f');
      await press(node('p:git'), 'F', { ctrlKey: true, shiftKey: true });

      expect(document.activeElement).toBe(node('p:git'));
    });

    it('is cleared by Escape, which goes on only while the search is empty', async () => {
      const outside = vi.fn<() => void>();
      root.addEventListener('keydown', outside);
      await type('network');

      await press(search(), 'Escape');

      expect(search().value).toBe('');
      expect(keys()).toHaveLength(5);
      expect(outside).not.toHaveBeenCalled();

      await press(search(), 'Escape');
      expect(outside).toHaveBeenCalledTimes(1);
    });
  });

  describe('page', () => {
    it('stands beside the list by default', () => {
      expect(root.querySelector<HTMLElement>('.hx-settings-nav')!.hidden).toBe(false);
      expect(root.querySelector('.hx-settings-main')).not.toBeNull();
      expect(root.querySelector('.hx-settings-view-narrow')).toBeNull();
    });

    it('opens the page the host sets', async () => {
      host.page.set('network');
      await settle();

      expect(node('p:network').getAttribute('aria-selected')).toBe('true');
      expect(crumb()).toBe('General › Network');
      expect(tabStops()).toEqual(['p:network']);
    });

    it('resolves a retired id without overwriting the model', async () => {
      TestBed.inject(HxSettingsRegistry).retire('proxy', 'network');
      host.page.set('proxy');
      await settle();

      expect(crumb()).toBe('General › Network');
      expect(host.page()).toBe('proxy');
      expect(node('p:network').getAttribute('aria-selected')).toBe('true');
    });

    it('shows each section with its heading, description and items', () => {
      const [repo, plain] = root.querySelectorAll('section');
      const heading = repo.querySelector('h2')!;

      expect(heading.textContent).toBe('Repository');
      expect(repo.getAttribute('aria-labelledby')).toBe(heading.id);
      expect(repo.textContent).toContain('Where the code lives');
      expect(repo.textContent).toContain('Git version');
      expect(repo.textContent).toContain('1.0.0');
      expect(plain.querySelector('h2')).toBeNull();
      expect(plain.hasAttribute('aria-labelledby')).toBe(false);
      expect(plain.querySelector('label')!.textContent?.trim()).toBe('Fetch');
      expect(plain.querySelector('button')!.textContent?.trim()).toBe('Go');
    });

    it('follows a readonly value', async () => {
      version.set('2.0.0');
      await settle();

      expect(root.querySelector('section')!.textContent).toContain('2.0.0');
    });

    it('widens a wide page only', async () => {
      const wide = () => root.querySelector('.hx-settings-page-wide');
      expect(wide()).toBeNull();

      host.page.set('shell');
      await settle();

      expect(wide()).not.toBeNull();
    });
  });

  it('renders the items through the content slot', async () => {
    const slot = TestBed.createComponent(SlotHost);
    await slot.whenStable();

    const items = (slot.nativeElement as HTMLElement).querySelectorAll('section b');

    expect([...items].map((b) => b.textContent)).toEqual(['custom ver', 'custom fetch']);
  });

  it('focuses the item with an error after a refused save, also with the content slot', async () => {
    @Component({
      imports: [HxSettingsView, HxSettingItemTemplate],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<hx-settings-view page="form">
        <ng-template hxSettingItem let-item><input [name]="item.id" /></ng-template>
      </hx-settings-view>`,
    })
    class FormSlotHost {}
    const refused = signal<string | undefined>(undefined);
    const item = (id: string, error?: () => string | undefined): HxSettingItem => ({
      id,
      kind: 'text',
      label: id,
      get: () => '',
      set() {},
      error,
    });
    TestBed.inject(HxSettingsRegistry).registerPage(
      page('form', HX_SETTINGS_GROUP_GENERAL, 'Form', {
        sections: () => [
          {
            id: 'f',
            form: {
              dirty: () => true,
              save: () => {
                refused.set('taken');
                throw new Error('refused');
              },
            },
            items: [item('host'), item('port', refused)],
          },
        ],
      }),
    );
    const slot = TestBed.createComponent(FormSlotHost);
    const element = slot.nativeElement as HTMLElement;
    document.body.appendChild(element);
    await slot.whenStable();

    element.querySelector<HTMLButtonElement>('.hx-settings-save')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await slot.whenStable();

    expect(document.activeElement).toBe(element.querySelector('input[name="port"]'));
    element.remove();
  });

  it('shows only the search while no page is registered', async () => {
    root.remove();
    TestBed.resetTestingModule();
    await create();

    expect(search()).not.toBeNull();
    expect(root.querySelector('[role="tree"]')).toBeNull();
    expect(root.querySelector('h1')).toBeNull();
    expect(status()).toBe('');
  });
});

describe('HxSettingsView narrow', () => {
  @Component({
    imports: [HxSettingsView],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<hx-settings-view [narrow]="narrow()" [(page)]="page" />',
  })
  class NarrowHost {
    readonly narrow = signal(true);
    readonly page = signal('');
  }

  let fixture: ComponentFixture<NarrowHost>;
  let host: NarrowHost;
  let root: HTMLElement;

  const settle = () => fixture.whenStable();
  const nav = () => root.querySelector<HTMLElement>('.hx-settings-nav')!;
  const main = () => root.querySelector('.hx-settings-main');
  const rows = () => [...root.querySelectorAll<HTMLButtonElement>('.hx-grouped-row')];
  const titles = () => rows().map((r) => r.textContent!.trim());
  const row = (title: string) => rows().find((r) => r.textContent!.trim() === title)!;
  const tap = async (title: string) => {
    row(title).click();
    await settle();
  };
  const groups = () =>
    [...root.querySelectorAll('.hx-grouped-group')].map((group) => {
      const header = group.getAttribute('aria-labelledby');
      return header ? document.getElementById(header)!.textContent!.trim() : group.ariaLabel;
    });
  const crumb = () => root.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim();
  const view = () => root.querySelector('hx-settings-view')!;

  /** `list`, `page` or `both`: what the user sees. */
  const shown = () => {
    if (nav().hidden) return main() ? 'page' : 'nothing';
    return main() ? 'both' : 'list';
  };

  async function back() {
    host.page.set('');
    await settle();
  }

  beforeEach(async () => {
    register();
    fixture = TestBed.createComponent(NarrowHost);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  });

  afterEach(() => root.remove());

  it('shows the groups as a grouped list, without a tree, while page is empty', () => {
    expect(shown()).toBe('list');
    expect(view().classList).toContain('hx-settings-view-narrow');
    expect(root.querySelector('hx-settings-section')).toBeNull();
    expect(root.querySelector('[role="tree"]')).toBeNull();
    expect(root.querySelector('hx-grouped-list')!.getAttribute('aria-label')).toBe('Settings');
    expect(groups()).toEqual(['Tools', 'General']);
    expect(titles()).toEqual(['Git', 'Shell', 'Network']);
    expect(rows().every((r) => r.classList.contains('hx-grouped-row-chevron'))).toBe(true);
    expect(rows().filter((r) => r.hasAttribute('aria-current'))).toHaveLength(0);
  });

  it('is one tab stop whose rows are reached with the arrow keys', async () => {
    expect(rows().map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    row('Git').focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true });
    // the CDK key manager reads `keyCode`, which jsdom does not derive from `key`
    Object.defineProperty(event, 'keyCode', { get: () => 40 });
    row('Git').dispatchEvent(event);
    await settle();

    expect(document.activeElement).toBe(row('Shell'));
  });

  it.each([
    ['git', 'Git', 'Tools › Git'],
    ['shell', 'Shell', 'Tools › Shell'],
  ])(
    'shows the page "%s" alone after a tap, and the list after the way back',
    async (id, name, title) => {
      await tap(name);

      expect(host.page()).toBe(id);
      expect(shown()).toBe('page');
      expect(crumb()).toBe(title);

      await back();
      expect(shown()).toBe('list');

      // the same page again
      await tap(name);
      expect(shown()).toBe('page');
    },
  );

  it('opens a match of the search with its rows highlighted, and keeps the search', async () => {
    const search = () => root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search().value = 'git version';
    search().dispatchEvent(new Event('input'));
    await settle();
    expect(shown()).toBe('list');
    expect(titles()).toEqual(['Git']);
    expect(groups()).toEqual(['Search results']);

    await tap('Git');

    expect(shown()).toBe('page');
    expect(root.querySelector('.hx-settings-hit label')!.textContent?.trim()).toBe('Git version');

    await back();
    expect(search().value).toBe('git version');
    expect(titles()).toEqual(['Git']);
  });

  it('leaves Ctrl+F to the browser while the page is shown', async () => {
    const press = () => {
      const event = new KeyboardEvent('keydown', {
        key: 'f',
        ctrlKey: true,
        metaKey: false,
        bubbles: true,
        cancelable: true,
      });
      view().dispatchEvent(event);
      return event.defaultPrevented;
    };
    document.documentElement.setAttribute('data-platform', 'linux');
    root.remove();
    fixture = TestBed.createComponent(NarrowHost);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();

    expect(press()).toBe(true);
    await tap('Git');
    expect(press()).toBe(false);
    document.documentElement.removeAttribute('data-platform');
  });

  it('shows both columns when narrow is turned off', async () => {
    host.narrow.set(false);
    await settle();

    expect(shown()).toBe('both');
    expect(root.querySelector('hx-grouped-list')).toBeNull();
    expect(root.querySelector('[data-key="p:git"]')!.getAttribute('aria-selected')).toBe('true');

    host.page.set('shell');
    await settle();
    expect(shown()).toBe('both');
    host.narrow.set(true);
    await settle();
    expect(shown()).toBe('page');
  });
});

/** The texts a screen reader reads as the description of `element`. */
function describedText(element: Element): string {
  return (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ');
}

describe('HxSettingsView rows', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;
  let errors: unknown[];
  const off = signal(false);

  const settle = () => fixture.whenStable();
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const input = () => $<HTMLInputElement>('.hx-settings-item input');
  const disabled = () => off();

  async function show(...sections: HxSettingsSection[]): Promise<void> {
    TestBed.inject(HxSettingsRegistry).registerPage(
      page('rows', HX_SETTINGS_GROUP_GENERAL, 'Rows', { sections: () => sections }),
    );
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  }

  const showItem = (item: HxSettingItem) => show({ id: 'one', items: [item] });

  /** A value item over a signal, with a spy for `set`. */
  function value<T>(initial: T) {
    const state = signal(initial);
    const set = vi.fn<(next: T) => void>((next) => state.set(next));
    return { state, set, item: { id: 'v', label: 'Value', get: state, set, disabled } };
  }

  async function fire(target: HTMLInputElement, text: string, type: string) {
    target.value = text;
    target.dispatchEvent(new Event(type, { bubbles: true }));
    await settle();
  }

  async function choose(label: string) {
    $('.hx-select-trigger').click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('.hx-select-option')]
      .find((o) => o.textContent?.trim() === label)!
      .click();
    await settle();
  }

  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ];

  beforeEach(() => {
    // jsdom has none; the listbox of `hx-select` calls it
    Element.prototype.scrollIntoView = () => {};
    off.set(false);
    errors = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
      ],
    });
  });

  afterEach(() => root.remove());

  it('names the control by the label and describes it by the description', async () => {
    const { item } = value(false);
    await showItem({ ...item, kind: 'toggle', description: 'Wraps long lines' });

    const label = $<HTMLLabelElement>('.hx-settings-item label');
    expect(label.textContent?.trim()).toBe('Value');
    expect(label.htmlFor).toBe(input().id);
    const hint = document.getElementById(input().getAttribute('aria-describedby')!)!;
    expect(hint.textContent?.trim()).toBe('Wraps long lines');
  });

  it('toggle: shows the value, calls set and can be disabled', async () => {
    const { state, set, item } = value(true);
    await showItem({ ...item, kind: 'toggle' });
    expect(input().getAttribute('role')).toBe('switch');
    expect(input().checked).toBe(true);

    input().click();
    await settle();
    expect(set).toHaveBeenCalledExactlyOnceWith(false);

    state.set(true);
    await settle();
    expect(input().checked).toBe(true);

    off.set(true);
    await settle();
    expect(input().disabled).toBe(true);
  });

  it('toggle: goes back when set fails, and reports the error', async () => {
    const error = new Error('read only');
    await showItem({
      id: 'v',
      kind: 'toggle',
      label: 'Value',
      get: () => false,
      set: () => Promise.reject(error),
    });

    input().click();
    await settle();

    expect(input().checked).toBe(false);
    expect(errors).toEqual([error]);
    expect(root.querySelector('hx-message')).toBeNull();
  });

  it('select: shows the value, calls set and can be disabled', async () => {
    const { state, set, item } = value('a');
    await showItem({ ...item, kind: 'select', options });
    const trigger = () => $<HTMLButtonElement>('.hx-select-trigger');
    expect(trigger().textContent?.trim()).toBe('Alpha');
    expect($<HTMLLabelElement>('.hx-settings-item label').htmlFor).toBe(trigger().id);

    await choose('Beta');
    expect(set).toHaveBeenCalledExactlyOnceWith('b');

    state.set('a');
    await settle();
    expect(trigger().textContent?.trim()).toBe('Alpha');

    off.set(true);
    await settle();
    expect(trigger().disabled).toBe(true);
  });

  it('select: goes back to the value when set does not take the choice', async () => {
    const set = vi.fn<(next: string) => void>();
    await showItem({ id: 'v', kind: 'select', label: 'Value', options, get: () => 'a', set });

    await choose('Beta');

    expect(set).toHaveBeenCalledExactlyOnceWith('b');
    expect($('.hx-select-trigger').textContent?.trim()).toBe('Alpha');
  });

  it('segmented: shows the value, calls set and can be disabled', async () => {
    const { set, item } = value('a');
    await showItem({ ...item, kind: 'segmented', options });
    const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('hx-select-button button')];
    const pressed = () => buttons().map((b) => b.getAttribute('aria-pressed'));
    expect($('hx-select-button').getAttribute('aria-label')).toBe('Value');
    expect(pressed()).toEqual(['true', 'false']);

    buttons()[0].click();
    await settle();
    expect(set).not.toHaveBeenCalled();

    buttons()[1].click();
    await settle();
    expect(set).toHaveBeenCalledExactlyOnceWith('b');
    expect(pressed()).toEqual(['false', 'true']);

    off.set(true);
    await settle();
    expect(buttons().every((b) => b.disabled)).toBe(true);
  });

  it('text: saves on change, not per input event, and can be disabled', async () => {
    const { state, set, item } = value('main');
    await showItem({ ...item, kind: 'text', placeholder: 'Branch' });
    expect(input().value).toBe('main');
    expect(input().placeholder).toBe('Branch');
    expect(input().classList).toContain('hx-input-sm');

    await fire(input(), 'd', 'input');
    await fire(input(), 'dev', 'input');
    expect(set).not.toHaveBeenCalled();

    await fire(input(), 'dev', 'change');
    expect(set).toHaveBeenCalledExactlyOnceWith('dev');

    state.set('next');
    await settle();
    expect(input().value).toBe('next');

    off.set(true);
    await settle();
    expect(input().disabled).toBe(true);
  });

  it('number: shows the value, calls set within the limits and can be disabled', async () => {
    const { state, set, item } = value(4);
    await showItem({ ...item, kind: 'number', min: 2, max: 8, step: 2 });
    expect(input().value).toBe('4');
    expect(input().getAttribute('aria-valuemin')).toBe('2');
    expect(input().getAttribute('aria-valuemax')).toBe('8');

    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true }));
    await settle();
    expect(set).toHaveBeenCalledExactlyOnceWith(6);

    await fire(input(), '', 'input');
    expect(set).toHaveBeenCalledTimes(1);

    state.set(8);
    input().dispatchEvent(new Event('blur'));
    await settle();
    expect(input().value).toBe('8');

    off.set(true);
    await settle();
    expect(input().disabled).toBe(true);
  });

  it('action: runs on a click and can be disabled', async () => {
    const run = vi.fn<() => void>();
    await showItem({
      id: 'a',
      kind: 'action',
      label: 'Cache',
      buttonLabel: 'Clear',
      severity: 'danger',
      run,
      disabled,
    });
    const button = $<HTMLButtonElement>('.hx-settings-item button');
    expect(button.textContent?.trim()).toBe('Clear');
    expect(button.classList).toContain('hx-button-danger');

    button.click();
    await settle();
    expect(run).toHaveBeenCalledTimes(1);

    off.set(true);
    await settle();
    expect(button.disabled).toBe(true);
  });

  it('action: reports a failed run', async () => {
    const error = new Error('busy');
    await showItem({
      id: 'a',
      kind: 'action',
      label: 'Cache',
      buttonLabel: 'Clear',
      run: () => Promise.reject(error),
    });

    $('.hx-settings-item button').click();
    await settle();

    expect(errors).toEqual([error]);
  });

  it('readonly: shows the value and its source', async () => {
    const path = signal('a.json');
    await showItem({
      id: 'r',
      kind: 'readonly',
      label: 'Port',
      value: () => '8080',
      source: path,
    });

    expect($('.hx-settings-value').textContent).toBe('8080');
    expect($('.hx-settings-source').textContent).toBe('a.json');
  });

  it('custom: renders the template with the item as context', async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<ng-template let-item><b>own {{ item.id }}</b></ng-template>',
    })
    class Templates {
      readonly template = viewChild.required<TemplateRef<unknown>>(TemplateRef);
    }
    const templates = TestBed.createComponent(Templates);
    await templates.whenStable();

    await showItem({
      id: 'keys',
      kind: 'custom',
      label: 'Keys',
      keywords: [],
      template: templates.componentInstance.template(),
    });

    expect($('.hx-settings-item b').textContent).toBe('own keys');
  });

  describe('form section', () => {
    const dirty = signal(false);
    const save = vi.fn<() => void | Promise<void>>();
    const set = vi.fn<(next: string) => void>();
    const saveButton = () => $<HTMLButtonElement>('.hx-settings-save');
    const message = () => root.querySelector('hx-message');

    beforeEach(async () => {
      dirty.set(false);
      save.mockReset();
      set.mockReset().mockImplementation(() => dirty.set(true));
      await show({
        id: 'form',
        form: { dirty, save },
        items: [{ id: 'host', kind: 'text', label: 'Host', get: () => 'localhost', set }],
      });
    });

    it('stages with set and saves with a button that is enabled once dirty', async () => {
      expect(saveButton().disabled).toBe(true);

      await fire(input(), 'localhost', 'change');
      expect(saveButton().disabled).toBe(false);
      expect(save).not.toHaveBeenCalled();

      saveButton().click();
      await settle();
      expect(save).toHaveBeenCalledTimes(1);
      expect(message()).toBeNull();
    });

    it.each([
      [
        'throws',
        () => {
          throw new Error('port in use');
        },
      ],
      ['rejects', () => Promise.reject(new Error('port in use'))],
    ])('shows the error when save %s, until a save succeeds', async (_, failing) => {
      dirty.set(true);
      save.mockImplementationOnce(failing);
      await settle();

      saveButton().click();
      await settle();
      expect(message()!.textContent?.trim()).toBe('port in use');
      expect(message()!.classList).toContain('hx-message-error');
      expect(errors).toEqual([]);

      saveButton().click();
      await settle();
      expect(message()).toBeNull();
    });

    const rowError = () => $('.hx-settings-item .hx-field-error').textContent!.trim();

    it('shows the error of set at the row and keeps the typed text, until set succeeds', async () => {
      set.mockImplementationOnce(() => {
        throw 'no spaces';
      });

      await fire(input(), 'a b', 'change');
      expect(rowError()).toBe('no spaces');
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(describedText(input())).toContain('no spaces');
      expect(message()).toBeNull();
      expect(input().value).toBe('a b');

      await fire(input(), 'ab', 'change');
      expect(rowError()).toBe('');
      expect(input().hasAttribute('aria-invalid')).toBe(false);
    });

    it('keeps the error of set through a refused save, and drops it after a save', async () => {
      set.mockImplementationOnce(() => {
        throw new Error('no spaces');
      });
      dirty.set(true);
      save.mockImplementationOnce(() => Promise.reject(new Error('offline')));
      await fire(input(), 'a b', 'change');

      saveButton().click();
      await settle();
      expect(rowError()).toBe('no spaces');
      expect(message()!.textContent?.trim()).toBe('offline');

      saveButton().click();
      await settle();
      expect(rowError()).toBe('');
      expect(message()).toBeNull();
    });

    it('keeps what set throws while a save runs', async () => {
      let done!: () => void;
      save.mockImplementation(() => new Promise<void>((resolve) => (done = resolve)));
      dirty.set(true);
      await settle();
      saveButton().click();
      set.mockImplementationOnce(() => {
        throw new Error('no spaces');
      });
      await fire(input(), 'a b', 'change');

      done();
      await new Promise((resolve) => setTimeout(resolve));
      await settle();

      expect(rowError()).toBe('no spaces');
    });

    it('does not save twice while a save runs', async () => {
      let done!: () => void;
      save.mockImplementation(() => new Promise<void>((resolve) => (done = resolve)));
      dirty.set(true);
      await settle();

      saveButton().click();
      saveButton().click();
      await settle();

      expect(save).toHaveBeenCalledTimes(1);
      expect(saveButton().getAttribute('aria-busy')).toBe('true');
      done();
      // the save goes on after the promise: let it, then render
      await new Promise((resolve) => setTimeout(resolve));
      await settle();
      expect(saveButton().hasAttribute('aria-busy')).toBe(false);
    });
  });

  it('has no Save button without a form', async () => {
    await showItem({ ...value('x').item, kind: 'text' });

    expect(root.querySelector('.hx-settings-save')).toBeNull();
  });

  describe('focus after a refused save', () => {
    const errorOfPort = signal<string | undefined>(undefined);
    const errorOfName = signal<string | undefined>(undefined);
    const locked = signal(false);
    const save = vi.fn<() => Promise<void>>();
    const inputs = () => [...root.querySelectorAll<HTMLInputElement>('.hx-settings-item input')];
    const saveButton = () => $<HTMLButtonElement>('.hx-settings-save');
    const text = (id: string, error?: () => string | undefined): HxSettingItem => ({
      id,
      kind: 'text',
      label: id,
      get: () => id,
      set() {},
      disabled: () => id === 'port' && locked(),
      error,
    });

    async function refuse(refused: () => void): Promise<void> {
      save.mockImplementationOnce(async () => {
        refused();
        throw new Error('refused');
      });
      saveButton().focus();
      saveButton().click();
      await settle();
    }

    beforeEach(async () => {
      errorOfPort.set(undefined);
      errorOfName.set(undefined);
      locked.set(false);
      save.mockReset();
      await show({
        id: 'form',
        form: { dirty: () => true, save },
        items: [text('host'), text('port', errorOfPort), text('name', errorOfName)],
      });
    });

    it('goes to the first row with an error', async () => {
      await refuse(() => {
        errorOfPort.set('taken');
        errorOfName.set('too long');
      });

      expect(document.activeElement).toBe(inputs()[1]);
    });

    it('goes to the row itself when its control is disabled', async () => {
      await refuse(() => {
        locked.set(true);
        errorOfPort.set('taken');
      });

      expect(document.activeElement).toBe(inputs()[1].closest('.hx-settings-item'));
    });

    it('stays when no row has an error', async () => {
      await refuse(() => {});

      expect(inputs()).not.toContain(document.activeElement);
    });

    it('stays when the error comes without a save', async () => {
      saveButton().focus();
      errorOfPort.set('taken');
      await settle();

      expect(document.activeElement).toBe(saveButton());
    });
  });

  describe('errors and reasons', () => {
    const problem = signal<string | undefined>(undefined);
    const reason = () => 'Needs the role Owner';
    const ref = () => $('.hx-settings-item .hx-settings-reason');

    async function ownTemplate(): Promise<TemplateRef<unknown>> {
      @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: '<ng-template><button type="button">Own</button></ng-template>',
      })
      class Templates {
        readonly template = viewChild.required<TemplateRef<unknown>>(TemplateRef);
      }
      const templates = TestBed.createComponent(Templates);
      await templates.whenStable();
      return templates.componentInstance.template();
    }

    /** One item of each kind with a control, and the element a screen reader is on. */
    const kinds: [string, string, () => Promise<HxSettingItem>][] = [
      ['toggle', '.hx-settings-item input', async () => ({ ...value(false).item, kind: 'toggle' })],
      [
        'select',
        '.hx-settings-item .hx-select-trigger',
        async () => ({ ...value('a').item, kind: 'select', options }),
      ],
      [
        'segmented',
        '.hx-settings-item hx-select-button button',
        async () => ({ ...value('a').item, kind: 'segmented', options }),
      ],
      ['text', '.hx-settings-item input', async () => ({ ...value('a').item, kind: 'text' })],
      ['number', '.hx-settings-item input', async () => ({ ...value(1).item, kind: 'number' })],
      [
        'action',
        '.hx-settings-item button',
        async () => ({ id: 'a', kind: 'action', label: 'Run', buttonLabel: 'Go', run() {} }),
      ],
      [
        'readonly',
        '.hx-settings-readonly',
        async () => ({ id: 'r', kind: 'readonly', label: 'Port', value: () => '80' }),
      ],
      [
        'shortcut',
        '.hx-shortcut-recorder-button',
        async () => ({ id: 's', kind: 'shortcut', label: 'Open', commandId: 'open' }),
      ],
      [
        'custom',
        '.hx-settings-custom',
        async () => ({
          id: 'c',
          kind: 'custom',
          label: 'Own',
          keywords: [],
          template: await ownTemplate(),
        }),
      ],
    ];

    beforeEach(() => problem.set(undefined));

    it.each(kinds)('%s: shows the error and ties it to the control', async (_, control, make) => {
      await showItem({ ...(await make()), error: problem });
      expect($('.hx-settings-item .hx-field-error').textContent!.trim()).toBe('');

      problem.set('Refused by the server');
      await settle();
      expect($('.hx-settings-item .hx-field-error').textContent!.trim()).toBe(
        'Refused by the server',
      );
      expect(describedText($(control))).toContain('Refused by the server');

      problem.set(undefined);
      await settle();
      expect($('.hx-settings-item .hx-field-error').textContent!.trim()).toBe('');
      expect(describedText($(control))).not.toContain('Refused');
    });

    it.each(kinds)('%s: shows why it is disabled', async (_, control, make) => {
      await showItem({ ...(await make()), disabled, disabledReason: reason });
      expect(ref()).toBeNull();

      off.set(true);
      await settle();
      expect(ref().textContent!.trim()).toBe('Needs the role Owner');
      expect(describedText($(control))).toContain('Needs the role Owner');

      off.set(false);
      await settle();
      expect(ref()).toBeNull();
      expect(describedText($(control))).not.toContain('Owner');
    });

    it('keeps the description of a row that has an error and a reason', async () => {
      off.set(true);
      problem.set('Too long');
      await showItem({
        ...value('a').item,
        kind: 'text',
        description: 'Shown to others',
        disabled,
        disabledReason: reason,
        error: problem,
      });

      for (const part of ['Shown to others', 'Too long', 'Needs the role Owner']) {
        expect(describedText(input())).toContain(part);
      }
    });

    it('leaves a row without the new fields as before', async () => {
      off.set(true);
      await show({
        id: 'plain',
        items: [
          { ...value('a').item, kind: 'text', disabled },
          { id: 'a', kind: 'action', label: 'Run', buttonLabel: 'Go', run() {}, disabled },
          { id: 'r', kind: 'readonly', label: 'Port', value: () => '80' },
        ],
      });

      const button = $('.hx-settings-item button');
      expect(input().hasAttribute('aria-describedby')).toBe(false);
      expect(input().hasAttribute('aria-invalid')).toBe(false);
      expect(button.hasAttribute('aria-describedby')).toBe(false);
      expect(button.getAttribute('aria-description')).toBe('Run');
      expect($('.hx-settings-readonly').hasAttribute('role')).toBe(false);
      expect(root.querySelector('.hx-settings-reason')).toBeNull();
      expect(root.querySelector('.hx-settings-item-invalid')).toBeNull();
    });
  });

  describe('search hits', () => {
    const hits = () =>
      [...root.querySelectorAll('.hx-settings-hit label')].map((l) => l.textContent?.trim());

    async function search(text: string) {
      await fire($<HTMLInputElement>('input[type="search"]'), text, 'input');
    }

    beforeEach(async () => {
      await show({
        id: 'text',
        title: 'Editor',
        items: [
          { ...value(true).item, id: 'wrap', kind: 'toggle', label: 'Word wrap' },
          {
            ...value(true).item,
            id: 'map',
            kind: 'toggle',
            label: 'Minimap',
            description: 'An overview of the file',
            keywords: ['preview'],
          },
        ],
      });
    });

    it.each([
      ['wrap', ['Word wrap']],
      ['OVERVIEW', ['Minimap']],
      ['preview', ['Minimap']],
      ['editor wrap', ['Word wrap']],
      ['rows', []],
      ['editor', []],
      ['zzz', []],
      ['  ', []],
    ])('marks the matching rows for "%s"', async (query, expected) => {
      await search(query);

      expect(hits()).toEqual(expected);
    });

    it('removes the marks with the search', async () => {
      await search('wrap');
      await search('');

      expect(hits()).toEqual([]);
    });
  });
});

describe('HxSettingsView shortcut rows', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;
  let shortcuts: HxShortcutRegistry;
  let errors: unknown[];
  const off = signal(false);

  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const row = (label: string) =>
    [...root.querySelectorAll<HTMLElement>('.hx-settings-item')].find((r) =>
      r.querySelector('label')?.textContent?.includes(label),
    )!;
  const caps = (label: string) =>
    [...row(label).querySelectorAll('.hx-kbd-key, kbd kbd')].map((k) => k.textContent?.trim());
  const resetButton = (label: string) =>
    [...row(label).querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === 'Reset',
    );
  const recorderButton = (label: string) =>
    row(label).querySelector<HTMLButtonElement>('.hx-shortcut-recorder-button')!;
  const conflict = (label: string) =>
    row(label).querySelector('[role="status"].hx-settings-conflict')?.textContent?.trim();

  async function record(label: string, init: KeyboardEventInit) {
    recorderButton(label).click();
    await settle();
    recorderButton(label).dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
    );
    await settle();
  }

  async function show(extra: Partial<HxShortcutSettingItem> = {}) {
    const commands = TestBed.inject(HxCommandRegistry);
    commands.register({ id: 'open', title: 'Open file', shortcut: 'Mod+O', run: () => {} });
    commands.register({ id: 'save', title: 'Save file', shortcut: 'Mod+S', run: () => {} });
    TestBed.inject(HxSettingsRegistry).registerPage(
      page('keys', HX_SETTINGS_GROUP_GENERAL, 'Keys', {
        sections: () => [
          {
            id: 'k',
            items: [
              {
                id: 'open',
                kind: 'shortcut',
                label: 'Open file',
                description: 'Opens a file',
                keywords: ['open'],
                commandId: 'open',
                disabled: () => off(),
                ...extra,
              },
              { id: 'save', kind: 'shortcut', label: 'Save file', commandId: 'save' },
              { id: 'ghost', kind: 'shortcut', label: 'Ghost', commandId: 'ghost' },
            ],
          },
        ],
      }),
    );
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  }

  beforeEach(() => {
    document.documentElement.setAttribute('data-platform', 'linux');
    off.set(false);
    errors = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
      ],
    });
    shortcuts = TestBed.inject(HxShortcutRegistry);
  });

  afterEach(() => {
    root.remove();
    document.documentElement.removeAttribute('data-platform');
  });

  it('shows the recorder with the key caps, the label and the description', async () => {
    await show();

    expect(row('Open file').textContent).toContain('Opens a file');
    expect(caps('Open file')).toEqual(['Ctrl', 'O']);
    expect(resetButton('Open file')).toBeUndefined();
  });

  it('records a binding, offers Reset and restores the default with it', async () => {
    await show();

    await record('Open file', { key: 'p', ctrlKey: true });

    expect(shortcuts.bindingOf('open')).toBe('Mod+P');
    expect(caps('Open file')).toEqual(['Ctrl', 'P']);
    expect(resetButton('Open file')).toBeDefined();

    resetButton('Open file')!.click();
    await settle();

    expect(shortcuts.bindingOf('open')).toBe('Mod+O');
    expect(caps('Open file')).toEqual(['Ctrl', 'O']);
    expect(resetButton('Open file')).toBeUndefined();
  });

  it('unbinds the command on clear and shows Not set with Reset', async () => {
    await show();

    row('Open file').querySelector<HTMLButtonElement>('.hx-shortcut-recorder-clear')!.click();
    await settle();

    expect(shortcuts.bindingOf('open')).toBe('');
    expect(row('Open file').textContent).toContain('Not set');
    expect(resetButton('Open file')).toBeDefined();
  });

  it('shows the conflict on both rows and removes it with the conflict', async () => {
    await show();

    await record('Open file', { key: 's', ctrlKey: true });

    expect(shortcuts.bindingOf('open')).toBe('Mod+S');
    expect(conflict('Open file')).toBe('Also used by Save file');
    expect(conflict('Save file')).toBe('Also used by Open file');

    resetButton('Open file')!.click();
    await settle();

    expect(conflict('Open file')).toBeUndefined();
    expect(conflict('Save file')).toBeUndefined();
  });

  it('disables recorder and reset with disabled()', async () => {
    shortcuts.overrides.set({ open: 'Mod+P' });
    await show();
    off.set(true);
    fixture.componentRef.changeDetectorRef.detectChanges();
    await settle();

    expect(recorderButton('Open file').disabled).toBe(true);
    expect(resetButton('Open file')!.disabled).toBe(true);
  });

  it('renders a disabled recorder for a command that is not registered', async () => {
    await show();

    expect(recorderButton('Ghost').disabled).toBe(true);
    expect(errors).toEqual([]);
  });

  it.each(['file opens', 'open', 'OPEN'])('finds the item by "%s"', async (query) => {
    await show();
    const field = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    field.value = query;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    expect(root.querySelectorAll('.hx-settings-hit').length).toBeGreaterThan(0);
  });
});
