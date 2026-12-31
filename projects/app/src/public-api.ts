/*
 * Public API Surface of @gravionlabs/helix-app
 *
 * The view contract, the platform switch, the window, the settings, the commands and their shortcuts, the
 * storage backends, the layout state, the zoom, the app info, the update service, the release notes and the
 * status bar (ADR 0005, ADR 0036, ADR 0051). This entry imports
 * nothing from `@tauri-apps/*` and nothing of the frame components: those are in
 * `@gravionlabs/helix-tauri` and in the secondary entry points `/workbench` and `/web` of this package.
 */

export const HELIX_DESKTOP_VERSION = '0.1.0';

export * from './lib/app-info';
export * from './lib/commands/command-registry';
export * from './lib/commands/command-palette';
export * from './lib/commands/palette-button';
export * from './lib/commands/palette-registry';
export * from './lib/editor-area/editor-area';
export * from './lib/editor-area/editor-layout';
export {
  type HxEditorState,
  type HxEditorStateParseOptions,
  parseHxEditorState,
} from './lib/editor-area/editor-state';
export * from './lib/editor-area/editor-tabs';
export * from './lib/layout/layout-state';
export * from './lib/list/grouped-list';
export * from './lib/platform';
export * from './lib/release-notes/release-notes-backend';
export type {
  HxReleaseNotesOptions,
  HxReleaseNotesTexts,
} from './lib/release-notes/release-notes-options';
export * from './lib/release-notes/release-notes.service';
export * from './lib/settings/appearance-store';
export * from './lib/settings/provide-settings';
export * from './lib/settings/settings-model';
export * from './lib/settings/settings-registry';
export * from './lib/settings/settings-store';
export * from './lib/settings/settings-view';
export * from './lib/shortcuts/shortcut-bindings';
export * from './lib/shortcuts/shortcut-dispatch';
export * from './lib/shortcuts/shortcut-registry';
export * from './lib/shortcuts/shortcut-settings';
export {
  hxLocalStorageBackend,
  type HxLocalStorageOptions,
} from './lib/storage/local-storage-backend';
export * from './lib/status-bar/status-app-version';
export * from './lib/status-bar/status-bar';
export * from './lib/status-bar/status-item';
export * from './lib/status-bar/status-update';
export * from './lib/status-bar/status-version';
export * from './lib/status-bar/status-zoom';
export * from './lib/storage/memory-storage-backend';
export * from './lib/storage/storage-backend';
export type { HxStorageBackend, HxStorageRead } from './lib/storage/storage-model';
export * from './lib/storage/storage-writer';
export * from './lib/update/provide-update-settings';
export * from './lib/update/update.service';
export * from './lib/update/update-backend';
export * from './lib/view';
export * from './lib/view-outlet/view-outlet';
export * from './lib/window';
export * from './lib/zoom/zoom';
export * from './lib/zoom/zoom-backend';
