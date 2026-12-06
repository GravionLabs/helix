import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';
import { HX_IPC_INVOKE, eventSignal, isHxCommandError } from '@gravionlabs/helix-tauri';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { IPC_DEMO_BACKEND, IPC_DEMO_EVENT } from './ipc-sample';

/**
 * The IPC of `@gravionlabs/helix-tauri` in the browser: a command that answers, a command that fails with
 * the `code` of an `HxCommandError`, and an event shown by an `eventSignal`. The route provides
 * `provideHxIpc({ sample })`; inside Tauri the same page would call the real backend.
 */
@Component({
  selector: 'app-ipc-demo',
  imports: [HxButton, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ipc-demo.html',
})
export class IpcDemo {
  private readonly invoke = inject(HX_IPC_INVOKE);
  private readonly backend = inject(IPC_DEMO_BACKEND);

  protected readonly answer = signal<string | undefined>(undefined);
  protected readonly errorCode = signal<string | undefined>(undefined);
  protected readonly tick = eventSignal<number>(IPC_DEMO_EVENT);
  private ticks = 0;

  protected async greet(): Promise<void> {
    this.answer.set(await this.invoke<string>('greet', { name: 'Helix' }));
  }

  protected async fail(): Promise<void> {
    try {
      await this.invoke('open-project', { path: '/nowhere' });
    } catch (error) {
      this.errorCode.set(isHxCommandError(error) ? error.code : 'unexpected');
    }
  }

  protected emit(): void {
    this.backend.emit(IPC_DEMO_EVENT, ++this.ticks);
  }
}
