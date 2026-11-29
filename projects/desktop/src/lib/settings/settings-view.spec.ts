import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { HxSettingsPage } from './settings-model';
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

    it.each([{ ctrlKey: true }, { metaKey: true }])('is focused by %o + F', async (modifier) => {
      node('p:git').focus();

      const event = await press(node('p:git'), 'f', modifier);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(search());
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
      expect(plain.textContent?.trim()).toBe('Fetch');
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
