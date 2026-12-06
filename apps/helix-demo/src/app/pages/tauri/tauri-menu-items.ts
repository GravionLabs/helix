import type { HelixRouteMenuItem } from '@gravionlabs/helix-shell';

/**
 * Menu metadata for the Tauri section.
 * No component imports — safe to include in the main bundle.
 * `tauri.routes.ts` uses this same array to generate Angular routes.
 */
export const TAURI_MENU_ITEMS: HelixRouteMenuItem[] = [
  { label: 'IPC', icon: 'pi pi-fw pi-arrow-right-arrow-left', path: 'ipc' },
];
