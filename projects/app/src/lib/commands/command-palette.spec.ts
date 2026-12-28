import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxShortcutRegistry } from '../shortcuts/shortcut-registry';
import { HX_PALETTE_RECENT_LIMIT } from './palette-registry';
import { HxCommandPalette } from './command-palette';
import { type HxCommand, HxCommandRegistry } from './command-registry';
import { type HxPaletteMode, HxPaletteRegistry, provideHxCommandPalette } from './palette-registry';
import type { HxQuickPickItem } from '@gravionlabs/helix-ui';

@Component({
  imports: [HxCommandPalette],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<button id="opener">open</button><hx-command-palette />',
})
class Host {}

function command(id: string, extra: Partial<HxCommand> = {}): HxCommand {
  return { id, title: id, run: vi.fn<() => unknown>(), ...extra };
}

describe('HxCommandPalette', () => {
  let fixture: ComponentFixture<Host>;
  let commands: HxCommandRegistry;
  let palette: HxPaletteRegistry;

  const flush = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const field = () => document.querySelector<HTMLInputElement>('hx-quick-pick input');
  const labels = () =>
    [...document.querySelectorAll('hx-quick-pick [role="option"]')].map((e) =>
      e.textContent?.trim(),
    );
  const headings = () =>
    [...document.querySelectorAll('hx-quick-pick [role="group"]')].map((e) =>
      document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.textContent?.trim(),
    );
  const press = (key: string) =>
    field()?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  beforeEach(async () => {
    // jsdom has no layout, so the CDK would find nothing visible to focus
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    fixture = TestBed.createComponent(Host);
    commands = TestBed.inject(HxCommandRegistry);
    palette = TestBed.inject(HxPaletteRegistry);
    await flush();
  });

  afterEach(() => {
    palette.close();
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('shows nothing while closed', () => {
    expect(field()).toBeNull();
  });

  it('runs the command on Enter after closing the palette', async () => {
    let openWhenRun: boolean | undefined;
    commands.register(command('a', { run: () => (openWhenRun = palette.isOpen()) }));
    palette.open();
    await flush();
    press('Enter');
    await flush();

    expect(openWhenRun).toBe(false);
    expect(palette.isOpen()).toBe(false);
    expect(field()).toBeNull();
  });

  it('runs the command on a click', async () => {
    const run = vi.fn<() => unknown>();
    commands.register(command('a', { run }));
    palette.open();
    await flush();
    document.querySelector<HTMLElement>('hx-quick-pick [role="option"]')?.click();
    await flush();

    expect(run).toHaveBeenCalledOnce();
    expect(palette.isOpen()).toBe(false);
  });

  it('lists a command again after its condition becomes true and the palette is opened again', async () => {
    let allowed = false;
    commands.register(command('a', { enabled: () => allowed }));
    palette.open();
    await flush();
    expect(labels()).toEqual([]);

    palette.close();
    await flush();
    allowed = true;
    palette.open();
    await flush();

    expect(labels()).toEqual(['a']);
  });

  it('follows a signal condition', async () => {
    const on = signal(false);
    commands.register(command('a', { enabled: on }));
    palette.open();
    await flush();
    expect(labels()).toEqual([]);
    on.set(true);
    await flush();
    expect(labels()).toEqual(['a']);
  });

  it('narrows the list with the match highlighted', async () => {
    commands.register(command('open-file', { title: 'Open file' }));
    commands.register(command('close-tab', { title: 'Close tab' }));
    palette.open('opf');
    await flush();

    expect(labels()).toEqual(['Open file']);
    expect(document.querySelector('hx-quick-pick mark')).not.toBeNull();
  });

  it('puts ungrouped commands first, then groups in the order of first registration', async () => {
    commands.register(command('a', { group: 'View' }));
    commands.register(command('b', { group: 'File' }));
    commands.register(command('c'));
    commands.register(command('d', { group: 'View' }));
    palette.open();
    await flush();

    expect(labels()).toEqual(['c', 'a', 'd', 'b']);
    expect(headings()).toEqual(['View', 'File']);
  });

  it('focuses the empty field on open and starts with the given text', async () => {
    commands.register(command('release'));
    palette.open();
    await flush();
    expect(document.activeElement).toBe(field());
    expect(field()?.value).toBe('');

    palette.close();
    await flush();
    palette.open('rel');
    await flush();
    expect(field()?.value).toBe('rel');
  });

  it('closes on Escape, on a mask click and on close(), and returns the focus', async () => {
    const opener = document.getElementById('opener') as HTMLButtonElement;
    for (const close of [
      () => press('Escape'),
      () => document.querySelector<HTMLElement>('.hx-dialog-backdrop')?.click(),
      () => palette.close(),
    ]) {
      opener.focus();
      palette.open();
      await flush();
      expect(field()).not.toBeNull();
      close();
      await flush();
      expect(palette.isOpen()).toBe(false);
      expect(field()).toBeNull();
      expect(document.activeElement).toBe(opener);
    }
  });

  it('toggles', async () => {
    palette.toggle();
    expect(palette.isOpen()).toBe(true);
    palette.toggle();
    expect(palette.isOpen()).toBe(false);
  });

  it('names the dialog and sets the placeholder', async () => {
    palette.open();
    await flush();
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
      'Command palette',
    );
    expect(field()?.placeholder).toBe('Type a command');
  });

  describe('modes', () => {
    const item = (id: string): HxQuickPickItem => ({ id, label: id });
    const headings = (extra: Partial<HxPaletteMode> = {}): HxPaletteMode => ({
      id: 'headings',
      prefix: '#',
      label: 'headings',
      items: () => [item('intro'), item('outro')],
      run: vi.fn<(i: HxQuickPickItem) => void>(),
      ...extra,
    });

    it('lists the items of a mode for the text and runs the picked item', async () => {
      const seen: string[] = [];
      const mode = headings({
        items: (text) => {
          seen.push(text);
          return [item('intro'), item('other')];
        },
      });
      palette.registerMode(mode);
      palette.open('#intro');
      await flush();

      expect(seen).toContain('intro');
      expect(labels()).toEqual(['intro']);
      press('Enter');
      await flush();
      expect(mode.run).toHaveBeenCalledWith(expect.objectContaining({ id: 'intro' }), {
        mod: false,
      });
      expect(palette.isOpen()).toBe(false);
    });

    it('keeps the given order with filter false', async () => {
      palette.registerMode(
        headings({ filter: false, items: () => [item('b'), item('a'), item('c')] }),
      );
      palette.open('#zzz');
      await flush();
      expect(labels()).toEqual(['b', 'a', 'c']);
    });

    it('updates the items when a signal read in items changes', async () => {
      const source = signal([item('one')]);
      palette.registerMode(headings({ items: () => source() }));
      palette.open('#');
      await flush();
      expect(labels()).toEqual(['one']);
      source.set([item('one'), item('two')]);
      await flush();
      expect(labels()).toEqual(['one', 'two']);
    });

    it('lists the app mode for open() and the commands for open(">")', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideHxCommandPalette({ commandPrefix: '>' })],
      });
      fixture = TestBed.createComponent(Host);
      commands = TestBed.inject(HxCommandRegistry);
      palette = TestBed.inject(HxPaletteRegistry);
      commands.register(command('a-command'));
      palette.registerMode(headings({ id: 'notes', prefix: '', items: () => [item('a-note')] }));
      palette.open();
      await flush();
      expect(labels()).toEqual(['a-note']);
      palette.close();
      await flush();
      palette.open('>');
      await flush();
      expect(labels()).toEqual(['a-command']);
    });

    it('treats the prefix as text after the mode is removed', async () => {
      const remove = palette.registerMode(headings());
      remove();
      commands.register(command('#x'));
      palette.open('#x');
      await flush();
      expect(labels()).toEqual(['#x']);
    });

    it('uses the placeholder and empty message of the mode', async () => {
      palette.registerMode(
        headings({ placeholder: 'Find a heading', emptyMessage: 'No headings', items: () => [] }),
      );
      palette.open('#');
      await flush();
      expect(field()?.placeholder).toBe('Find a heading');
      expect(document.querySelector('.hx-quick-pick-empty')?.textContent?.trim()).toBe(
        'No headings',
      );
    });

    it('describes the field when the mode was registered before the palette opens', async () => {
      palette.registerMode(headings());
      await flush();
      palette.open();
      await flush();
      const hints = document.querySelector('.hx-command-palette-hints');
      expect(hints).not.toBeNull();
      expect(field()?.getAttribute('aria-describedby')).toBe(hints?.id);
    });

    it('shows the hints with an empty query and describes the field with them', async () => {
      palette.registerMode(headings());
      palette.open();
      await flush();
      const hints = document.querySelector('.hx-command-palette-hints');
      expect(hints?.textContent?.trim()).toBe('# headings');
      expect(field()?.getAttribute('aria-describedby')).toBe(hints?.id);

      palette.setQuery('x');
      await flush();
      expect(document.querySelector('.hx-command-palette-hints')).toBeNull();
      expect(field()?.getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('hints of a mode', () => {
    type Hints = NonNullable<HxPaletteMode['hints']>;
    const mode = (prefix: string, hints?: Hints): HxPaletteMode => ({
      id: prefix,
      prefix,
      label: prefix === '#' ? 'headings' : 'people',
      items: () => [],
      hints,
      run: () => undefined,
    });
    const box = () => document.querySelector('.hx-command-palette-hints');
    const shown = () =>
      [...document.querySelectorAll('.hx-command-palette-hint')].map((hint) => ({
        keys: [...hint.querySelectorAll('hx-kbd kbd')].map((k) => k.textContent?.trim()),
        label: hint.querySelector('.hx-command-palette-hint-label')?.textContent?.trim(),
      }));
    const describedBy = () => field()?.getAttribute('aria-describedby');
    const type = async (query: string) => {
      palette.setQuery(query);
      await flush();
    };

    it('shows them instead of the prefixes, with and without text, and describes the field', async () => {
      palette.registerMode(
        mode('#', (text) => [
          { keys: ['Enter'], label: text ? `open ${text}` : 'open' },
          { keys: ['Ctrl', 'Enter'], label: 'open in a new tab' },
        ]),
      );
      palette.open('#');
      await flush();

      expect(shown()).toEqual([
        { keys: ['Enter'], label: 'open' },
        { keys: ['Ctrl', 'Enter'], label: 'open in a new tab' },
      ]);
      expect(box()?.textContent).not.toContain('# headings');
      expect(describedBy()).toBe(box()?.id);

      await type('#intro');
      expect(shown()[0].label).toBe('open intro');
      expect(describedBy()).toBe(box()?.id);
    });

    it('follows a signal read in hints', async () => {
      const label = signal('open');
      palette.registerMode(mode('#', () => [{ keys: ['Enter'], label: label() }]));
      palette.open('#');
      await flush();

      label.set('insert');
      await flush();
      expect(shown()).toEqual([{ keys: ['Enter'], label: 'insert' }]);
    });

    it('shows those of the active mode, and the prefixes again after leaving it', async () => {
      palette.registerMode(mode('#', () => [{ keys: ['Enter'], label: 'go' }]));
      palette.registerMode(mode('@', () => [{ keys: ['Enter'], label: 'mention' }]));
      palette.open();
      await flush();
      expect(box()?.textContent?.trim()).toBe('# headings, @ people');
      expect(shown()).toEqual([]);

      await type('#');
      expect(shown().map((h) => h.label)).toEqual(['go']);
      await type('@');
      expect(shown().map((h) => h.label)).toEqual(['mention']);
      await type('');
      expect(shown()).toEqual([]);
      expect(box()?.textContent?.trim()).toBe('# headings, @ people');
      expect(describedBy()).toBe(box()?.id);
    });

    it('shows nothing and does not describe the field for an empty list', async () => {
      palette.registerMode(mode('#', (text) => (text ? [{ keys: ['Enter'], label: 'go' }] : [])));
      palette.open('#');
      await flush();
      expect(box()).toBeNull();
      expect(describedBy()).toBeNull();

      await type('#a');
      expect(describedBy()).toBe(box()?.id);
      await type('#');
      expect(box()).toBeNull();
      expect(describedBy()).toBeNull();
    });

    it('shows those of a mode without prefix in the empty field', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideHxCommandPalette({ commandPrefix: '>' })],
      });
      fixture = TestBed.createComponent(Host);
      palette = TestBed.inject(HxPaletteRegistry);
      palette.registerMode(mode('', () => [{ keys: ['Enter'], label: 'open' }]));
      palette.open();
      await flush();

      expect(shown().map((h) => h.label)).toEqual(['open']);
      expect(box()?.textContent).not.toContain('commands');
    });
  });

  describe('recently used', () => {
    const runFromPalette = async (label: string) => {
      palette.open();
      await flush();
      [...document.querySelectorAll<HTMLElement>('hx-quick-pick [role="option"]')]
        .find((e) => e.textContent?.trim() === label)
        ?.click();
      await flush();
    };
    const register = () => {
      for (const id of ['a', 'b', 'c', 'd']) commands.register(command(id, { group: 'G' }));
    };

    it('lists the commands run last first, without repeating them', async () => {
      register();
      await runFromPalette('b');
      await runFromPalette('a');
      palette.open();
      await flush();

      expect(palette.recent()).toEqual(['a', 'b']);
      expect(headings()).toEqual(['Recently used', 'G']);
      expect(labels()).toEqual(['a', 'b', 'c', 'd']);
    });

    it('keeps at most the limit without duplicates', async () => {
      for (let n = 0; n < 10; n++) commands.register(command(`c${n}`));
      for (let n = 0; n < 10; n++) await runFromPalette(`c${n}`);
      await runFromPalette('c5');

      expect(palette.recent()).toHaveLength(HX_PALETTE_RECENT_LIMIT);
      expect(palette.recent()[0]).toBe('c5');
      expect(new Set(palette.recent()).size).toBe(HX_PALETTE_RECENT_LIMIT);
    });

    it('does not list ids that are not registered or enabled, and keeps them', async () => {
      commands.register(command('a'));
      commands.register(command('off', { enabled: () => false }));
      palette.recent.set(['gone', 'off', 'a']);
      palette.open();
      await flush();

      expect(labels()).toEqual(['a']);
      expect(palette.recent()).toEqual(['gone', 'off', 'a']);
    });

    it('follows a recent list set from outside', async () => {
      register();
      palette.recent.set(['c', 'd']);
      palette.open();
      await flush();
      expect(labels()).toEqual(['c', 'd', 'a', 'b']);

      palette.recent.set(['b']);
      await flush();
      expect(labels()).toEqual(['b', 'a', 'c', 'd']);
    });

    it('is not changed by execute from elsewhere', () => {
      register();
      commands.execute('a');
      expect(palette.recent()).toEqual([]);
    });

    it('orders equal scores by recency with a query', async () => {
      commands.register(command('item one'));
      commands.register(command('item two'));
      palette.recent.set(['item two']);
      palette.open('item');
      await flush();

      expect(labels()).toEqual(['item two', 'item one']);
      expect(headings()).toEqual([]);
    });
  });

  describe('key caps', () => {
    const caps = (title: string) =>
      [...(rowOf(title)?.querySelectorAll('hx-kbd kbd') ?? [])].map((k) => k.textContent?.trim());
    const rowOf = (title: string) =>
      [...document.querySelectorAll<HTMLElement>('hx-quick-pick [role="option"]')].find((r) =>
        r.textContent?.includes(title),
      );
    const platform = (name: string) => document.documentElement.setAttribute('data-platform', name);

    afterEach(() => document.documentElement.removeAttribute('data-platform'));

    it('shows the caps of the binding per platform and none without one', async () => {
      platform('linux');
      commands.register(command('bound', { shortcut: 'Mod+K' }));
      commands.register(command('free'));
      palette.open();
      await flush();
      expect(caps('bound')).toEqual(['Ctrl', 'K']);
      expect(rowOf('free')?.querySelector('hx-kbd')).toBeNull();
    });

    it('shows the Apple symbols on macos', async () => {
      platform('macos');
      commands.register(command('bound', { shortcut: 'Mod+K' }));
      palette.open();
      await flush();
      expect(caps('bound')).toEqual(['⌘', 'K']);
    });

    it('follows an override while the palette is open', async () => {
      platform('linux');
      commands.register(command('bound', { shortcut: 'Mod+K' }));
      const shortcuts = TestBed.inject(HxShortcutRegistry);
      palette.open();
      await flush();

      shortcuts.assign('bound', 'Mod+J');
      await flush();
      expect(caps('bound')).toEqual(['Ctrl', 'J']);

      shortcuts.assign('bound', '');
      await flush();
      expect(rowOf('bound')?.querySelector('hx-kbd')).toBeNull();
    });
  });

  describe('search', () => {
    const open = async (query: string) => {
      palette.open(query);
      await flush();
    };
    const marks = () =>
      [...document.querySelectorAll('hx-quick-pick mark')].map((m) => m.textContent);

    it('finds the words of a query in any order', async () => {
      commands.register(command('t', { title: 'Close tab' }));
      await open('tab close');
      expect(labels()).toEqual(['Close tab']);
      expect(marks()).toEqual(['Close', 'tab']);
    });

    it('lists a match in a keyword or the group below the matches in a title', async () => {
      commands.register(command('k', { title: 'Terminate', keywords: ['exit', 'quit'] }));
      commands.register(command('g', { title: 'Reload', group: 'Quit and restart' }));
      commands.register(command('t', { title: 'Show quit dialog' }));
      await open('quit');

      expect(labels()).toEqual(['Show quit dialog', 'Terminate', 'Reload']);
      expect(marks()).toEqual(['quit']);
    });

    it('lists a scattered title match only when no keyword or group matches better', async () => {
      commands.register(command('s', { title: 'Toggle formatting toolbox' }));
      await open('git');
      expect(labels()).toEqual(['Toggle formatting toolbox']);

      commands.register(command('k', { title: 'Commit', keywords: ['git'] }));
      await flush();
      expect(labels()).toEqual(['Commit']);
    });

    it('does not search the keywords and the group of another mode', async () => {
      palette.registerMode({
        id: 'other',
        prefix: '#',
        label: 'other',
        items: () => [{ id: 'k', label: 'Alpha', group: 'quit' }],
        run: () => undefined,
      });
      commands.register(command('k', { title: 'Terminate', keywords: ['quit'] }));
      await open('#quit');
      expect(labels()).toEqual([]);
    });

    it('translates the empty message and the number of results', async () => {
      const host = TestBed.createComponent(HxCommandPalette);
      host.componentRef.setInput('emptyMessage', 'Nichts gefunden');
      host.componentRef.setInput('resultsLabel', (n: number) => `${n} Treffer`);
      fixture.destroy();
      fixture = host as unknown as ComponentFixture<Host>;
      commands.register(command('a'));
      await open('');
      const status = () => document.querySelector('hx-quick-pick [role="status"]')?.textContent;
      expect(status()).toBe('1 Treffer');

      palette.setQuery('zzz');
      await flush();
      expect(status()).toBe('Nichts gefunden');
    });

    it('names the commands mode with the given label', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideHxCommandPalette({ commandPrefix: '>', commandsLabel: 'Befehle' })],
      });
      fixture = TestBed.createComponent(Host);
      palette = TestBed.inject(HxPaletteRegistry);
      expect(palette.hints()).toEqual(['> Befehle']);
    });
  });

  describe('Mod', () => {
    const run = vi.fn<HxPaletteMode['run']>();
    const enter = (init: KeyboardEventInit) =>
      field()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }),
      );
    const click = (init: MouseEventInit) =>
      document
        .querySelector('hx-quick-pick [role="option"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));

    beforeEach(() => {
      run.mockReset();
      palette.registerMode({
        id: 'm',
        prefix: '#',
        label: 'm',
        items: () => [{ id: 'a', label: 'a' }],
        run,
      });
    });
    afterEach(() => document.documentElement.removeAttribute('data-platform'));

    it.each([
      ['linux', { ctrlKey: true }, true],
      ['linux', { metaKey: true }, false],
      ['linux', {}, false],
      ['macos', { metaKey: true }, true],
      ['macos', { ctrlKey: true }, false],
    ])('tells run on %s about Enter and a click with %o: %s', async (platform, keys, mod) => {
      document.documentElement.setAttribute('data-platform', platform);
      for (const pick of [enter, click]) {
        palette.open('#');
        await flush();
        pick(keys);
        await flush();
        expect(run).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), { mod });
      }
      expect(run).toHaveBeenCalledTimes(2);
    });
  });

  describe.each([0, 200])('a key right after typing, delay %i', (delay) => {
    let host: ComponentFixture<HxCommandPalette>;
    const run = vi.fn<(id: string) => void>();
    const keydown = (key: string, ctrlKey = false) =>
      field()?.dispatchEvent(
        new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true }),
      );
    /** No render between this and the next key. */
    const type = (text: string) => {
      const input = field()!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    beforeEach(async () => {
      run.mockReset();
      fixture.destroy();
      host = TestBed.createComponent(HxCommandPalette);
      host.componentRef.setInput('delay', delay);
      fixture = host as unknown as ComponentFixture<Host>;
      // the old list starts and ends with a command that the typed text does not find
      for (const title of ['alpha', 'beta one', 'beta two', 'gamma']) {
        commands.register(command(title, { run: () => run(title) }));
      }
      palette.open();
      await flush();
    });

    it('runs the first command for the typed text on Enter', () => {
      type('beta');
      keydown('Enter');
      expect(run).toHaveBeenCalledExactlyOnceWith('beta one');
    });

    it.each([
      ['ArrowDown', false, 'beta two'],
      ['ArrowUp', false, 'beta two'],
      ['PageDown', false, 'beta two'],
      ['PageUp', false, 'beta one'],
      ['Home', true, 'beta one'],
      ['End', true, 'beta two'],
    ])(
      'moves with %s (Ctrl: %s) in the list of the typed text, and Enter runs that row',
      (key, ctrl, expected) => {
        type('beta');
        keydown(key, ctrl);
        keydown('Enter');
        expect(run).toHaveBeenCalledExactlyOnceWith(expected);
      },
    );

    it('keeps the row an arrow chose over the next render', async () => {
      type('beta');
      keydown('ArrowDown');
      await flush();
      keydown('Enter');
      expect(run).toHaveBeenCalledExactlyOnceWith('beta two');
    });
  });

  describe('delay', () => {
    let host: ComponentFixture<HxCommandPalette>;
    const run = vi.fn<(id: string) => void>();
    const type = async (text: string) => {
      const input = field()!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    };
    const settle = async () => {
      await vi.advanceTimersByTimeAsync(0);
      host.detectChanges();
    };
    const wait = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      host.detectChanges();
    };
    const active = () =>
      document.querySelector('[role="option"][aria-selected="true"]')?.textContent?.trim();

    beforeEach(async () => {
      vi.useFakeTimers();
      run.mockReset();
      fixture.destroy();
      host = TestBed.createComponent(HxCommandPalette);
      host.componentRef.setInput('delay', 200);
      fixture = host as unknown as ComponentFixture<Host>;
      for (const title of ['alpha', 'beta one', 'beta two']) {
        commands.register(command(title, { run: () => run(title) }));
      }
      palette.open();
      await settle();
    });
    afterEach(() => vi.useRealTimers());

    it('shows the typed text at once and the new list after the last key', async () => {
      await type('b');
      expect(field()?.value).toBe('b');
      expect(labels()).toHaveLength(3);
      await wait(150);
      await type('be');
      await wait(150);
      expect(labels()).toHaveLength(3);
      await wait(50);
      expect(labels()).toEqual(['beta one', 'beta two']);
      expect(active()).toBe('beta one');
    });

    it('applies the typed text before Enter', async () => {
      await type('beta');
      press('Enter');
      await settle();
      expect(run).toHaveBeenCalledExactlyOnceWith('beta one');
    });

    it.each([
      ['ArrowDown', 'beta two'],
      ['ArrowUp', 'beta two'],
      ['PageDown', 'beta two'],
    ])('applies the typed text before %s', async (key, expected) => {
      await type('beta');
      press(key);
      await settle();
      expect(labels()).toEqual(['beta one', 'beta two']);
      expect(active()).toBe(expected);
    });

    it.each([
      ['End', 'beta two'],
      ['Home', 'beta one'],
    ])('applies the typed text before Ctrl+%s, not before the key alone', async (key, expected) => {
      await type('beta');
      press(key);
      await settle();
      expect(labels()).toHaveLength(3);

      field()?.dispatchEvent(
        new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true }),
      );
      await settle();
      expect(labels()).toEqual(['beta one', 'beta two']);
      expect(active()).toBe(expected);
    });

    it('keeps the old list for another key', async () => {
      await type('beta');
      press('a');
      await settle();
      expect(labels()).toHaveLength(3);
    });

    it('does not wait when the palette is opened', async () => {
      await type('beta');
      palette.open('al');
      await settle();
      expect(labels()).toEqual(['alpha']);
    });

    it('does not wait for a change of the mode', async () => {
      palette.registerMode({
        id: 'm',
        prefix: '#',
        label: 'm',
        items: () => [{ id: 'h', label: 'heading' }],
        run: () => undefined,
      });
      await type('#');
      expect(labels()).toEqual(['heading']);
      await type('');
      expect(labels()).toHaveLength(3);
    });
  });
});
