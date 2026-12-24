import type { HelixRouteMenuItem } from '@gravionlabs/helix-shell';

/**
 * Menu metadata for the app section.
 * No component imports — safe to include in the main bundle.
 * `app.routes.ts` uses this same array to generate Angular routes.
 */
export const APP_MENU_ITEMS: HelixRouteMenuItem[] = [
  { label: 'Overview', icon: 'pi pi-fw pi-desktop', path: 'overview' },
  { label: 'Components', icon: 'pi pi-fw pi-th-large', path: 'components' },
  { label: 'Commands', icon: 'pi pi-fw pi-search', path: 'commands' },
  { label: 'Editor area', icon: 'pi pi-fw pi-clone', path: 'editor-area' },
  { label: 'Settings', icon: 'pi pi-fw pi-cog', path: 'settings' },
  { label: 'Settings from a server', icon: 'pi pi-fw pi-server', path: 'settings-server' },
  { label: 'Updates', icon: 'pi pi-fw pi-sync', path: 'updates' },
];
