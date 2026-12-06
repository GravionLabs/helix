import { inject, InjectionToken, PLATFORM_ID, type Provider, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  type HxColorMode,
  type HxDensity,
  HxTheme,
  type HxThemeOptions,
  provideHxTheme,
} from '@gravionlabs/helix-ui';
import {
  type HxAppearanceStore,
  type HxSettingsOptions,
  provideHxSettings,
} from './provide-settings';
import type { HxSettingItem, HxSettingValueItem } from './settings-model';
import { HxSettingsRegistry } from './settings-registry';
import { HxSettingsView } from './settings-view';

const KEY = 'app-theme';

function setup(
  options?: HxSettingsOptions,
  theme: HxThemeOptions = { storageKey: KEY },
  providers: Provider[] = [],
) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideHxTheme(theme), provideHxSettings(options), ...providers],
  });
  const registry = TestBed.inject(HxSettingsRegistry);
  TestBed.tick();
  return { registry, theme: TestBed.inject(HxTheme) };
}

const sections = () => TestBed.inject(HxSettingsRegistry).resolve('appearance')!.sections();

function item<K extends HxSettingItem['kind']>(id: string, kind: K) {
  const found = sections()
    .flatMap((section) => section.items)
    .find((entry) => entry.id === id);
  expect(found?.kind).toBe(kind);
  return found as Extract<HxSettingItem, { kind: K }>;
}

async function change(id: string, value: string | number): Promise<void> {
  const entry = sections()
    .flatMap((section) => section.items)
    .find((candidate) => candidate.id === id);
  await (entry as HxSettingValueItem<string | number>).set(value);
  TestBed.tick();
}

const stored = (key = KEY) => JSON.parse(localStorage.getItem(key) ?? 'null');
const html = () => document.documentElement;
const family = () => html().style.getPropertyValue('--hx-font-family');

