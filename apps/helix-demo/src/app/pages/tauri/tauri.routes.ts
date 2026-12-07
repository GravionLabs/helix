import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import { provideHxIpc } from '@gravionlabs/helix-tauri';
import { IPC_DEMO_BACKEND, createIpcDemoBackend } from './ipc/ipc-sample';
import { IpcDemo } from './ipc/ipc-demo';
import { TAURI_MENU_ITEMS } from './tauri-menu-items';

const COMPONENTS: Record<string, Type<unknown>> = {
  ipc: IpcDemo,
};

const backend = createIpcDemoBackend();

/** The providers of a route; the browser has no Tauri, so the page runs on the sample backend. */
const PROVIDERS: Record<string, Routes[number]['providers']> = {
  ipc: [provideHxIpc({ sample: backend }), { provide: IPC_DEMO_BACKEND, useValue: backend }],
};

export default [
  { path: '', redirectTo: 'ipc', pathMatch: 'full' },
  ...TAURI_MENU_ITEMS.filter((item) => item.path != null && COMPONENTS[item.path]).map((item) => ({
    path: item.path!,
    component: COMPONENTS[item.path!],
    data: { breadcrumb: item.label },
    providers: PROVIDERS[item.path!],
  })),
  { path: '**', redirectTo: '/notfound' },
] as Routes;
