import type { HxColorMode, HxDensity } from '@gravionlabs/helix-ui';
import type { HxAppearanceStore } from './provide-settings';
import type { HxSettingsStore } from './settings-store';

/** The keys of `T` whose values are of type `V`. */
type KeysOf<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T];

/** The names of the appearance settings in `T`; each one that is left out has its default name. */
export interface HxAppearanceKeys<T extends object> {
  /** Default `mode`. */
  readonly mode?: KeysOf<T, HxColorMode>;
  /** Default `uiFontFamily`. */
  readonly uiFontFamily?: KeysOf<T, string>;
  /** Default `uiFontSize`. */
  readonly uiFontSize?: KeysOf<T, number>;
  /** Default `density`. */
  readonly density?: KeysOf<T, HxDensity | null>;
}

/**
 * The Appearance page's store on an `HxSettingsStore`: the four settings are read and written as keys of `T`.
 * Without a density key in `T` the result has no `density`, so the page shows no density item.
 *
 * ```ts
 * provideHxSettings({ appearance: { store: () => hxAppearanceStore(inject(AppSettings)) } })
 * ```
 */
export function hxAppearanceStore<T extends object>(
  store: HxSettingsStore<T>,
  keys: HxAppearanceKeys<T> = {},
): HxAppearanceStore {
  const name = <V>(key: keyof HxAppearanceKeys<T>) => (keys[key] ?? key) as keyof T & string as V;
  const mode = store.select(name<keyof T>('mode')) as () => HxColorMode;
  const uiFontFamily = store.select(name<keyof T>('uiFontFamily')) as () => string;
  const uiFontSize = store.select(name<keyof T>('uiFontSize')) as () => number;
  const put = (key: keyof T, value: unknown): void => store.set(key, value as T[keyof T]);

  const base: HxAppearanceStore = {
    mode,
    setMode: (value) => put(name('mode'), value),
    uiFontFamily,
    setUiFontFamily: (value) => put(name('uiFontFamily'), value),
    uiFontSize,
    setUiFontSize: (value) => put(name('uiFontSize'), value),
  };

  const densityKey = name<keyof T>('density');
  if (!(densityKey in store.value())) return base;
  return {
    ...base,
    density: store.select(densityKey) as () => HxDensity | null,
    setDensity: (value) => put(densityKey, value),
  };
}
