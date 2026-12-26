import type { Routes } from '@angular/router';
import { hxAuthRoutes, HxLanding, HxNotfound, hxRoutesFrom } from '@gravionlabs/helix-app/web';
import { AppShell } from './shell/app-shell';
import { DEMO_MENU_MODEL } from './shell/menu.model';

export const appRoutes: Routes = [
  {
    path: '',
    component: AppShell,
    children: hxRoutesFrom(DEMO_MENU_MODEL),
  },
  // one example without the shell, in a frame of the documentation site
  { path: 'embed', loadComponent: () => import('./embed/embed').then((m) => m.Embed) },
  { path: 'landing', component: HxLanding },
  { path: 'notfound', component: HxNotfound },
  { path: 'auth', children: hxAuthRoutes },
  { path: '**', redirectTo: '/notfound' },
];
