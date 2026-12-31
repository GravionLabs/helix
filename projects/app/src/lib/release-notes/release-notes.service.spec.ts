import { ErrorHandler, type Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HxMessageService } from '@gravionlabs/helix-ui';
import { HX_APP_INFO, provideHxAppInfo } from '../app-info';
import { hxMemoryStorageBackend } from '../storage/memory-storage-backend';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend } from '../storage/storage-model';
import {
  HX_RELEASE_NOTES_BACKEND,
  HX_RELEASE_NOTES_LINK_OPENER,
  type HxReleaseNote,
} from './release-notes-backend';
import type { HxReleaseNotesOptions } from './release-notes-options';
import { HxReleaseNotesService, provideHxReleaseNotes } from './release-notes.service';

const RELEASES = 'https://example.org/releases';

describe('HxReleaseNotesService', () => {
  const list = vi.fn<(since: string | null) => Promise<readonly HxReleaseNote[]>>();
  const open = vi.fn<(url: string) => void | Promise<void>>();
  const handleError = vi.fn<(error: unknown) => void>();

  /** One start of the app. */
  function start(
    storage: HxStorageBackend = hxMemoryStorageBackend(),
    version = '1.4.0',
    options: HxReleaseNotesOptions = { releasesUrl: RELEASES },
    providers: Provider[] = [],
  ): HxReleaseNotesService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHxAppInfo({ version }),
        provideHxReleaseNotes(options),
        { provide: HX_STORAGE_BACKEND, useValue: storage },
        { provide: HX_RELEASE_NOTES_BACKEND, useValue: { list } },
        { provide: HX_RELEASE_NOTES_LINK_OPENER, useValue: open },
        { provide: ErrorHandler, useValue: { handleError } },
        ...providers,
      ],
    });
    return TestBed.inject(HxReleaseNotesService);
  }

  const messages = () => TestBed.inject(HxMessageService).messages();
  const dialogs = () => document.querySelectorAll<HTMLElement>('[role="dialog"]');
  const dialog = () => dialogs()[0];
  const text = () => dialog().querySelector('.hx-dialog-content')!.textContent.trim();
  const button = (name: string) =>
    [...dialog().querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const pass = () => TestBed.tick();
  const click = (element: Element, type = 'click', init: MouseEventInit = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event;
  };
  async function showNote(notes: string): Promise<HTMLElement> {
    list.mockResolvedValue([{ version: '1.4.0', notes }]);
    await start().show();
    pass();
    return dialog().querySelector<HTMLElement>('.hx-release-notes-text')!;
  }

  beforeEach(() => {
    list.mockReset().mockResolvedValue([]);
    open.mockReset();
    handleError.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  describe('show', () => {
    it('shows that it loads, then the rendered notes from the newest to the oldest', async () => {
      list.mockResolvedValue([
        { version: '1.3.0', notes: 'Three' },
        { version: '1.4.0', notes: '## Fixed\n\n- **Four**' },
      ]);
      const shown = start().show('1.2.0');
      pass();
      expect(dialog().querySelector('.hx-dialog-title')!.textContent.trim()).toBe('Release notes');
      expect(text()).toBe('Loading the release notes…');

      await shown;
      pass();
      expect(list.mock.calls).toEqual([['1.2.0']]);
      expect([...dialog().querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
        '1.4.0',
        '1.3.0',
      ]);
      expect(dialog().querySelector('li strong')!.textContent).toBe('Four');
    });

    it('says that there are no notes', async () => {
      await start().show();
      pass();
      expect(text()).toBe('There are no release notes to show.');
    });

    it('says that the notes could not be loaded, also when the backend throws at once', async () => {
      list.mockImplementation(() => {
        throw new Error('offline');
      });
      await start().show();
      pass();
      expect(text()).toBe('The release notes could not be loaded.');
      expect(dialog().querySelector('[role="alert"]')).not.toBeNull();
    });

    it('changes nothing when the answer comes after the dialog was closed', async () => {
      const answers: ((notes: HxReleaseNote[]) => void)[] = [];
      list.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
      const service = start();
      const first = service.show();
      pass();
      button('Close')!.click();
      answers[0]([{ version: '1.4.0', notes: 'late' }]);
      await first;
      pass();
      expect(dialogs()).toHaveLength(0);
    });

    it('keeps the late answer of a replaced dialog out of the new one', async () => {
      const answers: ((notes: HxReleaseNote[]) => void)[] = [];
      list.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
      const service = start();
      const first = service.show();
      const second = service.show('1.3.0');
      answers[0]([{ version: '1.4.0', notes: 'late' }]);
      await first;
      pass();
      expect(dialogs()).toHaveLength(1);
      expect(text()).toBe('Loading the release notes…');

      answers[1]([{ version: '1.4.0', notes: 'asked for' }]);
      await second;
      pass();
      expect(text()).toContain('asked for');
    });

    it('lists nothing without a backend', async () => {
      TestBed.configureTestingModule({});
      await TestBed.inject(HxReleaseNotesService).show();
      pass();
      expect(text()).toBe('There are no release notes to show.');
    });
  });

  describe('the content of a note', () => {
    it('runs no raw HTML and keeps no script address', async () => {
      const note = await showNote(
        [
          '<script>window.hacked = 1</script>',
          '<img src="x" onerror="window.hacked = 1">',
          '<iframe src="https://example.org"></iframe>',
          '<form action="https://example.org"><button>Send</button></form>',
          '<svg><a href="https://example.org"><text>svg</text></a></svg>',
          '<p style="position: fixed" id="x" class="y">plain</p>',
          '',
          '[run](javascript:alert(1)) <a href="java&#115;cript:alert(1)">raw</a>',
        ].join('\n'),
      );
      expect(note.querySelector('script, iframe, form, button, svg, style')).toBeNull();
      const attributes = [...note.querySelectorAll('*')].flatMap((e) => e.getAttributeNames());
      expect(attributes).toEqual(['src']);
      expect(note.innerHTML).not.toContain('script:');
      expect(note.textContent).toContain('plain');
    });

    it('hands a web link to the opener and does not navigate', async () => {
      const note = await showNote('[**web**](https://example.org/a)');
      expect(click(note.querySelector('strong')!).defaultPrevented).toBe(true);
      expect(open.mock.calls).toEqual([['https://example.org/a']]);
    });

    it('hands over a link clicked with the middle button; the right one opens nothing', async () => {
      const link = (await showNote('[web](http://example.org)')).querySelector('a')!;
      expect(click(link, 'auxclick', { button: 1 }).defaultPrevented).toBe(true);
      click(link, 'auxclick', { button: 2 });
      expect(open.mock.calls).toEqual([['http://example.org']]);
    });

    it.each(['other.md', '#part', '/settings', '//example.org', 'mailto:a@example.org'])(
      'does nothing for a link to %s',
      async (href) => {
        const link = (await showNote(`[link](${href})`)).querySelector('a')!;
        expect(click(link).defaultPrevented).toBe(true);
        expect(open).not.toHaveBeenCalled();
      },
    );

    it('reports an opener that fails', async () => {
      const error = new Error('no browser');
      open.mockRejectedValue(error);
      click((await showNote('[web](https://example.org)')).querySelector('a')!);
      await vi.waitFor(() => expect(handleError).toHaveBeenCalledWith(error));
    });
  });

  describe('the releases page', () => {
    it('opens with the opener', async () => {
      await start().show();
      pass();
      button('All releases')!.click();
      expect(open.mock.calls).toEqual([[RELEASES]]);
    });

    it.each([
      ['an address', {}, []],
      ['a web address', { releasesUrl: 'javascript:alert(1)' }, []],
      [
        'an opener',
        { releasesUrl: RELEASES },
        [{ provide: HX_RELEASE_NOTES_LINK_OPENER, useValue: null }],
      ],
    ])('has no button without %s', async (_, options, providers) => {
      await start(undefined, undefined, options, providers).show();
      pass();
      expect(button('All releases')).toBeUndefined();
      expect(button('Close')).toBeDefined();
    });
  });

  describe('announce', () => {
    it('announces nothing on the first start, an update once, and nothing on the next start', async () => {
      const storage = hxMemoryStorageBackend();
      await start(storage, '1.2.0').announce();
      expect(messages()).toEqual([]);

      const updated = start(storage, '1.4.0');
      await updated.announce();
      await updated.announce();
      expect(messages()).toHaveLength(1);
      expect(messages()[0]).toMatchObject({
        summary: 'Updated to version 1.4.0',
        sticky: true,
        action: { label: "What's new" },
      });

      await start(storage, '1.4.0').announce();
      expect(messages()).toEqual([]);
    });

    it('asks the backend only when the action is run, for the notes since the last seen version', async () => {
      const storage = hxMemoryStorageBackend({ 'release-notes': { seenVersion: '1.2.0' } });
      await start(storage).announce();
      expect(list).not.toHaveBeenCalled();
      expect(dialogs()).toHaveLength(0);

      messages()[0].action!.run();
      pass();
      expect(list.mock.calls).toEqual([['1.2.0']]);
      expect(dialogs()).toHaveLength(1);
    });

    it('reads the running version when it is called', async () => {
      const info = { version: '', channel: 'stable' as const };
      const storage = hxMemoryStorageBackend({ 'release-notes': { seenVersion: '1.2.0' } });
      const service = start(storage, '', {}, [{ provide: HX_APP_INFO, useValue: info }]);
      info.version = '1.3.0';
      await service.announce();
      expect(messages()[0].summary).toBe('Updated to version 1.3.0');
    });

    it('takes a damaged document for a first start and replaces it', async () => {
      const storage = hxMemoryStorageBackend();
      storage.damage('release-notes');
      await start(storage).announce();
      expect(messages()).toEqual([]);
      expect(await storage.read('release-notes')).toEqual({
        state: 'ok',
        value: { seenVersion: '1.4.0' },
      });
    });

    it('reports a version it cannot store and announces nothing', async () => {
      const error = new Error('disk full');
      const storage: HxStorageBackend = {
        read: async () => ({ state: 'ok', value: { seenVersion: '1.2.0' } }),
        write: () => Promise.reject(error),
      };
      await start(storage).announce();
      expect(messages()).toEqual([]);
      expect(handleError.mock.calls).toEqual([[error]]);
    });

    it('keeps the version under the key and in the storage of the options', async () => {
      const storage = hxMemoryStorageBackend();
      await start(undefined, '1.4.0', { key: 'seen', storage }).announce();
      expect(await storage.read('seen')).toEqual({
        state: 'ok',
        value: { seenVersion: '1.4.0' },
      });
    });
  });

  it('shows the texts of the app', async () => {
    const storage = hxMemoryStorageBackend({ 'release-notes': { seenVersion: '1.2.0' } });
    const service = start(storage, '1.4.0', {
      releasesUrl: RELEASES,
      texts: {
        title: 'Neuerungen',
        loading: 'Lädt',
        empty: 'Nichts',
        failed: 'Fehler',
        allReleases: 'Alle Versionen',
        close: 'Schließen',
        updated: (version) => `Neu: ${version}`,
        whatsNew: 'Was ist neu',
      },
    });
    await service.announce();
    expect(messages()[0]).toMatchObject({
      summary: 'Neu: 1.4.0',
      action: { label: 'Was ist neu' },
    });

    const shown = service.show();
    pass();
    expect(dialog().querySelector('.hx-dialog-title')!.textContent.trim()).toBe('Neuerungen');
    expect(dialog().querySelector('.hx-dialog-close')!.getAttribute('aria-label')).toBe(
      'Schließen',
    );
    expect(button('Alle Versionen')).toBeDefined();
    expect(button('Schließen')).toBeDefined();
    expect(text()).toBe('Lädt');
    await shown;
    pass();
    expect(text()).toBe('Nichts');

    list.mockRejectedValue(new Error('offline'));
    await service.show();
    pass();
    expect(text()).toBe('Fehler');
  });
});
