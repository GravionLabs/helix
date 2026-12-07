import { inject, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type HxColorMode, type HxDensity, HxTheme, provideHxTheme } from '@gravionlabs/helix-ui';
import { hxMemoryStorageBackend } from '../storage/memory-storage-backend';
import { hxAppearanceStore } from './appearance-store';
import { provideHxSettings } from './provide-settings';
import { HxSettingsRegistry } from './settings-registry';
import { type HxSettingsStore, provideHxSettingsStore } from './settings-store';
import type { HxSettingValueItem } from './settings-model';

interface Settings {
  readonly mode: HxColorMode;
  readonly uiFontFamily: string;
  readonly uiFontSize: number;
  readonly density: HxDensity | null;
}
interface Renamed {
  readonly theme: HxColorMode;
  readonly uiFontFamily: string;
  readonly uiFontSize: number;
}
interface Plain {
  readonly mode: HxColorMode;
  readonly uiFontFamily: string;
  readonly uiFontSize: number;
}

const DEFAULTS: Settings = { mode: 'light', uiFontFamily: '', uiFontSize: 14, density: null };
const Store = new InjectionToken<HxSettingsStore<Settings>>('Store');
const Other = new InjectionToken<HxSettingsStore<Renamed>>('Other');
const NoDensity = new InjectionToken<HxSettingsStore<Plain>>('NoDensity');

const sanitize = <T extends object>(raw: unknown, defaults: T): T => ({
  ...defaults,
  ...((raw ?? {}) as Partial<T>),
});

const html = () => document.documentElement;
const items = () =>
  TestBed.inject(HxSettingsRegistry)
    .resolve('appearance')!
    .sections()
    .flatMap((section) => section.items);
const item = (id: string) =>
  items().find((entry) => entry.id === id) as unknown as HxSettingValueItem<never>;

async function start(document?: Record<string, unknown>) {
  const backend = hxMemoryStorageBackend(document && { settings: document });
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHxTheme({ storageKey: 'theme-key' }),
      provideHxSettingsStore({ token: Store, defaults: DEFAULTS, sanitize, backend }),
      provideHxSettings({ appearance: { store: () => hxAppearanceStore(inject(Store)) } }),
    ],
  });
  const store = TestBed.inject(Store);
  const theme = TestBed.inject(HxTheme);
  await store.load();
  TestBed.tick();
  return { backend, store, theme };
}

describe('hxAppearanceStore', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    TestBed.resetTestingModule();
    html().removeAttribute('style');
  });

  it('applies the stored values once the store is loaded', async () => {
    const { theme } = await start({ mode: 'dark', density: 'compact', uiFontSize: 18 });
    expect([theme.mode(), theme.density(), html().style.fontSize]).toEqual([
      'dark',
      'compact',
      '18px',
    ]);
  });

  it('writes the page changes to the store and not to the storageKey of HxTheme', async () => {
    const { store, theme } = await start();
    await item('theme').set('dark' as never);
    await item('density').set('compact' as never);
    await item('ui-font-size').set(16 as never);
    await item('ui-font-family').set('serif' as never);
    TestBed.tick();

    expect(store.value()).toEqual({
      mode: 'dark',
      density: 'compact',
      uiFontSize: 16,
      uiFontFamily: 'serif',
    });
    expect([theme.mode(), theme.density(), html().style.fontSize]).toEqual([
      'dark',
      'compact',
      '16px',
    ]);
    expect(localStorage.getItem('theme-key')).toBeNull();
  });

  it('follows a change from outside without a reload', async () => {
    const { backend, store, theme } = await start();
    backend.changeOutside('settings', { mode: 'dark', density: 'compact', uiFontSize: 20 });
    await store.flush();
    TestBed.tick();

    expect([theme.mode(), theme.density(), html().style.fontSize]).toEqual([
      'dark',
      'compact',
      '20px',
    ]);
  });

  it('maps the keys to other names', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHxSettingsStore({
          token: Other,
          defaults: { theme: 'dark', uiFontFamily: '', uiFontSize: 14 },
          sanitize,
          backend: hxMemoryStorageBackend(),
        }),
      ],
    });
    const settings = TestBed.inject(Other);
    const appearance = hxAppearanceStore(settings, { mode: 'theme' });
    expect(appearance.mode()).toBe('dark');
    void appearance.setMode('light');
    expect(settings.value().theme).toBe('light');
    expect(appearance.density).toBeUndefined();
  });

  it('has no density for a T without a density key, and the page no density item', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHxTheme(),
        provideHxSettingsStore({
          token: NoDensity,
          defaults: { mode: 'light', uiFontFamily: '', uiFontSize: 14 },
          sanitize,
          backend: hxMemoryStorageBackend(),
        }),
        provideHxSettings({ appearance: { store: () => hxAppearanceStore(inject(NoDensity)) } }),
      ],
    });
    TestBed.inject(HxSettingsRegistry);
    TestBed.tick();
    expect(hxAppearanceStore(TestBed.inject(NoDensity)).setDensity).toBeUndefined();
    expect(items().some((entry) => entry.id === 'density')).toBe(false);
    expect(items().some((entry) => entry.id === 'theme')).toBe(true);
  });
});
