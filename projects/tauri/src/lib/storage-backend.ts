import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  HX_STORAGE_BACKEND,
  type HxStorageBackend,
  type HxStorageRead,
} from '@gravionlabs/helix-app';
import { toCommandError } from './ipc/command-error';
import { isTauri } from './update-backend';

/**
 * The storage backend on the commands `storage_read` and `storage_write` of `tauri-plugin-helix`, which the app
 * registers in Rust and allows with `helix:default`: the document `key` is the file `<key>.json` in the app
 * config directory. `@tauri-apps/api/core` is loaded on first use. A failed command rejects with an
 * `HxCommandError`.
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
