import { ApplicationInitStatus, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  hxMemoryStorageBackend,
  type HxMemoryStorageBackend,
} from '../storage/memory-storage-backend';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend, HxStorageRead } from '../storage/storage-model';
import {
  type HxSettingsStore,
  type HxSettingsStoreOptions,
  provideHxSettingsStore,
} from './settings-store';

interface Settings {
  readonly theme: 'light' | 'dark';
  readonly fontSize: number;
  readonly editor: { readonly wrap: boolean };
}

const DEFAULTS: Settings = { theme: 'light', fontSize: 14, editor: { wrap: false } };
const Store = new InjectionToken<HxSettingsStore<Settings>>('Store');

function sanitize(raw: unknown, defaults: Settings): Settings {
  const value = (raw ?? {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    theme: value.theme === 'light' || value.theme === 'dark' ? value.theme : defaults.theme,
    fontSize: typeof value.fontSize === 'number' ? value.fontSize : defaults.fontSize,
    editor: (value.editor as Settings['editor'] | undefined) ?? defaults.editor,
  };
}

/** Runs the app initializers without waiting for them. */
function create(
  backend: HxStorageBackend,
  options: Partial<HxSettingsStoreOptions<Settings>> = {},
): HxSettingsStore<Settings> {
  TestBed.configureTestingModule({
    providers: [
      provideHxSettingsStore({ token: Store, defaults: DEFAULTS, sanitize, backend, ...options }),
    ],
  });
  return TestBed.inject(Store);
}

async function createLoaded(
  backend: HxStorageBackend,
  options: Partial<HxSettingsStoreOptions<Settings>> = {},
): Promise<HxSettingsStore<Settings>> {
  const store = create(backend, options);
  await store.load();
  return store;
}

function memory(document?: Record<string, unknown>): HxMemoryStorageBackend {
  return hxMemoryStorageBackend(document && { settings: document });
}

function damagedMemory(): HxMemoryStorageBackend {
  const backend = memory();
  backend.damage('settings');
  return backend;
}

/** Lets the code waiting for an ended read or write run. */
async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

/** Makes the calls of one method wait until the test lets them go on, in order. */
function hold(backend: HxMemoryStorageBackend, method: 'read' | 'write') {
  const waiting: (() => void)[] = [];
  const gate = () => new Promise<void>((resolve) => waiting.push(resolve));
  if (method === 'read') {
    const read = backend.read.bind(backend);
    vi.spyOn(backend, 'read').mockImplementation(async (key) => {
      await gate();
      return read(key);
    });
  } else {
    const write = backend.write.bind(backend);
    vi.spyOn(backend, 'write').mockImplementation(async (key, value) => {
      await gate();
      return write(key, value);
    });
  }
  return {
    waiting,
    next: () => {
      waiting.shift()!();
      return settle();
    },
  };
}

async function stored(backend: HxStorageBackend): Promise<unknown> {
  const document: HxStorageRead = await backend.read('settings');
  return document.state === 'ok' ? document.value : document.state;
}

describe('HxSettingsStore', () => {
  describe('load', () => {
    it('sanitizes the stored values per key and writes nothing', async () => {
      const backend = memory({ theme: 'neon', fontSize: 16 });
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      expect(store.value()).toEqual({ theme: 'light', fontSize: 16, editor: { wrap: false } });
      await store.flush();
      expect(write).not.toHaveBeenCalled();
    });

    it('is awaited by the app initializer', async () => {
      const backend = memory({ fontSize: 16 });
      const { next } = hold(backend, 'read');
      const store = create(backend);
      let done = false;
      const init = TestBed.inject(ApplicationInitStatus).donePromise.then(() => (done = true));
      await settle();
      expect(done).toBe(false);
      expect(store.loaded()).toBe(false);
      expect(store.value()).toEqual(DEFAULTS);
      await next();
      await init;
      expect(store.loaded()).toBe(true);
      expect(store.select('fontSize')()).toBe(16);
    });

    it('reads the backend once', async () => {
      const backend = memory();
      const read = vi.spyOn(backend, 'read');
      const store = create(backend);
      expect(store.load()).toBe(store.load());
      await store.load();
      await store.load();
      expect(read).toHaveBeenCalledTimes(1);
    });

    it('writes nothing for a missing document until the first set', async () => {
      const backend = memory();
      const store = await createLoaded(backend);
      await store.flush();
      expect(await stored(backend)).toBe('missing');
      store.set('fontSize', 16);
      await store.flush();
      expect(await stored(backend)).toEqual({ ...DEFAULTS, fontSize: 16 });
    });

    it('takes over and writes once what legacy returns', async () => {
      const backend = memory();
      const write = vi.spyOn(backend, 'write');
      const legacy = vi.fn<() => unknown>(() => ({ theme: 'neon', fontSize: 18 }));
      const store = await createLoaded(backend, { legacy });
      expect(store.value()).toEqual({ ...DEFAULTS, fontSize: 18 });
      await store.flush();
      expect(write.mock.calls).toEqual([['settings', { ...DEFAULTS, fontSize: 18 }]]);
      backend.changeOutside('settings', null);
      await store.flush();
      expect(legacy).toHaveBeenCalledTimes(1);
      expect(write).toHaveBeenCalledTimes(1);
    });

    it.each([null, undefined])('writes nothing when legacy returns %s', async (value) => {
      const backend = memory();
      const store = await createLoaded(backend, { legacy: () => value });
      await store.flush();
      expect(await stored(backend)).toBe('missing');
    });

    it('does not ask legacy when something is stored', async () => {
      const legacy = vi.fn<() => unknown>();
      await createLoaded(memory({ fontSize: 16 }), { legacy });
      expect(legacy).not.toHaveBeenCalled();
    });

    it('keeps a change made before it ended, on top of the stored values', async () => {
      const backend = memory({ theme: 'dark', fontSize: 16 });
      const store = create(backend);
      store.set('fontSize', 20);
      expect(store.select('fontSize')()).toBe(20);
      await store.flush();
      expect(store.value()).toEqual({ ...DEFAULTS, theme: 'dark', fontSize: 20 });
      expect(await stored(backend)).toEqual({ ...DEFAULTS, theme: 'dark', fontSize: 20 });
    });
  });

  describe('a damaged document', () => {
    it('gives the defaults and is never written', async () => {
      const backend = damagedMemory();
      const write = vi.spyOn(backend, 'write');
      const store = create(backend);
      store.set('theme', 'dark'); // before the document was read
      await store.load();
      expect(store.value()).toEqual({ ...DEFAULTS, theme: 'dark' });
      expect(store.damaged()).toBe(true);
      store.set('fontSize', 16);
      await store.flush();
      expect(store.select('fontSize')()).toBe(16);
      expect(write).not.toHaveBeenCalled();
    });

    it('is not written in this session even when it is valid later', async () => {
      const backend = damagedMemory();
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      expect(store.value()).toEqual(DEFAULTS);
      backend.changeOutside('settings', { fontSize: 18 });
      await store.flush();
      expect(store.select('fontSize')()).toBe(18);
      expect(store.damaged()).toBe(true);
      store.set('fontSize', 20);
      await store.flush();
      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('errors', () => {
    it('a failed read gives the defaults and writes nothing until a read succeeds', async () => {
      const backend = memory({ fontSize: 16 });
      const write = vi.spyOn(backend, 'write');
      vi.spyOn(backend, 'read').mockRejectedValueOnce('no access');
      const store = await createLoaded(backend);
      expect(store.value()).toEqual(DEFAULTS);
      expect(store.error()).toBe('no access');
      expect(store.loaded()).toBe(true);
      store.set('theme', 'dark');
      await store.flush();
      expect(write).not.toHaveBeenCalled();

      backend.changeOutside('settings', { fontSize: 18 });
      await store.flush();
      expect(store.error()).toBeNull();
      expect(store.select('fontSize')()).toBe(18);
      store.set('fontSize', 20);
      await store.flush();
      expect(write).toHaveBeenCalledTimes(1);
    });

    it('a failed write sets error and keeps the new value; a later write clears it', async () => {
      const backend = memory();
      vi.spyOn(backend, 'write').mockRejectedValueOnce('full');
      const store = await createLoaded(backend);
      store.set('fontSize', 16);
      await store.flush();
      expect(store.error()).toBe('full');
      expect(store.select('fontSize')()).toBe(16);
      store.set('fontSize', 18);
      await store.flush();
      expect(store.error()).toBeNull();
      expect(await stored(backend)).toEqual({ ...DEFAULTS, fontSize: 18 });
    });

    it.each([
      [
        'sanitize',
        memory({ fontSize: 16 }),
        {
          sanitize: () => {
            throw new Error('broken');
          },
        },
      ],
      [
        'legacy',
        memory(),
        {
          legacy: () => {
            throw new Error('broken');
          },
        },
      ],
    ])('a %s that throws does not stop the app', async (_name, backend, options) => {
      const store = await createLoaded(backend, options);
      expect(store.value()).toEqual(DEFAULTS);
      expect(store.error()).toEqual(new Error('broken'));
    });

    it('a watch that throws does not stop the app', async () => {
      const backend = memory({ fontSize: 16 });
      vi.spyOn(backend, 'watch').mockImplementation(() => {
        throw new Error('broken');
      });
      const store = await createLoaded(backend);
      expect(store.select('fontSize')()).toBe(16);
      expect(store.error()).toEqual(new Error('broken'));
    });
  });

  describe('set and update', () => {
    it('gives the same signal for the same key', async () => {
      const store = await createLoaded(memory());
      expect(store.select('theme')).toBe(store.select('theme'));
      expect(store.select('theme')).not.toBe(store.select('fontSize'));
    });

    it('changes the signal before the backend is written', async () => {
      const backend = memory();
      const store = await createLoaded(backend);
      const seen: number[] = [];
      vi.spyOn(backend, 'write').mockImplementation(async () => {
        seen.push(store.select('fontSize')());
      });
      store.set('fontSize', 16);
      expect(store.select('fontSize')()).toBe(16);
      await store.flush();
      expect(seen).toEqual([16]);
    });

    it('writes in order on a slow backend, the last value last', async () => {
      const backend = memory();
      const write = hold(backend, 'write');
      const store = await createLoaded(backend);
      store.set('fontSize', 16);
      store.set('fontSize', 18);
      let flushed = false;
      const flush = store.flush().then(() => (flushed = true));
      await settle();
      expect(write.waiting.length).toBe(1);
      await write.next();
      expect(await stored(backend)).toEqual({ ...DEFAULTS, fontSize: 16 });
      expect(write.waiting.length).toBe(1);
      expect(flushed).toBe(false);
      await write.next();
      await flush;
      expect(await stored(backend)).toEqual({ ...DEFAULTS, fontSize: 18 });
    });

    it('sanitizes the changes of update and writes them once', async () => {
      const backend = memory();
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      store.update({ theme: 'neon' as 'dark', fontSize: 16 });
      await store.flush();
      expect(store.value()).toEqual({ ...DEFAULTS, fontSize: 16 });
      expect(write).toHaveBeenCalledTimes(1);
    });

    it('writes nothing for the value a key already has', async () => {
      const backend = memory({ fontSize: 16 });
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      store.set('fontSize', 16);
      store.set('editor', { wrap: false });
      await store.flush();
      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('a change from outside', () => {
    it('updates the signals and writes nothing', async () => {
      const backend = memory();
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      const editor = store.select('editor')();
      backend.changeOutside('settings', { theme: 'neon', fontSize: 18, editor: { wrap: false } });
      await store.flush();
      expect(store.select('fontSize')()).toBe(18);
      expect(store.select('theme')()).toBe('light');
      expect(store.select('editor')()).toBe(editor);
      expect(write).not.toHaveBeenCalled();
    });

    it('leaves value as it is when nothing differs', async () => {
      const backend = memory({ fontSize: 16 });
      const store = await createLoaded(backend);
      const value = store.value();
      backend.changeOutside('settings', { fontSize: 16 });
      await store.flush();
      expect(store.value()).toBe(value);
    });

    it('gives the defaults when the document is removed', async () => {
      const backend = memory({ fontSize: 16 });
      const store = await createLoaded(backend);
      backend.changeOutside('settings', null);
      await store.flush();
      expect(store.value()).toEqual(DEFAULTS);
    });

    it('does not bring back an older value while a write is pending', async () => {
      const backend = memory({ fontSize: 14 });
      const store = await createLoaded(backend);
      const read = vi.spyOn(backend, 'read');
      const write = hold(backend, 'write');
      store.set('fontSize', 16);
      backend.changeOutside('settings', { fontSize: 12 });
      await settle();
      expect(read).not.toHaveBeenCalled();
      expect(store.select('fontSize')()).toBe(16);
      await write.next();
      await store.flush();
      expect(read).toHaveBeenCalledTimes(1);
      expect(store.select('fontSize')()).toBe(16);
    });

    it('keeps what is set while it is read, and the other outside values', async () => {
      const backend = memory();
      const store = await createLoaded(backend);
      const read = hold(backend, 'read');
      backend.changeOutside('settings', { theme: 'dark', fontSize: 12 });
      await settle();
      store.set('fontSize', 16);
      const flush = store.flush();
      await read.next();
      await flush;
      expect(store.value()).toEqual({ ...DEFAULTS, theme: 'dark', fontSize: 16 });
      const check = stored(backend);
      await read.next();
      expect(await check).toEqual({ ...DEFAULTS, theme: 'dark', fontSize: 16 });
    });

    it('that is damaged is not overwritten by a set while it is read', async () => {
      const backend = memory();
      const store = await createLoaded(backend);
      const write = vi.spyOn(backend, 'write');
      const read = hold(backend, 'read');
      backend.damage('settings');
      await settle();
      store.set('fontSize', 16);
      const flush = store.flush();
      await read.next();
      await flush;
      expect(store.select('fontSize')()).toBe(16);
      expect(store.damaged()).toBe(true);
      expect(write).not.toHaveBeenCalled();
    });

    it('reads again when another one is reported during the read', async () => {
      const backend = memory();
      const store = await createLoaded(backend);
      const read = hold(backend, 'read');
      backend.changeOutside('settings', { fontSize: 12 });
      await settle();
      backend.damage('settings');
      const flush = store.flush();
      await read.next();
      await read.next();
      await flush;
      expect(store.select('fontSize')()).toBe(14);
      expect(store.damaged()).toBe(true);
    });

    it('that is damaged keeps the signals and stops writing until a valid one', async () => {
      const backend = memory({ fontSize: 16 });
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      backend.damage('settings');
      await store.flush();
      expect(store.select('fontSize')()).toBe(16);
      expect(store.damaged()).toBe(true);
      store.set('theme', 'dark');
      await store.flush();
      expect(store.select('theme')()).toBe('dark');
      expect(write).not.toHaveBeenCalled();

      backend.changeOutside('settings', { fontSize: 18 });
      await store.flush();
      expect(store.value()).toEqual({ ...DEFAULTS, fontSize: 18 });
      expect(store.damaged()).toBe(false);
      store.set('fontSize', 20);
      await store.flush();
      expect(await stored(backend)).toEqual({ ...DEFAULTS, fontSize: 20 });
    });

    it('that cannot be read keeps the signals, sets error and stops writing', async () => {
      const backend = memory({ fontSize: 16 });
      const write = vi.spyOn(backend, 'write');
      const store = await createLoaded(backend);
      vi.spyOn(backend, 'read').mockRejectedValueOnce('no access');
      backend.changeOutside('settings', { fontSize: 18 });
      await store.flush();
      expect(store.select('fontSize')()).toBe(16);
      expect(store.error()).toBe('no access');
      store.set('fontSize', 20);
      await store.flush();
      expect(write).not.toHaveBeenCalled();
    });

    it('is not reported any more after the app is destroyed', async () => {
      const backend = memory({ fontSize: 16 });
      const store = await createLoaded(backend);
      TestBed.resetTestingModule();
      backend.changeOutside('settings', { fontSize: 18 });
      await settle();
      expect(store.select('fontSize')()).toBe(16);
    });
  });
});

describe('provideHxSettingsStore', () => {
  it('uses HX_STORAGE_BACKEND and the key "settings" by default', async () => {
    const backend = memory({ fontSize: 16 });
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_STORAGE_BACKEND, useValue: backend },
        provideHxSettingsStore({ token: Store, defaults: DEFAULTS, sanitize }),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(Store).select('fontSize')()).toBe(16);
  });

  it('holds several stores in one injector', async () => {
    const Other = new InjectionToken<HxSettingsStore<{ n: number }>>('Other');
    const backend = hxMemoryStorageBackend({ settings: { fontSize: 16 }, other: { n: 2 } });
    TestBed.configureTestingModule({
      providers: [
        provideHxSettingsStore({ token: Store, defaults: DEFAULTS, sanitize, backend }),
        provideHxSettingsStore({
          token: Other,
          key: 'other',
          defaults: { n: 1 },
          sanitize: (raw, defaults) => ({ ...defaults, ...(raw as object) }),
          backend,
        }),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const other = TestBed.inject(Other);
    expect(other.value()).toEqual({ n: 2 });
    other.set('n', 3);
    await other.flush();
    expect(await backend.read('other')).toEqual({ state: 'ok', value: { n: 3 } });
    expect(await stored(backend)).toEqual({ fontSize: 16 });
  });
});
