import { type EnvironmentProviders, type Provider, makeEnvironmentProviders } from '@angular/core';
import { isTauri } from '../update-backend';
import { HxCommandError } from './command-error';
import { HX_IPC_CHANNEL, HX_IPC_INVOKE, HX_IPC_LISTEN } from './ipc';
import type { HxSampleBackend } from './sample-backend';
import { tauriChannel, tauriListen } from './tauri-ipc';

export interface HxIpcOptions {
  /** The backend for a browser: the backend, or a function that loads it (a lazy chunk). Never called inside Tauri. */
  readonly sample?: HxSampleBackend | (() => Promise<HxSampleBackend>);
  /** Put the backend on `window.__hxIpc` for a screenshot or end-to-end script. */
  readonly expose?: boolean;
}

declare global {
  interface Window {
    __hxIpc?: HxSampleBackend;
  }
}

/**
 * Choose the IPC at startup. Inside Tauri the tokens are the Tauri ones. Outside, they answer from `sample`;
 * without it every command rejects with an error that says the app runs outside Tauri.
 */
export function provideHxIpc(options: HxIpcOptions = {}): EnvironmentProviders {
  if (isTauri()) return makeEnvironmentProviders([]);
  const { sample, expose } = options;
  let pending: Promise<HxSampleBackend> | undefined;
  const backend = (): Promise<HxSampleBackend> => {
    pending ??= Promise.resolve(typeof sample === 'function' ? sample() : sample).then((b) => {
      if (!b) throw new Error('No sample backend');
      if (expose && typeof window !== 'undefined') window.__hxIpc = b;
      return b;
    });
    return pending;
  };
  if (expose && sample && typeof sample !== 'function' && typeof window !== 'undefined') {
    window.__hxIpc = sample;
  }

  const providers: Provider[] = sample
    ? [
        {
          provide: HX_IPC_INVOKE,
          useValue: async <T>(command: string, args?: Record<string, unknown>) =>
            (await backend()).invoke<T>(command, args),
        },
        {
          provide: HX_IPC_LISTEN,
          useValue: async <T>(event: string, handler: (payload: T) => void) =>
            (await backend()).listen<T>(event, handler),
        },
        {
          provide: HX_IPC_CHANNEL,
          useValue: async <T>(onMessage: (message: T) => void) =>
            (await backend()).channel<T>(onMessage),
        },
      ]
    : [
        {
          provide: HX_IPC_INVOKE,
          useValue: async (command: string): Promise<never> => {
            throw new HxCommandError(
              command,
              'outside-tauri',
              `The command "${command}" cannot run: the app runs outside Tauri and has no sample backend`,
            );
          },
        },
        { provide: HX_IPC_LISTEN, useValue: tauriListen },
        { provide: HX_IPC_CHANNEL, useValue: tauriChannel },
      ];
  return makeEnvironmentProviders(providers);
}
