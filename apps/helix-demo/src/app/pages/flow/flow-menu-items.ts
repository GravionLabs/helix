import type { HelixRouteMenuItem } from '@gravionlabs/helix-shell';

/** Menu metadata of the flow section; no component imports, safe for the main bundle. */
export const FLOW_MENU_ITEMS: HelixRouteMenuItem[] = [
  { label: 'Overview', icon: 'pi pi-fw pi-sitemap', path: 'overview' },
];
