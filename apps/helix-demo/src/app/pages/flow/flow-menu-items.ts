import type { HxRouteMenuItem } from '@gravionlabs/helix-app/web';

/** Menu metadata of the flow section; no component imports, safe for the main bundle. */
export const FLOW_MENU_ITEMS: HxRouteMenuItem[] = [
  { label: 'Overview', icon: 'pi pi-fw pi-sitemap', path: 'overview' },
  { label: 'Kinds and main way', icon: 'pi pi-fw pi-share-alt', path: 'pipeline' },
];
