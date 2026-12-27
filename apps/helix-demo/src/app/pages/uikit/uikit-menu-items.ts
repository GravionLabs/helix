import type { HxRouteMenuItem } from '@gravionlabs/helix-app/web';

/**
 * Menu metadata for the uikit section.
 * No component imports — safe to include in the main bundle.
 * `uikit.routes.ts` uses this same array to generate Angular routes.
 */
export const UIKIT_MENU_ITEMS: HxRouteMenuItem[] = [
  { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', path: 'formlayout' },
  { label: 'Form patterns', icon: 'pi pi-fw pi-check-circle', path: 'form-patterns' },
  { label: 'Dynamic Form', icon: 'pi pi-fw pi-sliders-h', path: 'dynamicform' },
  { label: 'Dynamic Form Advanced', icon: 'pi pi-fw pi-star', path: 'dynamicform-advanced' },
  { label: 'Dynamic Form JSON', icon: 'pi pi-fw pi-database', path: 'dynamicform-json' },
  { label: 'Input', icon: 'pi pi-fw pi-check-square', path: 'input' },
  { label: 'Chips input', icon: 'pi pi-fw pi-tags', path: 'chips-input' },
  { label: 'Button', icon: 'pi pi-fw pi-mobile', path: 'button' },
  { label: 'List', icon: 'pi pi-fw pi-list', path: 'list' },
  { label: 'Tree', icon: 'pi pi-fw pi-share-alt', path: 'tree' },
  { label: 'Data table', icon: 'pi pi-fw pi-table', path: 'data-table' },
  { label: 'Native table', icon: 'pi pi-fw pi-th-large', path: 'table' },
  { label: 'Media', icon: 'pi pi-fw pi-image', path: 'media' },
  { label: 'Page parts', icon: 'pi pi-fw pi-objects-column', path: 'page-parts' },
  { label: 'Panel', icon: 'pi pi-fw pi-tablet', path: 'panel' },
  { label: 'Overlay', icon: 'pi pi-fw pi-clone', path: 'overlay' },
  { label: 'Menu', icon: 'pi pi-fw pi-bars', path: 'menu' },
  { label: 'Tab bar', icon: 'pi pi-fw pi-window-maximize', path: 'tab-bar' },
  { label: 'Message', icon: 'pi pi-fw pi-comment', path: 'message' },
  { label: 'File', icon: 'pi pi-fw pi-file', path: 'file' },
  { label: 'Timeline', icon: 'pi pi-fw pi-calendar', path: 'timeline' },
  { label: 'Misc', icon: 'pi pi-fw pi-circle', path: 'misc' },
  { label: 'Topbar', icon: 'pi pi-fw pi-bars', path: 'topbar' },
];
