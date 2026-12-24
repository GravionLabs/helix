import type { Routes } from '@angular/router';
import { FlowOverviewDemo } from './overview/flow-overview-demo';

export default [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  { path: 'overview', component: FlowOverviewDemo, data: { breadcrumb: 'Overview' } },
  { path: '**', redirectTo: '/notfound' },
] as Routes;
