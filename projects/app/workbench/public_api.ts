/*
 * Public API Surface of @gravionlabs/helix-app/workbench
 *
 * The frames for desktop and phone (ADR 0041; ADR 0036, Entry points): app shell, activity bar, status bar and mobile shell. This
 * entry imports the main entry `@gravionlabs/helix-app` by its package name; the main entry imports nothing
 * of it, so an app that uses only the view contract, the platform switch and the settings does not load
 * the frames.
 */

export * from './activity-bar/activity-bar';
export * from './app-shell/app-shell';
export * from './app-shell/app-toolbar';
export * from './layout-state/layout-state-binding';
export * from './mobile-shell/bottom-bar';
export * from './mobile-shell/mobile-shell';
export * from './status-bar/status-app-version';
export * from './status-bar/status-bar';
export * from './status-bar/status-item';
export * from './status-bar/status-update';
export * from './status-bar/status-version';
export * from './status-bar/status-zoom';
