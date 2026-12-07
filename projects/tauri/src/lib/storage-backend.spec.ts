import { ApplicationInitStatus, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HX_STORAGE_BACKEND,
  type HxSettingsStore,
  provideHxSettingsStore,
} from '@gravionlabs/helix-app';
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
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: args as Record<string, unknown> });
    return answer(cmd);
  });
  return calls;
}

describe('Tauri storage backend', () => {
  afterEach(() => {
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
});
