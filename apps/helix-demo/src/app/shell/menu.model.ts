import { type HelixRouteMenuItem, helixMenuLinksFrom } from '@gravionlabs/helix-shell';
import { AG_GRID_MENU_ITEMS } from '../pages/ag-grid/ag-grid-menu-items';
import { CHARTS_MENU_ITEMS } from '../pages/charts/charts-menu-items';
import { CODE_MENU_ITEMS } from '../pages/code/code-menu-items';
import { Dashboard } from '../pages/dashboard/dashboard';
import { APP_MENU_ITEMS } from '../pages/app/app-menu-items';
import { Documentation } from '../pages/documentation/documentation';
import { FLOW_MENU_ITEMS } from '../pages/flow/flow-menu-items';
import { PAGES_MENU_ITEMS } from '../pages/pages-menu-items';
import { TAURI_MENU_ITEMS } from '../pages/tauri/tauri-menu-items';
import { UIKIT_MENU_ITEMS } from '../pages/uikit/uikit-menu-items';

export const DEMO_MENU_MODEL: HelixRouteMenuItem[] = [
  {
    label: 'Dashboard',
    icon: 'pi pi-fw pi-home',
    path: '',
    component: Dashboard,
    breadcrumb: 'Dashboard',
    routerLink: ['/'],
  },
  {
    label: 'Components',
    icon: 'pi pi-fw pi-th-large',
    breadcrumb: 'Components',
    path: 'uikit',
    loadChildren: () => import('../pages/uikit/uikit.routes'),
    items: helixMenuLinksFrom(UIKIT_MENU_ITEMS, '/uikit'),
  },
  {
    label: 'AG Grid',
    icon: 'pi pi-fw pi-table',
    breadcrumb: 'AG Grid',
    path: 'ag-grid',
    loadChildren: () => import('../pages/ag-grid/ag-grid.routes'),
    items: helixMenuLinksFrom(AG_GRID_MENU_ITEMS, '/ag-grid'),
  },
  {
    label: 'Charts',
    icon: 'pi pi-fw pi-chart-bar',
    breadcrumb: 'Charts',
    path: 'charts',
    loadChildren: () => import('../pages/charts/charts.routes'),
    items: helixMenuLinksFrom(CHARTS_MENU_ITEMS, '/charts'),
  },
  {
    label: 'App',
    icon: 'pi pi-fw pi-desktop',
    breadcrumb: 'App',
    path: 'app',
    loadChildren: () => import('../pages/app/app.routes'),
    items: helixMenuLinksFrom(APP_MENU_ITEMS, '/app'),
  },
  {
    label: 'Code',
    icon: 'pi pi-fw pi-code',
    breadcrumb: 'Code',
    path: 'code',
    loadChildren: () => import('../pages/code/code.routes'),
    items: helixMenuLinksFrom(CODE_MENU_ITEMS, '/code'),
  },
  {
    label: 'Flow',
    icon: 'pi pi-fw pi-sitemap',
    breadcrumb: 'Flow',
    path: 'flow',
    loadChildren: () => import('../pages/flow/flow.routes'),
    items: helixMenuLinksFrom(FLOW_MENU_ITEMS, '/flow'),
  },
  {
    label: 'Tauri',
    icon: 'pi pi-fw pi-box',
    breadcrumb: 'Tauri',
    path: 'tauri',
    loadChildren: () => import('../pages/tauri/tauri.routes'),
    items: helixMenuLinksFrom(TAURI_MENU_ITEMS, '/tauri'),
  },
  {
    label: 'Pages',
    icon: 'pi pi-fw pi-briefcase',
    breadcrumb: 'Pages',
    path: 'pages',
    loadChildren: () => import('../pages/pages.routes'),
    items: [
      { label: 'Landing', icon: 'pi pi-fw pi-globe', routerLink: ['/landing'] },
      {
        label: 'Auth',
        icon: 'pi pi-fw pi-user',
        items: [
          { label: 'Login', icon: 'pi pi-fw pi-sign-in', routerLink: ['/auth/login'] },
          { label: 'Error', icon: 'pi pi-fw pi-times-circle', routerLink: ['/auth/error'] },
          { label: 'Access Denied', icon: 'pi pi-fw pi-lock', routerLink: ['/auth/access'] },
        ],
      },
      ...helixMenuLinksFrom(PAGES_MENU_ITEMS, '/pages'),
      {
        label: 'Not Found',
        icon: 'pi pi-fw pi-exclamation-circle',
        routerLink: ['/notfound'],
      },
    ],
  },
  {
    label: 'Resources',
    icon: 'pi pi-fw pi-compass',
    items: [
      {
        label: 'Documentation',
        icon: 'pi pi-fw pi-book',
        breadcrumb: 'Documentation',
        path: 'documentation',
        component: Documentation,
        routerLink: ['/documentation'],
      },
      {
        label: 'GitHub',
        icon: 'pi pi-fw pi-github',
        url: 'https://github.com/GravionLabs/helix',
        target: '_blank',
      },
    ],
  },
];
