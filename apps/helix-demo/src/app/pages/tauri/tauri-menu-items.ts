import type { HxRouteMenuItem } from '@gravionlabs/helix-app/web';

/**
 * Menu metadata for the Tauri section.
 * No component imports — safe to include in the main bundle.
 * `tauri.routes.ts` uses this same array to generate Angular routes.
 */
export const TAURI_MENU_ITEMS: HxRouteMenuItem[] = [
  { label: 'IPC', icon: 'pi pi-fw pi-arrow-right-arrow-left', path: 'ipc' },
];