describe('provideHxSettings', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    TestBed.resetTestingModule();
    html().removeAttribute('style');
    html().classList.remove('app-dark');
  });

  it('registers the page "Appearance" in the first group, and "General" without pages', () => {
    const { registry } = setup();

    expect(
      registry.groups().map((g) => [g.id, g.title, g.order, g.pages.map((p) => p.title)]),
    ).toEqual([
      ['appearance-behavior', 'Appearance & Behavior', 0, ['Appearance']],
      ['general', 'General', 1000, []],
    ]);
    expect(sections().map((s) => [s.title, s.items.map((i) => i.label)])).toEqual([
      ['Theme', ['Theme', 'Density']],
      ['Fonts', ['UI font family', 'UI font size']],
    ]);
    expect(item('theme', 'segmented').options.map((o) => o.label)).toEqual([
      'Light',
      'Dark',
      'System',
    ]);
    expect(item('density', 'segmented').options.map((o) => o.label)).toEqual([
      'Comfortable',
      'Compact',
    ]);
    expect(item('ui-font-family', 'text').placeholder).toBe('Default');
    expect(item('ui-font-size', 'number')).toMatchObject({ min: 10, max: 24 });
  });

  it('works without options and without a storage key', async () => {
    setup(undefined, {});

    await change('ui-font-size', 18);

    expect(html().style.fontSize).toBe('18px');
    expect(localStorage.length).toBe(0);
  });

  it('lists an app group with order 100 between the shared groups', () => {
    const { registry } = setup();
    registry.registerGroup({ id: 'app', title: 'App', order: 100 });

    expect(registry.groups().map((g) => g.id)).toEqual(['appearance-behavior', 'app', 'general']);
  });

  it('switches HxTheme.mode with the theme item', async () => {
    const { theme } = setup();

    for (const mode of ['dark', 'light', 'system']) {
      await change('theme', mode);

      expect(theme.mode()).toBe(mode);
      expect(item('theme', 'segmented').get()).toBe(mode);
    }
  });

  it('applies the density and the fonts, and keeps them for the next injector', async () => {
    const first = setup();
    await change('density', 'compact');
    await change('ui-font-family', '  Fira Sans ');
    await change('ui-font-size', 18);

    expect(first.theme.density()).toBe('compact');
    expect(family()).toBe('Fira Sans');
    expect(html().style.fontSize).toBe('18px');
    expect(stored()).toMatchObject({
      density: 'compact',
      uiFontFamily: 'Fira Sans',
      uiFontSize: 18,
    });

    TestBed.resetTestingModule();
    expect(family()).toBe('');
    expect(html().style.fontSize).toBe('');

    const next = setup();
    expect(next.theme.density()).toBe('compact');
    expect(item('density', 'segmented').get()).toBe('compact');
    expect(item('ui-font-family', 'text').get()).toBe('Fira Sans');
    expect(item('ui-font-size', 'number').get()).toBe(18);
    expect(family()).toBe('Fira Sans');
    expect(html().style.fontSize).toBe('18px');
  });

  it('keeps the fonts when HxTheme writes its state under the same key', async () => {
    setup();
    await change('ui-font-size', 16);
    await change('theme', 'dark');

    expect(stored()).toMatchObject({ mode: 'dark', uiFontSize: 16 });
  });

  it('keeps the fonts under fontStorageKey when it is given', async () => {
    const options = { fontStorageKey: 'app-fonts' };
    setup(options);
    await change('ui-font-family', 'serif');

    expect(stored('app-fonts')).toEqual({ uiFontFamily: 'serif' });
    expect(stored().uiFontFamily).toBeUndefined();

    setup(options);
    expect(family()).toBe('serif');
  });

  it('shows the size of the density and writes none to <html> while no size is chosen', async () => {
    setup();
    expect(item('ui-font-size', 'number').get()).toBe(14);

    await change('density', 'compact');

    expect(item('ui-font-size', 'number').get()).toBe(13);
    expect(html().style.fontSize).toBe('');
    expect(family()).toBe('');
  });

  it('leaves a font size the app set on <html> alone', () => {
    html().style.fontSize = '15px';
    setup();
    TestBed.resetTestingModule();

    expect(html().style.fontSize).toBe('15px');
  });

  it('goes back to the default font with an empty family', async () => {
    setup();
    await change('ui-font-family', 'serif');
    await change('ui-font-family', '');

    expect(family()).toBe('');
    expect(stored().uiFontFamily).toBe('');
  });

  it.each([
    [9, 10],
    [10, 10],
    [24, 24],
    [40, 24],
  ])('applies the font size %i as %i', async (size, applied) => {
    setup();
    await change('ui-font-size', size);

    expect(item('ui-font-size', 'number').get()).toBe(applied);
    expect(html().style.fontSize).toBe(`${applied}px`);
  });

  it.each([0, Number.NaN])('ignores the font size %s', async (size) => {
    setup();
    await change('ui-font-size', size);

    expect(item('ui-font-size', 'number').get()).toBe(14);
    expect(html().style.fontSize).toBe('');
  });

  it.each(['not json', '7', '{"uiFontFamily":3,"uiFontSize":"big"}'])(
    'starts from the defaults with the stored value %s',
    (value) => {
      localStorage.setItem('app-fonts', value);
      setup({ fontStorageKey: 'app-fonts' });

      expect(item('ui-font-family', 'text').get()).toBe('');
      expect(item('ui-font-size', 'number').get()).toBe(14);
      expect(html().style.fontSize).toBe('');
    },
  );

  it('touches neither <html> nor the storage on the server', async () => {
    localStorage.setItem(KEY, '{"uiFontSize":20}');
    setup(undefined, { storageKey: KEY }, [{ provide: PLATFORM_ID, useValue: 'server' }]);
    await change('ui-font-size', 18);

    expect(html().style.fontSize).toBe('');
    expect(stored()).toEqual({ uiFontSize: 20 });
  });

  it('lists the extra sections after the built-in ones, as they are now', () => {
    const extra = signal([{ id: 'scheme', title: 'Color scheme', items: [] }]);
    setup({ appearance: { extraSections: extra } });

    expect(sections().map((s) => s.id)).toEqual(['theme', 'fonts', 'scheme']);

    extra.set([{ id: 'terminal', title: 'Terminal font', items: [] }]);
    expect(sections().map((s) => s.id)).toEqual(['theme', 'fonts', 'terminal']);
  });

  it('hides the density item with density: false', () => {
    setup({ appearance: { density: false } });

    expect(sections()[0].items.map((i) => i.id)).toEqual(['theme']);
  });

  it('shows the page in hx-settings-view', async () => {
    setup();
    const fixture = TestBed.createComponent(HxSettingsView);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent;

    expect(text).toContain('Appearance');
    expect(text).toContain('UI font size');
  });

  describe('with a store', () => {
    /** The settings file of an app: one signal for all values, as it is loaded. */
    function settingsFile() {
      const file = signal({
        mode: 'dark' as HxColorMode,
        family: 'serif',
        size: 16,
        density: 'compact' as HxDensity | null,
      });
      const patch = (value: Partial<ReturnType<typeof file>>) =>
        file.update((old) => ({ ...old, ...value }));
      const store: HxAppearanceStore = {
        mode: () => file().mode,
        setMode: (mode) => patch({ mode }),
        uiFontFamily: () => file().family,
        setUiFontFamily: (family) => patch({ family }),
        uiFontSize: () => file().size,
        setUiFontSize: (size) => patch({ size }),
        density: () => file().density,
        setDensity: (density) => patch({ density }),
      };
      return { file, patch, store };
    }

    const untouched = '{"mode":"light","uiFontSize":22}';

    it('applies the store at start-up and writes only to it', async () => {
      localStorage.setItem(KEY, untouched);
      const { file, store } = settingsFile();
      const { theme } = setup({ appearance: { store }, fontStorageKey: 'app-fonts' });

      expect([theme.mode(), theme.density(), family(), html().style.fontSize]).toEqual([
        'dark',
        'compact',
        'serif',
        '16px',
      ]);

      await change('theme', 'system');
      await change('density', 'comfortable');
      await change('ui-font-family', 'cursive');
      await change('ui-font-size', 12);

      expect(file()).toEqual({
        mode: 'system',
        density: 'comfortable',
        family: 'cursive',
        size: 12,
      });
      expect([theme.mode(), theme.density(), family(), html().style.fontSize]).toEqual([
        'system',
        'comfortable',
        'cursive',
        '12px',
      ]);
      expect(localStorage.getItem(KEY)).toBe(untouched);
      expect(localStorage.getItem('app-fonts')).toBeNull();
    });

    it('follows a change of the store from outside', () => {
      const { patch, store } = settingsFile();
      const { theme } = setup({ appearance: { store } });

      patch({ mode: 'light', density: null, family: '', size: 20 });
      TestBed.tick();

      expect(item('theme', 'segmented').get()).toBe('light');
      expect(item('density', 'segmented').get()).toBe('comfortable');
      expect(item('ui-font-family', 'text').get()).toBe('');
      expect(item('ui-font-size', 'number').get()).toBe(20);
      expect([theme.mode(), theme.density(), family(), html().style.fontSize]).toEqual([
        'light',
        'comfortable',
        '',
        '20px',
      ]);
      expect(localStorage.getItem(KEY)).toBeNull();
    });

    it('keeps a fixed scheme until the stored mode changes, and shows the stored mode', () => {
      const { patch, store } = settingsFile();
      const { theme } = setup({ appearance: { store } });

      theme.setDark(false);
      patch({ size: 18 });
      TestBed.tick();

      expect(theme.mode()).toBe('light');
      expect(item('theme', 'segmented').get()).toBe('dark');

      patch({ mode: 'system' });
      TestBed.tick();
      expect(theme.mode()).toBe('system');
    });

    it('has no density item for a store without density', () => {
      const { density: _density, setDensity: _setDensity, ...store } = settingsFile().store;
      const { theme } = setup({ appearance: { store } });

      expect(sections()[0].items.map((i) => i.id)).toEqual(['theme']);
      expect(theme.density()).toBe('comfortable');
    });

    it('calls a store function once, in the injection context of the setup', () => {
      const { store } = settingsFile();
      const Token = new InjectionToken<string>('Token', { providedIn: 'root', factory: () => 'x' });
      let injected = '';
      const factory = vi.fn<() => HxAppearanceStore>(() => {
        injected = inject(Token);
        return store;
      });
      const { theme } = setup({ appearance: { store: factory } });

      expect(factory).toHaveBeenCalledTimes(1);
      expect(injected).toBe('x');
      expect(theme.mode()).toBe('dark');
      expect(localStorage.getItem(KEY)).toBeNull();
    });
  });
});
