import {
  ChangeDetectionStrategy,
  Component,
  inject,
  type Signal,
  ViewEncapsulation,
} from '@angular/core';
import { HX_DIALOG_DATA, HxButton, HxDialogFooter, HxDialogRef } from '@gravionlabs/helix-ui';
import type { HxReleaseNotesTexts } from './release-notes-options';

/** What the dialog shows; `html` is sanitized. */
export type ReleaseNotesState =
  | { readonly status: 'loading' }
  | { readonly status: 'failed' }
  | {
      readonly status: 'loaded';
      readonly releases: readonly { readonly version: string; readonly html: string }[];
    };

/** What `HxReleaseNotesService` hands to the dialog. */
export interface ReleaseNotesDialogData {
  readonly state: Signal<ReleaseNotesState>;
  readonly texts: Required<HxReleaseNotesTexts>;
  /** `null`: no button to the releases page. */
  readonly releasesUrl: string | null;
  /** Hands an address to the opener of the app when it is `http(s)`; ignores every other one. */
  readonly openLink: (url: string) => void;
}

/** The content of the release notes dialog; `HxReleaseNotesService` opens it. */
@Component({
  selector: 'hx-release-notes-dialog',
  imports: [HxButton, HxDialogFooter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // the notes are inserted as HTML, which scoped styles do not reach; every rule starts with a class of the dialog
  encapsulation: ViewEncapsulation.None,
  templateUrl: './release-notes-dialog.html',
  styleUrl: './release-notes-dialog.css',
  host: { '(click)': 'onClick($event)', '(auxclick)': 'onClick($event)' },
})
export class HxReleaseNotesDialog {
  protected readonly data = inject(HX_DIALOG_DATA) as ReleaseNotesDialogData;
  protected readonly ref = inject(HxDialogRef);

  /** A link never navigates the app, whatever button or modifier key is used. */
  protected onClick(event: MouseEvent): void {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    event.preventDefault();
    // the right button opens the context menu
    if (event.button !== 2) this.data.openLink(link.getAttribute('href') ?? '');
  }
}
