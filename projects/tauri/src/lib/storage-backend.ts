import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  HX_STORAGE_BACKEND,
  type HxStorageBackend,
  type HxStorageRead,
} from '@gravionlabs/helix-app';
import { toCommandError } from './ipc/command-error';
import { isTauri } from './update-backend';

/**
 * The storage backend on the storage commands of `tauri-plugin-helix`, which the app registers in Rust and
 * allows with `helix:default`: the document `key` is the file `<key>.json` in the app config directory.
 * `@tauri-apps/api` is loaded on first use. A failed read or write rejects with an `HxCommandError`; a failed
 * `watch` is logged to the console and reports nothing.
 */
export function tauriStorageBackend(): HxStorageBackend {
  return {
    async read(key) {
      return parseDocument(await command<string | null>('plugin:helix|storage_read', { key }));
    },
    async write(key, value) {
      const content = `${JSON.stringify(value, null, 2)}\n`;
      await command('plugin:helix|storage_write', { key, content });
    },
    watch,
  };
}

/**
 * Keep the documents of `HX_STORAGE_BACKEND`, such as the settings, in files inside Tauri; outside Tauri the
 * default of helix-app (`localStorage`) stays.
 */
export function provideHxTauriStorage(): EnvironmentProviders {
  return makeEnvironmentProviders(
    isTauri() ? [{ provide: HX_STORAGE_BACKEND, useFactory: tauriStorageBackend }] : [],
  );
}

/** The number of active `watch` calls per key: the plugin knows only whether this webview watches a key. */
const watches = new Map<string, number>();
/** The running `storage_watch` or `storage_unwatch`: the plugin may run two at once in any order. */
let switching = Promise.resolve();

function watch(key: string, listener: () => void): () => void {
  let stopped = false;
  const listening = listenToChanges((changed) => {
    if (!stopped && changed === key) listener();
  }).catch(logError);
  const count = watches.get(key) ?? 0;
  watches.set(key, count + 1);
  // The event first, so that no report is missed.
  if (count === 0) switchWatch('plugin:helix|storage_watch', key, listening);

  return () => {
    if (stopped) return;
    stopped = true;
    const unlistened = listening.then((unlisten) => unlisten?.()).catch(logError);
    const left = (watches.get(key) ?? 1) - 1;
    if (left > 0) {
      watches.set(key, left);
    } else {
      watches.delete(key);
      switchWatch('plugin:helix|storage_unwatch', key, unlistened);
    }
  };
}

function switchWatch(name: string, key: string, after: Promise<unknown>): void {
  switching = Promise.all([switching, after])
    .then(() => command<void>(name, { key }))
    .catch(logError);
}

async function listenToChanges(handler: (key: string) => void): Promise<() => void> {
  const { listen } = await import('@tauri-apps/api/event');
  return await listen<{ key: string }>('helix://storage-changed', ({ payload }) =>
    handler(payload.key),
  );
}

function logError(error: unknown): void {
  console.error(error);
}

async function command<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  try {
    return await invoke<T>(name, args);
  } catch (e) {
    throw toCommandError(name, e);
  }
}

function parseDocument(text: string | null): HxStorageRead {
  if (text === null) return { state: 'missing' };
  try {
    const value: unknown = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? { state: 'ok', value: value as Record<string, unknown> }
      : { state: 'damaged' };
  } catch {
    return { state: 'damaged' };
  }
}
