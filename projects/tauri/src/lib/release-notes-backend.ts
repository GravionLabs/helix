import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  HX_RELEASE_NOTES_BACKEND,
  type HxReleaseNote,
  type HxReleaseNotesBackend,
  noopReleaseNotesBackend,
} from '@gravionlabs/helix-app';
import { toCommandError } from './ipc/command-error';
import { isTauri } from './update-backend';

/**
 * The release notes backend on the command `release_notes` of `tauri-plugin-helix`, which the app registers
 * in Rust with its repository and allows with `helix:default`. `@tauri-apps/api` is loaded on first use. A
 * failed command rejects with an `HxCommandError`.
 */
export function tauriReleaseNotesBackend(): HxReleaseNotesBackend {
  return {
    async list(since) {
      const command = 'plugin:helix|release_notes';
      const { invoke } = await import('@tauri-apps/api/core');
      try {
        return await invoke<HxReleaseNote[]>(command, { since });
      } catch (e) {
        throw toCommandError(command, e);
      }
    },
  };
}

/** The backend for the current environment. */
export function defaultReleaseNotesBackend(): HxReleaseNotesBackend {
  return isTauri() ? tauriReleaseNotesBackend() : noopReleaseNotesBackend;
}

/**
 * Let `HxReleaseNotesService` read the notes through Tauri; outside Tauri it lists nothing, as without this
 * provider.
 */
export function provideTauriReleaseNotes(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HX_RELEASE_NOTES_BACKEND, useFactory: defaultReleaseNotesBackend },
  ]);
}
