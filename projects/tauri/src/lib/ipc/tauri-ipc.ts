import { toCommandError } from './command-error';
import type { HxChannelFn, HxInvokeFn, HxIpcChannel, HxListenFn } from './ipc';

/** The Tauri implementations of the IPC tokens. Internal; `@tauri-apps/api` is loaded on the first call. */
export const tauriInvoke: HxInvokeFn = async (command, args) => {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke(command, args);
  } catch (reason) {
    throw toCommandError(command, reason);
  }
};

export const tauriListen: HxListenFn = async <T>(event: string, handler: (payload: T) => void) => {
  const { listen } = await import('@tauri-apps/api/event');
  return await listen<T>(event, ({ payload }) => handler(payload));
};

export const tauriChannel: HxChannelFn = async <T>(
  onMessage: (message: T) => void,
): Promise<HxIpcChannel<T>> => {
  const { Channel } = await import('@tauri-apps/api/core');
  const channel = new Channel<T>();
  channel.onmessage = onMessage;
  return channel;
};
