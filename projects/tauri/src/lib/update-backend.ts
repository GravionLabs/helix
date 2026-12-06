import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { HX_UPDATE_BACKEND, type HxUpdateBackend, noopUpdateBackend } from '@gravionlabs/helix-app';

/** True inside a Tauri webview. */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** Tauri rejects a command with a plain string; the update service shows the message of an `Error`. */
function asError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

/**
 * The backend on the commands `update_check` and `update_install` of `tauri-plugin-helix`, which the app
 * registers in Rust. `@tauri-apps/api/core` is loaded on first use. The command restarts the app after the
 * install, so `relaunch` has nothing left to do.
 */
export function tauriUpdateBackend(): HxUpdateBackend {
  return {
    async check() {
      const { invoke } = await import('@tauri-apps/api/core');
      try {
        const update = await invoke<{
          version: string;
          notes?: string | null;
          date?: string | null;
        } | null>('plugin:helix|update_check');
        if (!update) return null;
        return { version: update.version, notes: update.notes ?? null, date: update.date ?? null };
      } catch (e) {
        throw asError(e);
      }
    },
    async install(onProgress) {
      const { Channel, invoke } = await import('@tauri-apps/api/core');
      const channel = new Channel<number | null>();
      channel.onmessage = (percent) => onProgress?.(percent);
      try {
        await invoke('plugin:helix|update_install', { onProgress: channel });
      } catch (e) {
        throw asError(e);
      }
    },
    async relaunch() {
      // The app restarted when `update_install` finished.
    },
  };
}

/** The backend for the current environment. */
export function defaultUpdateBackend(): HxUpdateBackend {
  return isTauri() ? tauriUpdateBackend() : noopUpdateBackend;
}

/**
 * Let `HxUpdateService` update the app through Tauri; outside Tauri it stays a no-op. Without this provider
 * no update is ever found.
 */
export function provideTauriUpdater(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HX_UPDATE_BACKEND, useFactory: defaultUpdateBackend },
  ]);
}
