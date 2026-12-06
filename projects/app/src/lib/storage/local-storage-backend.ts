import { type HxStorageBackend, parseStored } from './storage-model';

export interface HxLocalStorageOptions {
  /** Put in front of every key, e.g. `my-app.`. By default empty. */
  readonly prefix?: string;
}

/**
 * Keeps each document in the `localStorage` entry `<prefix><key>`; `watch` reports changes of other tabs. With
 * blocked storage every document is missing and `write` rejects.
 */
export function hxLocalStorageBackend(
  options: HxLocalStorageOptions = {},
): Required<HxStorageBackend> {
  return localStorageBackend(() => globalThis.window ?? null, options.prefix);
}

/** `hxLocalStorageBackend()` on the window `view` returns, which is asked on every use. */
export function localStorageBackend(
  view: () => Window | null,
  prefix = '',
): Required<HxStorageBackend> {
  /** `null` when there is no storage or the browser blocks it. */
  const storage = (): Storage | null => {
    try {
      return view()?.localStorage ?? null;
    } catch {
      return null;
    }
  };

  return {
    read: async (key) => {
      let text: string | null;
      try {
        text = storage()?.getItem(prefix + key) ?? null;
      } catch {
        text = null;
      }
      return parseStored(text);
    },
    write: async (key, value) => {
      const target = storage();
      if (!target) throw new Error('localStorage is not available');
      target.setItem(prefix + key, JSON.stringify(value));
    },
    watch: (key, listener) => {
      const target = view();
      const onStorage = (event: StorageEvent) => {
        // sessionStorage raises the same event
        if (event.storageArea && event.storageArea !== storage()) return;
        // the key of `localStorage.clear()` is null
        if (event.key === null || event.key === prefix + key) listener();
      };
      target?.addEventListener('storage', onStorage);
      return () => target?.removeEventListener('storage', onStorage);
    },
  };
}
