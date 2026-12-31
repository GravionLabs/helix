import { DestroyRef, ErrorHandler, inject, Injectable, type Provider, signal } from '@angular/core';
import { HxDialogService, type HxDialogRef, HxMessageService } from '@gravionlabs/helix-ui';
import { HX_APP_INFO } from '../app-info';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import { HX_RELEASE_NOTES_BACKEND, HX_RELEASE_NOTES_LINK_OPENER } from './release-notes-backend';
import {
  HxReleaseNotesDialog,
  type ReleaseNotesDialogData,
  type ReleaseNotesState,
} from './release-notes-dialog';
import { loadReleaseNotesRenderer } from './release-notes-markdown';
import {
  type HxReleaseNotesOptions,
  RELEASE_NOTES_OPTIONS,
  RELEASE_NOTES_TEXTS,
} from './release-notes-options';
import { decideReleaseStart, selectReleaseNotes } from './release-version';

const isWebAddress = (url: string): boolean => /^https?:\/\//i.test(url);

/**
 * The release notes of the app: `announce()` offers them once after an update, `show()` opens them in a dialog. The
 * backend (`HX_RELEASE_NOTES_BACKEND`) is asked by `show()` only.
 */
@Injectable({ providedIn: 'root' })
export class HxReleaseNotesService {
  private readonly options = inject(RELEASE_NOTES_OPTIONS);
  private readonly texts = { ...RELEASE_NOTES_TEXTS, ...this.options.texts };
  private readonly storage = this.options.storage ?? inject(HX_STORAGE_BACKEND);
  private readonly key = this.options.key ?? 'release-notes';
  private readonly backend = inject(HX_RELEASE_NOTES_BACKEND);
  private readonly opener = inject(HX_RELEASE_NOTES_LINK_OPENER);
  private readonly info = inject(HX_APP_INFO);
  private readonly dialogs = inject(HxDialogService);
  private readonly messages = inject(HxMessageService);
  private readonly errorHandler = inject(ErrorHandler);
  private dialog: HxDialogRef | null = null;
  private announcing: Promise<void> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dialog?.close());
  }

  /**
   * Call it once the app has started. Stores the running version of `HX_APP_INFO` as the last seen one and, when it is
   * newer than the one seen before, adds one sticky message whose action opens the notes since then. The first start
   * announces nothing, and neither does a further call. Never rejects: when the version cannot be read or stored, the
   * error goes to `ErrorHandler` and nothing is announced, because the message would come back on every start.
   */
  announce(): Promise<void> {
    return (this.announcing ??= this.announceUpdate());
  }

  /**
   * Opens the dialog with the notes of the versions newer than `since`, or of the recent versions without it; a dialog
   * that is open is replaced. Resolves when the notes, or that they could not be read, are shown; never rejects.
   */
  async show(since: string | null = null): Promise<void> {
    this.dialog?.close();
    const state = signal<ReleaseNotesState>({ status: 'loading' });
    const { releasesUrl } = this.options;
    const data: ReleaseNotesDialogData = {
      state,
      texts: this.texts,
      releasesUrl: this.opener && releasesUrl && isWebAddress(releasesUrl) ? releasesUrl : null,
      openLink: (url) => void this.openLink(url),
    };
    const dialog: HxDialogRef = this.dialogs.open(HxReleaseNotesDialog, {
      data,
      header: this.texts.title,
      closeLabel: this.texts.close,
      size: 'lg',
      panelClass: 'hx-release-notes-panel',
    });
    this.dialog = dialog;
    dialog.closed.subscribe(() => {
      if (this.dialog === dialog) this.dialog = null;
    });

    // The state belongs to this opening: an answer after the dialog was closed reaches no other one.
    state.set(await this.read(since));
  }

  private async read(since: string | null): Promise<ReleaseNotesState> {
    try {
      const notes = selectReleaseNotes(await this.backend.list(since), since);
      if (!notes.length) return { status: 'loaded', releases: [] };
      const render = await loadReleaseNotesRenderer();
      return {
        status: 'loaded',
        releases: notes.map(({ version, notes: text }) => ({ version, html: render(text) })),
      };
    } catch (error) {
      console.warn('The release notes could not be read', error);
      return { status: 'failed' };
    }
  }

  private async announceUpdate(): Promise<void> {
    const { version } = this.info;
    try {
      const stored = await this.storage.read(this.key);
      const raw = stored.state === 'ok' ? stored.value['seenVersion'] : null;
      const seen = typeof raw === 'string' ? raw : null;
      const { store, announce } = decideReleaseStart(version, seen);
      if (store) await this.storage.write(this.key, { seenVersion: version });
      if (!announce) return;
      this.messages.add({
        severity: 'info',
        summary: this.texts.updated(version),
        sticky: true,
        action: { label: this.texts.whatsNew, run: () => void this.show(seen) },
      });
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }

  private async openLink(url: string): Promise<void> {
    if (!isWebAddress(url)) return;
    try {
      await this.opener?.(url);
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }
}

/**
 * Sets the releases page, the texts and the storage of the release notes. The backend and the opener of links have
 * tokens of their own. Belongs in the root providers of the app; in the providers of a route it gives that route a
 * service of its own.
 *
 * ```ts
 * providers: [
 *   provideHxAppInfo({ version: '1.4.0' }),
 *   provideHxReleaseNotes({ releasesUrl: 'https://example.org/releases' }),
 *   { provide: HX_RELEASE_NOTES_BACKEND, useClass: MyReleaseNotes },
 *   { provide: HX_RELEASE_NOTES_LINK_OPENER, useValue: (url: string) => openUrl(url) },
 * ]
 * ```
 */
export function provideHxReleaseNotes(options: HxReleaseNotesOptions = {}): Provider[] {
  return [{ provide: RELEASE_NOTES_OPTIONS, useValue: options }, HxReleaseNotesService];
}
