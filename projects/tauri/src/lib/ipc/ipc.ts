import { InjectionToken } from '@angular/core';
import { tauriChannel, tauriInvoke, tauriListen } from './tauri-ipc';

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
  factory: (): HxInvokeFn => tauriInvoke,
});

/** Listens to a Tauri event. */
export const HX_IPC_LISTEN = new InjectionToken<HxListenFn>('HX_IPC_LISTEN', {
  providedIn: 'root',
  factory: (): HxListenFn => tauriListen,
});

/** Opens a Tauri channel. */
export const HX_IPC_CHANNEL = new InjectionToken<HxChannelFn>('HX_IPC_CHANNEL', {
  providedIn: 'root',
  factory: (): HxChannelFn => tauriChannel,
});
