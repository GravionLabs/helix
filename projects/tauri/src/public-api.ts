/*
 * Public API Surface of @gravionlabs/helix-tauri
 *
 * The only library that may import `@tauri-apps/*` (`pnpm lint:no-tauri`, ADR 0036). The plugins are loaded
 * on first use; outside Tauri everything resolves to a no-op.
 */

export const HELIX_TAURI_VERSION = '0.1.0';

export * from './lib/platform';
export * from './lib/update-backend';
export * from './lib/version';
