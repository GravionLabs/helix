import type { Routes } from '@angular/router';
import { FlowOverviewDemo } from './overview/flow-overview-demo';
import { FlowPipelineDemo } from './pipeline/flow-pipeline-demo';

export default [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  { path: 'overview', component: FlowOverviewDemo, data: { breadcrumb: 'Overview' } },
  { path: 'pipeline', component: FlowPipelineDemo, data: { breadcrumb: 'Kinds and main way' } },
  { path: '**', redirectTo: '/notfound' },
] as Routes;
