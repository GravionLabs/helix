import { InjectionToken } from '@angular/core';
import { toCommandError } from './command-error';

declare const MESSAGE: unique symbol;

/** The frontend end of a Tauri channel. Opaque: pass it to a command as an argument. */
export interface HxIpcChannel<T> {
  readonly id: number;
  readonly [MESSAGE]?: T;
}

/** Call a command of the backend. */
export type HxInvokeFn = <T>(command: string, args?: Record<string, unknown>) => Promise<T>;

/** Listen to an event of the backend; the result stops the listener. */
export type HxListenFn = <T>(event: string, handler: (payload: T) => void) => Promise<() => void>;

/** Open a channel; `onMessage` gets what the command that receives the channel sends. */
export type HxChannelFn = <T>(onMessage: (message: T) => void) => Promise<HxIpcChannel<T>>;

/** Calls a Tauri command. A failure, also a call outside Tauri, rejects with `HxCommandError`. */
export const HX_IPC_INVOKE = new InjectionToken<HxInvokeFn>('HX_IPC_INVOKE', {
  providedIn: 'root',
  factory: (): HxInvokeFn => async (command, args) => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke(command, args);
    } catch (reason) {
      throw toCommandError(command, reason);
    }
  },
});

/** Listens to a Tauri event. */
export const HX_IPC_LISTEN = new InjectionToken<HxListenFn>('HX_IPC_LISTEN', {
  providedIn: 'root',
  factory:
    (): HxListenFn =>
    async <T>(event: string, handler: (payload: T) => void) => {
      const { listen } = await import('@tauri-apps/api/event');
      return await listen<T>(event, ({ payload }) => handler(payload));
    },
});

/** Opens a Tauri channel. */
export const HX_IPC_CHANNEL = new InjectionToken<HxChannelFn>('HX_IPC_CHANNEL', {
  providedIn: 'root',
  factory:
    (): HxChannelFn =>
    async <T>(onMessage: (message: T) => void): Promise<HxIpcChannel<T>> => {
      const { Channel } = await import('@tauri-apps/api/core');
      const channel = new Channel<T>();
      channel.onmessage = onMessage;
      return channel;
    },
});
