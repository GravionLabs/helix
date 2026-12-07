import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  HX_SETTINGS_PAGE_UPDATES,
  HX_UPDATE_AUTO_CHECK,
  HxSettingsView,
  HxUpdateService,
} from '@gravionlabs/helix-app';
import { HxButton, HxProgressBar, HxSelectButton, HxSwitch } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { type SampleFailure, SampleUpdateBackend } from './sample-update-backend';

/**
 * `HxUpdateService` and the settings page "Updates" on a backend that runs in the browser. The route provides
 * both (`provideSampleUpdates()`).
 */
@Component({
  selector: 'app-updates-demo',
  imports: [HxButton, HxProgressBar, HxSelectButton, HxSettingsView, HxSwitch, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './updates-demo.html',
})
export class UpdatesDemo {
  protected readonly updates = inject(HxUpdateService);
  protected readonly sample = inject(SampleUpdateBackend);
  protected readonly autoCheck = inject(HX_UPDATE_AUTO_CHECK);
  protected readonly settingsPage = signal(HX_SETTINGS_PAGE_UPDATES);

  protected readonly failures: readonly { value: SampleFailure; label: string }[] = [
    { value: 'none', label: 'None' },
    { value: 'check', label: 'Check' },
    { value: 'install', label: 'Install' },
    { value: 'relaunch', label: 'Relaunch' },
  ];

  protected readonly stateText = computed(() => {
    const state = this.updates.state();
    switch (state.status) {
      case 'available':
        return `available: ${state.update.version}`;
      case 'installing':
        return state.percent === null ? 'installing' : `installing: ${state.percent}%`;
      case 'error':
        return `error (step: ${state.step}): ${state.message}`;
      default:
        return state.status;
    }
  });

  protected readonly busy = computed(() =>
    ['checking', 'installing'].includes(this.updates.state().status),
  );
  protected readonly canInstall = computed(() => {
    const state = this.updates.state();
    return state.status === 'available' || (state.status === 'error' && state.step === 'install');
  });
  protected readonly percent = computed(() => {
    const state = this.updates.state();
    return state.status === 'installing' ? (state.percent ?? 0) : null;
  });

  protected check(): void {
    void this.updates.check({ manual: true });
  }

  protected install(): void {
    void this.updates.installAndRestart();
  }

  protected setFailure(value: unknown): void {
    this.sample.failAt.set(value as SampleFailure);
  }

  protected setPublished(event: Event): void {
    this.sample.published.set((event.target as HTMLInputElement).checked);
  }
}
