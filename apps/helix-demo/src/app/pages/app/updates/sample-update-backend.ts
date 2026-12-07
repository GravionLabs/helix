import { type EnvironmentProviders, Injectable, type Provider, signal } from '@angular/core';
import {
  HX_UPDATE_BACKEND,
  HxSettingsRegistry,
  type HxUpdateBackend,
  type HxUpdateInfo,
  HxUpdateService,
  type HxUpdateStep,
  provideHxAppInfo,
  provideHxUpdateSettings,
} from '@gravionlabs/helix-app';

/** The step the sample lets fail, or none. */
export type SampleFailure = HxUpdateStep | 'none';

/** How long the check and the relaunch of the sample take, in milliseconds. */
export const SAMPLE_CHECK_MS = 600;
/** How long each fifth of the download takes, in milliseconds. */
export const SAMPLE_STEP_MS = 300;

export const SAMPLE_UPDATE: HxUpdateInfo = {
  version: '2.0.0',
  notes: 'A faster start, a new command palette and fixes for the editor tabs.',
  date: '2026-12-01',
};

/** An update backend that runs in the browser: no server, no installer, no Tauri. */
@Injectable()
export class SampleUpdateBackend implements HxUpdateBackend {
  readonly failAt = signal<SampleFailure>('none');
  /** Whether the next check finds `SAMPLE_UPDATE`; without it the app is current. */
  readonly published = signal(true);
  /** Set by `relaunch()`: a real app restarts there, the sample only says so. */
  readonly relaunched = signal(false);

  async check(): Promise<HxUpdateInfo | null> {
    await wait(SAMPLE_CHECK_MS);
    this.failIf('check');
    return this.published() ? SAMPLE_UPDATE : null;
  }

  async install(onProgress?: (percent: number | null) => void): Promise<void> {
    for (let percent = 20; percent <= 100; percent += 20) {
      await wait(SAMPLE_STEP_MS);
      // A failing download breaks off in the middle.
      if (percent > 40) this.failIf('install');
      onProgress?.(percent);
    }
  }

  async relaunch(): Promise<void> {
    await wait(SAMPLE_CHECK_MS);
    this.failIf('relaunch');
    this.relaunched.set(true);
  }

  private failIf(step: HxUpdateStep): void {
    if (this.failAt() === step) throw new Error(`The sample ${step} failed`);
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * The providers of the route of this page. In an app they belong in the root providers, with
 * `provideTauriUpdater()` instead of the sample. Here they stay on the route: the service and the settings
 * registry are `providedIn: 'root'`, so instances of their own keep the sample out of the other pages.
 */
export function provideSampleUpdates(): (Provider | EnvironmentProviders)[] {
  return [
    HxSettingsRegistry,
    HxUpdateService,
    SampleUpdateBackend,
    { provide: HX_UPDATE_BACKEND, useExisting: SampleUpdateBackend },
    provideHxAppInfo({ version: '1.4.0' }),
    // Registers the settings page "Updates" and provides `HX_UPDATE_AUTO_CHECK` with its toggle.
    provideHxUpdateSettings({ storageKey: 'demo-updates-auto-update' }),
  ];
}
