import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HX_APP_INFO, HxReleaseNotesService } from '@gravionlabs/helix-app';
import { HxButton, HxSelectButton, HxToast } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { type SampleAnswer, SampleReleaseNotesBackend } from './sample-release-notes';

/** `HxReleaseNotesService` on sample notes. The route provides both (`provideSampleReleaseNotes()`). */
@Component({
  selector: 'app-release-notes-demo',
  imports: [HxButton, HxSelectButton, HxToast, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './release-notes-demo.html',
})
export class ReleaseNotesDemo {
  private readonly releaseNotes = inject(HxReleaseNotesService);
  protected readonly sample = inject(SampleReleaseNotesBackend);
  protected readonly version = inject(HX_APP_INFO).version;

  protected readonly answers: readonly { value: SampleAnswer; label: string }[] = [
    { value: 'notes', label: 'Notes' },
    { value: 'nothing', label: 'Nothing' },
    { value: 'failure', label: 'Failure' },
  ];

  protected show(): void {
    void this.releaseNotes.show();
  }

  protected announce(): void {
    void this.releaseNotes.announce();
  }

  protected setAnswer(value: unknown): void {
    this.sample.answer.set(value as SampleAnswer);
  }
}
