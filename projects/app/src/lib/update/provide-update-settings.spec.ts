import { type Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHxAppInfo } from '../app-info';
import type { HxSettingItem } from '../settings/settings-model';
import { hxFilterSettings, HxSettingsRegistry } from '../settings/settings-registry';
import { HxSettingsView } from '../settings/settings-view';
import {
  HX_SETTINGS_PAGE_UPDATES,
  type HxUpdateSettingsOptions,
  provideHxUpdateSettings,
} from './provide-update-settings';
import { HX_UPDATE_BACKEND, HxUpdateService } from './update.service';
import type { HxUpdateBackend } from './update-backend';

const KEY = 'auto-update';

function fake(over: Partial<HxUpdateBackend> = {}): HxUpdateBackend & { checks: number } {
  const backend = {
    checks: 0,
    check: () => {
      backend.checks++;
      return Promise.resolve({ version: '1.5.0', notes: null, date: null });
    },
    install: () => Promise.resolve(),
    relaunch: () => Promise.resolve(),
    ...over,
  };
  return backend;
}

function setup(
  options?: HxUpdateSettingsOptions,
  version = '1.4.0',
  backend: HxUpdateBackend & { checks?: number } = fake(),
  providers: Provider[] = [],
) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHxAppInfo({ version }),
      { provide: HX_UPDATE_BACKEND, useValue: backend },
      provideHxUpdateSettings(options),
      ...providers,
    ],
  });
  const registry = TestBed.inject(HxSettingsRegistry);
  TestBed.tick();
  return {
    registry,
    service: TestBed.inject(HxUpdateService),
    backend: backend as ReturnType<typeof fake>,
  };
}

const items = () =>
  TestBed.inject(HxSettingsRegistry)
    .resolve(HX_SETTINGS_PAGE_UPDATES)!
    .sections()
    .flatMap((s) => s.items);
const item = <K extends HxSettingItem['kind']>(id: string, kind: K) => {
  const found = items().find((i) => i.id === id);
  expect(found?.kind).toBe(kind);
  return found as Extract<HxSettingItem, { kind: K }>;
};

describe('provideHxUpdateSettings', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  it('lists the page "Updates" under "General", and none without the provider', () => {
    const { registry } = setup();
    expect(
      registry
        .groups()
        .find((g) => g.id === 'general')
        ?.pages.map((p) => p.title),
    ).toEqual(['Updates']);

    TestBed.resetTestingModule();
    expect(
      TestBed.inject(HxSettingsRegistry)
        .groups()
        .flatMap((g) => g.pages),
    ).toEqual([]);
  });

  it('renders in the settings view', async () => {
    setup();
    const fixture = TestBed.createComponent(HxSettingsView);
    fixture.componentRef.setInput('page', HX_SETTINGS_PAGE_UPDATES);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Updates');
    expect(text).toContain('1.4.0');
    expect(text).toContain('Check for updates on start');
  });

  it('shows version, channel and follows the service state', async () => {
    const { service } = setup(undefined, '1.4.0');
    expect(item('version', 'readonly').value()).toBe('1.4.0');
    expect(item('channel', 'readonly').value()).toBe('Stable');
    const status = () => item('status', 'readonly').value();
    expect(status()).toBe('');
    const p = service.check();
    expect(status()).toBe('Checking for updates…');
    await p;
    expect(status()).toBe('Update 1.5.0 available');
    expect(item('install', 'action').disabled?.()).toBe(false);

    const ok = setup(undefined, '1.4.0', fake({ check: () => Promise.resolve(null) }));
    await ok.service.check();
    expect(status()).toBe('Up to date');
    expect(item('install', 'action').disabled?.()).toBe(true);

    const bad = setup(
      undefined,
      '1.4.0',
      fake({ check: () => Promise.reject(new Error('offline')) }),
    );
    await bad.service.check();
    expect(status()).toBe('Update failed: offline');
  });

  it('enables install again after a failed install', async () => {
    const { service } = setup(
      undefined,
      '1.4.0',
      fake({ install: () => Promise.reject(new Error('x')) }),
    );
    await service.check();
    await service.installAndRestart();
    expect(item('install', 'action').disabled?.()).toBe(false);
  });

  it('"Check now" checks also with the toggle off; start() does not', async () => {
    const { service, backend } = setup();
    await item('auto-check', 'toggle').set(false);
    await service.start();
    expect(backend.checks).toBe(0);
    await item('check-now', 'action').run();
    expect(backend.checks).toBe(1);
  });

  it('uses only options.autoCheck when given', async () => {
    const value = { current: false };
    const { service, backend } = setup({
      storageKey: KEY,
      autoCheck: { get: () => value.current, set: (v) => void (value.current = v) },
    });
    expect(item('auto-check', 'toggle').get()).toBe(false);
    await service.start();
    expect(backend.checks).toBe(0);
    await item('auto-check', 'toggle').set(true);
    expect(value.current).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
    await service.start();
    expect(backend.checks).toBe(1);
  });

  it('keeps the toggle in localStorage under storageKey', async () => {
    setup({ storageKey: KEY });
    expect(item('auto-check', 'toggle').get()).toBe(true);
    await item('auto-check', 'toggle').set(false);
    expect(localStorage.getItem(KEY)).toBe('false');

    setup({ storageKey: KEY });
    expect(item('auto-check', 'toggle').get()).toBe(false);
  });

  it('disables the toggle on an RC build, with the note', () => {
    setup(undefined, '1.5.0-rc.1');
    const toggle = item('auto-check', 'toggle');
    expect(toggle.disabled?.()).toBe(true);
    expect(toggle.description).toContain('RC build never checks');
    expect(item('channel', 'readonly').value()).toBe('RC');
  });

  it('is found by "update" and "version"', () => {
    const { registry } = setup();
    for (const query of ['update', 'version']) {
      expect(
        hxFilterSettings(registry.groups(), query).flatMap((g) => g.pages.map((p) => p.id)),
      ).toContain(HX_SETTINGS_PAGE_UPDATES);
    }
  });

  it('takes texts from the options', () => {
    setup({ texts: { title: 'Mises à jour', checkNowButton: 'Vérifier' } });
    expect(TestBed.inject(HxSettingsRegistry).resolve(HX_SETTINGS_PAGE_UPDATES)!.title).toBe(
      'Mises à jour',
    );
    expect(item('check-now', 'action').buttonLabel).toBe('Vérifier');
  });
});
