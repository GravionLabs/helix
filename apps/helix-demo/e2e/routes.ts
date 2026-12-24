// Every route of the demo menu, for the smoke test. The sections come from the menu files of the demo; the
// menu model itself imports components, which Playwright cannot load. `menu.model.spec.ts` fails when this
// list and the menu differ.
import { AG_GRID_MENU_ITEMS } from '../src/app/pages/ag-grid/ag-grid-menu-items';
import { APP_MENU_ITEMS } from '../src/app/pages/app/app-menu-items';
import { CHARTS_MENU_ITEMS } from '../src/app/pages/charts/charts-menu-items';
import { CODE_MENU_ITEMS } from '../src/app/pages/code/code-menu-items';
import { FLOW_MENU_ITEMS } from '../src/app/pages/flow/flow-menu-items';
import { PAGES_MENU_ITEMS } from '../src/app/pages/pages-menu-items';
import { TAURI_MENU_ITEMS } from '../src/app/pages/tauri/tauri-menu-items';
import { UIKIT_MENU_ITEMS } from '../src/app/pages/uikit/uikit-menu-items';

const section = (base: string, items: { path?: string }[]) =>
  items.map((item) => `${base}/${item.path}`);

export const DEMO_ROUTES: string[] = [
  '/',
  ...section('/uikit', UIKIT_MENU_ITEMS),
  ...section('/ag-grid', AG_GRID_MENU_ITEMS),
  ...section('/charts', CHARTS_MENU_ITEMS),
  ...section('/app', APP_MENU_ITEMS),
  ...section('/code', CODE_MENU_ITEMS),
  ...section('/flow', FLOW_MENU_ITEMS),
  ...section('/tauri', TAURI_MENU_ITEMS),
  '/landing',
  '/auth/login',
  '/auth/error',
  '/auth/access',
  ...section('/pages', PAGES_MENU_ITEMS),
  '/notfound',
  '/documentation',
];
