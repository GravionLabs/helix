import type { Routes } from '@angular/router';
import { HxAccess } from './access/access';
import { HxError } from './error/error';
import { HxLogin } from './login/login';

export const hxAuthRoutes: Routes = [
  { path: 'access', component: HxAccess },
  { path: 'error', component: HxError },
  { path: 'login', component: HxLogin },
];
