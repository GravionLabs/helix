import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  computed,
  DestroyRef,
  type EnvironmentProviders,
  effect,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  signal,
  untracked,
} from '@angular/core';
import { HX_THEME_OPTIONS, type HxColorMode, type HxDensity, HxTheme } from '@gravionlabs/helix-ui';
import type { HxSettingItem, HxSettingsSection } from './settings-model';
import { HX_SETTINGS_GROUP_APPEARANCE, HxSettingsRegistry } from './settings-registry';

/** The id of the page "Appearance" in the group "Appearance & Behavior". */
export const HX_SETTINGS_PAGE_APPEARANCE = 'appearance';

const FONT_SIZE_MIN = 10;
const FONT_SIZE_MAX = 24;
/** The root font sizes of the densities (docs/THEMING.md), shown while no size is chosen. */
const DENSITY_FONT_SIZE: Record<HxDensity, number> = { comfortable: 14, compact: 13 };
const FONT_FAMILY_VARIABLE = '--hx-font-family';

/**
 * Where the values of the Appearance page are kept, for an app with a settings file of its own. The getters are
 * signals, so a change from outside (the file is loaded again) updates the page and the theme.
 */
export interface HxAppearanceStore {
  readonly mode: () => HxColorMode;
  setMode(mode: HxColorMode): void | Promise<void>;
  /** An empty string: the font of the app. */
  readonly uiFontFamily: () => string;
  setUiFontFamily(family: string): void | Promise<void>;
  /** The root font size in px, applied from 10 to 24. */
  readonly uiFontSize: () => number;
  setUiFontSize(size: number): void | Promise<void>;
  /** `null`: the density of the theme preset. Without `density` and `setDensity` the page has no density item. */
  readonly density?: () => HxDensity | null;
  setDensity?(density: HxDensity): void | Promise<void>;
}

export interface HxAppearanceOptions {
  /**
   * Keeps the values instead of `HxTheme`: the page reads and writes only the store, its values are applied to
   * `HxTheme` and the font variables, and nothing is written to `HxTheme`'s `storageKey`. A function is called
   * in the injection context of the setup, so it can `inject()` the app's settings: `() => hxAppearanceStore(inject(AppSettings))`.
   */
  readonly store?: HxAppearanceStore | (() => HxAppearanceStore);
  /** Sections of the app on the Appearance page, after "Theme" and "Fonts". Read like `HxSettingsPage.sections`. */
  readonly extraSections?: () => readonly HxSettingsSection[];
  /** `false` hides the density item. */
  readonly density?: boolean;
}

export interface HxSettingsOptions {
  readonly appearance?: HxAppearanceOptions;
  /**
   * Where the font settings are remembered (localStorage) without a `store`; by default the `storageKey` of
   * `HxTheme`. Without either, they are not remembered.
   */
  readonly fontStorageKey?: string;
}

/** The fonts to apply; `size` is `null` while none is chosen. */
interface Fonts {
  readonly family: () => string;
  readonly size: () => number | null;
}

/**
 * Registers the shared settings (ADR 0014): the page "Appearance" (theme, density, UI font) in the group
 * "Appearance & Behavior". The group "General" has no page of its own; apps add pages to it. The remembered
 * values are applied at start-up.
 *
 * ```ts
 * providers: [provideHxTheme({ storageKey: 'my-app-theme' }), provideHxSettings()]
 * ```
 */
export function provideHxSettings(options: HxSettingsOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([provideEnvironmentInitializer(() => setUp(options))]);
}

function setUp(options: HxSettingsOptions): void {
  const theme = inject(HxTheme);
  const registry = inject(HxSettingsRegistry);
  const appearance = options.appearance ?? {};
  const custom = typeof appearance.store === 'function' ? appearance.store() : appearance.store;
  let store: HxAppearanceStore;
  let fonts: Fonts;
  if (custom) {
    store = custom;
    fonts = { family: () => custom.uiFontFamily(), size: () => custom.uiFontSize() };
    theme.stopRemembering();
    applyToTheme(custom, theme);
  } else {
    const key = options.fontStorageKey ?? inject(HX_THEME_OPTIONS).storageKey ?? null;
    ({ store, fonts } = themeStore(theme, key));
  }
  applyFonts(fonts);

  const items = appearanceSections(store, theme, appearance.density !== false);
  const unregister = registry.registerPage({
    id: HX_SETTINGS_PAGE_APPEARANCE,
    group: HX_SETTINGS_GROUP_APPEARANCE,
    title: 'Appearance',
    order: 0,
    sections: () => [...items, ...(appearance.extraSections?.() ?? [])],
  });
  inject(DestroyRef).onDestroy(unregister);
}

