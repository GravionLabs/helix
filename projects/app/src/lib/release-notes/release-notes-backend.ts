import { InjectionToken } from '@angular/core';

/** The notes of one released version. */
export interface HxReleaseNote {
  /** `1.4.0`, `1.4.0-rc.1`; a leading `v` is accepted. */
  readonly version: string;
  /** Markdown; it may come from outside, the dialog sanitizes it. */
  readonly notes: string;
}

/** Where the release notes come from. The service calls it only when the notes are opened. */
export interface HxReleaseNotesBackend {
  /**
   * The notes of the versions newer than `since`, or of the recent versions when it is `null`, in any order.
   * Rejects when they cannot be read.
   */
  list(since: string | null): Promise<readonly HxReleaseNote[]>;
}

/** The backend without a provider: lists nothing and reaches no network. */
export const noopReleaseNotesBackend: HxReleaseNotesBackend = {
  list: () => Promise.resolve([]),
};

/** The backend of the release notes; without a provider it is `noopReleaseNotesBackend`. */
export const HX_RELEASE_NOTES_BACKEND = new InjectionToken<HxReleaseNotesBackend>(
  'HX_RELEASE_NOTES_BACKEND',
  { providedIn: 'root', factory: () => noopReleaseNotesBackend },
);

/** Opens an `http(s)` address outside the app, for example in the system browser. */
export type HxReleaseNotesLinkOpener = (url: string) => void | Promise<void>;

/**
 * Gets the `http(s)` links of the notes and the address of the releases page. Without a provider (`null`) a link does
 * nothing and the dialog has no button to the releases page.
 */
export const HX_RELEASE_NOTES_LINK_OPENER = new InjectionToken<HxReleaseNotesLinkOpener | null>(
  'HX_RELEASE_NOTES_LINK_OPENER',
  { providedIn: 'root', factory: () => null },
);
