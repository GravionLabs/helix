/*
 * Public API Surface of @gravionlabs/helix-app/tauri
 *
 * The only entry that may import `@tauri-apps/*` (`pnpm lint:no-tauri`). Those packages are optional peer
 * dependencies, so a consumer of the main entry installs none of them. Outside Tauri everything
 * resolves to a no-op.
 */

export const HELIX_DESKTOP_TAURI = true;

export * from './platform';
export * from './update-backend';
export * from './version';