function appearanceSections(
  store: HxAppearanceStore,
  theme: HxTheme,
  withDensity: boolean,
): readonly HxSettingsSection[] {
  const themeItems: HxSettingItem[] = [
    {
      id: 'theme',
      kind: 'segmented',
      label: 'Theme',
      keywords: ['color mode', 'dark mode'],
      options: [
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
        { value: 'system', label: 'System' },
      ],
      get: () => store.mode(),
      set: (value) => store.setMode(value as HxColorMode),
    },
  ];
  if (withDensity && store.density && store.setDensity) {
    themeItems.push({
      id: 'density',
      kind: 'segmented',
      label: 'Density',
      options: [
        { value: 'comfortable', label: 'Comfortable' },
        { value: 'compact', label: 'Compact' },
      ],
      get: () => store.density!() ?? theme.density(),
      set: (value) => store.setDensity!(value as HxDensity),
    });
  }
  return [
    { id: 'theme', title: 'Theme', items: themeItems },
    {
      id: 'fonts',
      title: 'Fonts',
      items: [
        {
          id: 'ui-font-family',
          kind: 'text',
          label: 'UI font family',
          placeholder: 'Default',
          get: () => store.uiFontFamily(),
          set: (value) => store.setUiFontFamily(value),
        },
        {
          id: 'ui-font-size',
          kind: 'number',
          label: 'UI font size',
          min: FONT_SIZE_MIN,
          max: FONT_SIZE_MAX,
          get: () => store.uiFontSize(),
          set: (value) => store.setUiFontSize(value),
        },
      ],
    },
  ];
}

/** The default store: mode and density are `HxTheme`'s, the fonts are kept under `key`. */
function themeStore(
  theme: HxTheme,
  key: string | null,
): { store: HxAppearanceStore; fonts: Fonts } {
  const view = inject(DOCUMENT).defaultView;
  const storage = isPlatformBrowser(inject(PLATFORM_ID)) && key ? { key, view } : null;

  /** What is under the key, with the values of others (`HxTheme`'s) that have to stay. */
  const read = (): Record<string, unknown> => {
    if (!storage) return {};
    try {
      const value: unknown = JSON.parse(storage.view?.localStorage.getItem(storage.key) ?? 'null');
      return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
    } catch {
      return {}; // blocked or damaged storage: start from the defaults
    }
  };
  const write = (name: 'uiFontFamily' | 'uiFontSize', value: string | number): void => {
    if (!storage) return;
    try {
      storage.view?.localStorage.setItem(storage.key, JSON.stringify({ ...read(), [name]: value }));
    } catch {
      // storage full or blocked: the choice just does not survive a reload
    }
  };

  const saved = read();
  const family = signal(typeof saved['uiFontFamily'] === 'string' ? saved['uiFontFamily'] : '');
  const size = signal(
    typeof saved['uiFontSize'] === 'number' ? clampSize(saved['uiFontSize']) : null,
  );
  const shownSize = computed(() => size() ?? DENSITY_FONT_SIZE[theme.density()]);

  return {
    fonts: { family, size },
    store: {
      mode: theme.mode,
      setMode: (mode) => theme.setMode(mode),
      density: theme.density,
      setDensity: (density) => theme.setDensity(density),
      uiFontFamily: family,
      setUiFontFamily: (value) => {
        family.set(value.trim());
        write('uiFontFamily', value.trim());
      },
      uiFontSize: shownSize,
      setUiFontSize: (value) => {
        const next = clampSize(value);
        if (next === null) return;
        size.set(next);
        write('uiFontSize', next);
      },
    },
  };
}

/**
 * Applies mode and density of a store to the theme. Each has its own `computed`, so only a change of that value
 * is applied: another change in the app's settings file does not undo a `setDark()` of a color scheme.
 */
function applyToTheme(store: HxAppearanceStore, theme: HxTheme): void {
  const mode = computed(() => store.mode());
  effect(() => {
    const value = mode();
    untracked(() => theme.setMode(value));
  });
  if (!store.density) return;
  const density = computed(() => store.density!());
  effect(() => {
    const value = density();
    untracked(() => theme.setDensity(value));
  });
}

/** Writes the fonts to `<html>` and takes back only what it has written. */
function applyFonts(fonts: Fonts): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  const style = inject(DOCUMENT).documentElement.style;
  let sized = false;
  let named = false;
  const setFamily = (family: string) => {
    if (family) style.setProperty(FONT_FAMILY_VARIABLE, family);
    else if (named) style.removeProperty(FONT_FAMILY_VARIABLE);
    named = family !== '';
  };
  const setSize = (size: number | null) => {
    if (size !== null) style.fontSize = `${size}px`;
    else if (sized) style.removeProperty('font-size');
    sized = size !== null;
  };
  const family = computed(() => fonts.family().trim());
  const size = computed(() => {
    const value = fonts.size();
    return value === null ? null : clampSize(value);
  });
  effect(() => setFamily(family()));
  effect(() => setSize(size()));
  inject(DestroyRef).onDestroy(() => {
    setFamily('');
    setSize(null);
  });
}

/** The size within the allowed range; `null` for what is no size (0, `NaN`). */
function clampSize(size: number): number | null {
  if (!Number.isFinite(size) || size <= 0) return null;
  return Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, size));
}
