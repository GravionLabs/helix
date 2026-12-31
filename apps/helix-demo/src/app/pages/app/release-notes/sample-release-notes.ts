import { Injectable, type Provider, signal } from '@angular/core';
import {
  HX_RELEASE_NOTES_BACKEND,
  HX_RELEASE_NOTES_LINK_OPENER,
  type HxReleaseNote,
  type HxReleaseNotesBackend,
  hxMemoryStorageBackend,
  provideHxAppInfo,
  provideHxReleaseNotes,
} from '@gravionlabs/helix-app';

/** What the sample answers. */
export type SampleAnswer = 'notes' | 'nothing' | 'failure';

/** How long an answer of the sample takes, in milliseconds. */
export const SAMPLE_ANSWER_MS = 600;

const FIXES = Array.from({ length: 30 }, (_, i) => `- Fixed the sample problem ${i + 1}`);

const SAMPLE_NOTES: readonly HxReleaseNote[] = [
  {
    version: '1.3.0',
    notes: ['A release with many fixes, so the text scrolls inside the dialog.', '', ...FIXES].join(
      '\n',
    ),
  },
  {
    version: '1.4.0',
    notes: [
      '## New',
      '',
      '- The **command palette** opens with `Mod+K`',
      '- A [web link](https://github.com/GravionLabs/helix) goes to the opener of the app',
      '- Every [other link](settings.md) does nothing',
      '',
      '## Shortcuts',
      '',
      '| Command | Keys |',
      '| --- | --- |',
      '| Zoom in | `Mod+=` |',
      '| Zoom out | `Mod+-` |',
    ].join('\n'),
  },
];

/** A backend that runs in the browser. An app reads its notes from a server or a file. */
@Injectable()
export class SampleReleaseNotesBackend implements HxReleaseNotesBackend {
  readonly answer = signal<SampleAnswer>('notes');

  async list(): Promise<readonly HxReleaseNote[]> {
    await new Promise((resolve) => setTimeout(resolve, SAMPLE_ANSWER_MS));
    if (this.answer() === 'failure') throw new Error('The sample could not read the notes');
    // the service leaves out what is not newer than the version asked for
    return this.answer() === 'nothing' ? [] : SAMPLE_NOTES;
  }
}

/**
 * The providers of the route of this page; in an app they belong in the root providers. The storage starts with the
 * last seen version 1.2.0, so the page behaves like the first start after an update.
 */
export function provideSampleReleaseNotes(): Provider[] {
  return [
    provideHxAppInfo({ version: '1.4.0' }),
    provideHxReleaseNotes({
      releasesUrl: 'https://github.com/GravionLabs/helix/releases',
      storage: hxMemoryStorageBackend({ 'release-notes': { seenVersion: '1.2.0' } }),
    }),
    SampleReleaseNotesBackend,
    { provide: HX_RELEASE_NOTES_BACKEND, useExisting: SampleReleaseNotesBackend },
    {
      provide: HX_RELEASE_NOTES_LINK_OPENER,
      useValue: (url: string) => void window.open(url, '_blank', 'noopener'),
    },
  ];
}
