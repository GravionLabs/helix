/*
 * Public API Surface of @gravionlabs/helix-desktop
 *
 * The desktop frame (ADR 0005). This entry imports nothing from `@tauri-apps/*`; the Tauri bindings are in
 * the secondary entry point `@gravionlabs/helix-desktop/tauri`.
 */

export const HELIX_DESKTOP_VERSION = '0.1.0';

export * from './lib/activity-bar/activity-bar';
export * from './lib/app-shell/app-shell';
export * from './lib/app-shell/app-toolbar';
export * from './lib/mobile-shell/bottom-bar';
export * from './lib/mobile-shell/mobile-shell';
export * from './lib/platform';
export * from './lib/settings/provide-settings';
export * from './lib/settings/settings-model';
export * from './lib/settings/settings-registry';
export * from './lib/settings/settings-view';
export * from './lib/status-bar/status-bar';
export * from './lib/status-bar/status-item';
export * from './lib/status-bar/status-version';
export * from './lib/status-bar/status-zoom';
export * from './lib/view';
export * from './lib/window';
