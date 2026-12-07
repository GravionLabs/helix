import { ApplicationInitStatus, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HX_STORAGE_BACKEND,
  type HxSettingsStore,
  provideHxSettingsStore,
} from '@gravionlabs/helix-app';
import { emit } from '@tauri-apps/api/event';
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { provideHxTauriStorage, tauriStorageBackend } from './storage-backend';

const core = vi.hoisted(() => ({ loaded: vi.fn<() => void>() }));
// The real module, only recording that it was loaded.
vi.mock('@tauri-apps/api/core', async (original) => {
  core.loaded();
  return await original();
});

/** Mocks the IPC, which also makes `isTauri()` true; returns the calls. */
function mockStorage(answer: (cmd: string) => unknown = () => null) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> });
      return answer(cmd);
    },
    { shouldMockEvents: true },
  );
  return calls;
}

/** What the crate does when someone else has changed the document. */
async function changeOutside(key: string): Promise<void> {
  await emit('helix://storage-changed', { key });
}

describe('Tauri storage backend', () => {
  afterEach(async () => {
    // A store stops its watch, which still needs the IPC.
    TestBed.resetTestingModule();
    await new Promise((resolve) => setTimeout(resolve));
    clearMocks();
    Reflect.deleteProperty(window, '__TAURI_INTERNALS__');
    localStorage.clear();
  });

  // First: the module factory runs only on the first load.
  it('is the localStorage backend outside Tauri, without loading Tauri', async () => {
    TestBed.configureTestingModule({ providers: [provideHxTauriStorage()] });
    const backend = TestBed.inject(HX_STORAGE_BACKEND);
    await backend.write('settings', { a: 1 });
    expect(localStorage.getItem('settings')).toBe('{"a":1}');
    expect(await backend.read('settings')).toEqual({ state: 'ok', value: { a: 1 } });
    expect(core.loaded).not.toHaveBeenCalled();
  });

  it('is the Tauri backend inside Tauri', async () => {
    const calls = mockStorage();
    TestBed.configureTestingModule({ providers: [provideHxTauriStorage()] });
    expect(await TestBed.inject(HX_STORAGE_BACKEND).read('settings')).toEqual({ state: 'missing' });
    expect(calls).toEqual([{ cmd: 'plugin:helix|storage_read', args: { key: 'settings' } }]);
  });

  it.each([
    [null, { state: 'missing' }],
    ['{"a":1}', { state: 'ok', value: { a: 1 } }],
    ['{"a":', { state: 'damaged' }],
    ['[1]', { state: 'damaged' }],
    ['null', { state: 'damaged' }],
    ['', { state: 'damaged' }],
  ])('reads %j', async (text, expected) => {
    mockStorage(() => text);
    expect(await tauriStorageBackend().read('settings')).toEqual(expected);
  });

  it('writes pretty-printed JSON with a final newline', async () => {
    const calls = mockStorage();
    await tauriStorageBackend().write('settings', { a: 1 });
    expect(calls).toEqual([
      {
        cmd: 'plugin:helix|storage_write',
        args: { key: 'settings', content: '{\n  "a": 1\n}\n' },
      },
    ]);
  });

  it.each([
    ['a command error', { code: 'io', message: 'Could not write settings.json', detail: null }],
    ['a string', 'Could not write settings.json'],
  ])('rejects read and write with the message of %s', async (_, reason) => {
    mockStorage(() => {
      throw reason;
    });
    const backend = tauriStorageBackend();
    await expect(backend.read('settings')).rejects.toThrow('Could not write settings.json');
    await expect(backend.write('settings', {})).rejects.toThrow('Could not write settings.json');
  });

  it('gets the whole settings of an HxSettingsStore with one write', async () => {
    interface Settings {
      theme: string;
      size: number;
    }
    const Store = new InjectionToken<HxSettingsStore<Settings>>('Store');
    const calls = mockStorage((cmd) =>
      cmd === 'plugin:helix|storage_read' ? '{"theme":"light","size":12}' : null,
    );
    TestBed.configureTestingModule({
      providers: [
        provideHxTauriStorage(),
        provideHxSettingsStore({
          token: Store,
          defaults: { theme: 'light', size: 10 },
          sanitize: (raw, defaults) => ({ ...defaults, ...(raw as Partial<Settings>) }),
        }),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const store = TestBed.inject(Store);
    store.set('theme', 'dark');
    await store.flush();

    const writes = calls.filter((c) => c.cmd === 'plugin:helix|storage_write');
    expect(writes).toHaveLength(1);
    expect(writes[0].args['key']).toBe('settings');
    expect(JSON.parse(writes[0].args['content'] as string)).toEqual({ theme: 'dark', size: 12 });
  });

  describe('watch', () => {
    const named = (calls: { cmd: string }[], name: string) =>
      calls.filter((c) => c.cmd === `plugin:helix|${name}`);

    it('reports a change of its key until it is stopped', async () => {
      const calls = mockStorage();
      const listener = vi.fn<() => void>();
      const stop = tauriStorageBackend().watch!('settings', listener);
      await vi.waitFor(() =>
        expect(calls).toEqual([{ cmd: 'plugin:helix|storage_watch', args: { key: 'settings' } }]),
      );

      await changeOutside('other');
      expect(listener).not.toHaveBeenCalled();
      await changeOutside('settings');
      expect(listener).toHaveBeenCalledTimes(1);

      const unlisten = vi.spyOn(
        (window as unknown as Record<string, { unregisterListener: () => void }>)[
          '__TAURI_EVENT_PLUGIN_INTERNALS__'
        ],
        'unregisterListener',
      );
      stop();
      stop();
      await vi.waitFor(() => expect(named(calls, 'storage_unwatch')).toHaveLength(1));
      expect(calls.at(-1)?.args).toEqual({ key: 'settings' });
      expect(unlisten).toHaveBeenCalledTimes(1);
      await changeOutside('settings');
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('keeps watching the key for a second listener', async () => {
      const calls = mockStorage();
      const listener = vi.fn<() => void>();
      const stopFirst = tauriStorageBackend().watch!('settings', () => undefined);
      const stopSecond = tauriStorageBackend().watch!('settings', listener);
      await vi.waitFor(() => expect(named(calls, 'storage_watch')).toHaveLength(1));
      stopFirst();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(named(calls, 'storage_unwatch')).toHaveLength(0);
      await changeOutside('settings');
      expect(listener).toHaveBeenCalledTimes(1);
      stopSecond();
      await vi.waitFor(() => expect(named(calls, 'storage_unwatch')).toHaveLength(1));
    });

    it('sends the commands in order, each after the one before has ended', async () => {
      const open: (() => void)[] = [];
      const calls = mockStorage(() => new Promise<void>((resolve) => open.push(resolve)));
      const backend = tauriStorageBackend();
      backend.watch!('settings', () => undefined)();
      const stop = backend.watch!('settings', () => undefined);
      for (let n = 1; n <= 3; n++) {
        await vi.waitFor(() => expect(calls).toHaveLength(n));
        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(calls).toHaveLength(n);
        open[n - 1]();
      }
      expect(calls.map((c) => c.cmd.split('|')[1])).toEqual([
        'storage_watch',
        'storage_unwatch',
        'storage_watch',
      ]);
      stop();
      await vi.waitFor(() => expect(open).toHaveLength(4));
      open[3]();
    });

    it('logs a failed command', async () => {
      const error = vi.spyOn(console, 'error').mockReturnValue(undefined);
      mockStorage(() => {
        throw 'not allowed';
      });
      const stop = tauriStorageBackend().watch!('settings', () => undefined);
      await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(1));
      expect(error.mock.calls[0][0]).toMatchObject({ message: 'not allowed' });
      stop();
      await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(2));
      error.mockRestore();
    });

    it('brings a change to the signals of an HxSettingsStore, without a write', async () => {
      const Store = new InjectionToken<HxSettingsStore<{ theme: string }>>('Store');
      let text = '{"theme":"light"}';
      const calls = mockStorage((cmd) => (cmd === 'plugin:helix|storage_read' ? text : null));
      TestBed.configureTestingModule({
        providers: [
          provideHxTauriStorage(),
          provideHxSettingsStore({
            token: Store,
            defaults: { theme: 'system' },
            sanitize: (raw, defaults) => ({ ...defaults, ...(raw as Partial<{ theme: string }>) }),
          }),
        ],
      });
      await TestBed.inject(ApplicationInitStatus).donePromise;
      const theme = TestBed.inject(Store).select('theme');
      expect(theme()).toBe('light');
      await vi.waitFor(() => expect(named(calls, 'storage_watch')).toHaveLength(1));

      text = '{"theme":';
      await changeOutside('settings');
      await TestBed.inject(Store).flush();
      expect(theme()).toBe('light');

      text = '{"theme":"dark"}';
      await changeOutside('settings');
      await vi.waitFor(() => expect(theme()).toBe('dark'));
      await TestBed.inject(Store).flush();
      expect(named(calls, 'storage_write')).toHaveLength(0);
    });
  });
});
