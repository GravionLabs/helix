/*
 * Public API Surface of @gravionlabs/helix-tauri
 *
 * The only library that may import `@tauri-apps/*` (`pnpm lint:no-tauri`, ADR 0036). The plugins are loaded
 * on first use; outside Tauri everything but the IPC tokens resolves to a no-op.
 */

export const HELIX_TAURI_VERSION = '0.1.0';

export * from './lib/app-info';
export { HxCommandError, isHxCommandError } from './lib/ipc/command-error';
export { eventSignal, type HxEventSignalOptions } from './lib/ipc/event-signal';
export * from './lib/ipc/ipc';
export { provideHxIpc, type HxIpcOptions } from './lib/ipc/provide-ipc';
export {
  HxUnansweredCommandError,
  hxSampleBackend,
  type HxSampleAnswer,
  type HxSampleBackend,
  type HxSampleBackendOptions,
} from './lib/ipc/sample-backend';
export {
  HxIpcRegistry,
  type HxIpcAnswer,
  type HxIpcCall,
  type HxIpcFailure,
  type HxIpcRegistryChannel,
} from './lib/ipc/registry';
export * from './lib/platform';
export * from './lib/release-notes-backend';
export * from './lib/storage-backend';
export * from './lib/update-backend';
export * from './lib/version';
export * from './lib/zoom-backend';
