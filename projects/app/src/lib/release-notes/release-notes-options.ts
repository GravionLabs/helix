import { InjectionToken } from '@angular/core';
import type { HxStorageBackend } from '../storage/storage-model';

/** The texts of the dialog and of the message after an update; each one is optional and defaults to English. */
export interface HxReleaseNotesTexts {
  /** The title of the dialog. */
  readonly title?: string;
  readonly loading?: string;
  readonly empty?: string;
  readonly failed?: string;
  /** The button to the releases page. */
  readonly allReleases?: string;
  /** The button at the end of the dialog, and the name of the one in its title. */
  readonly close?: string;
  /** Gets the running version: "Updated to version 1.5.0". */
  readonly updated?: (version: string) => string;
  /** The action of the message. */
  readonly whatsNew?: string;
}

export interface HxReleaseNotesOptions {
  /** The `http(s)` address of the page with all releases; without it the dialog has no button to it. */
  readonly releasesUrl?: string;
  /** The key of the document with the last seen version in the storage. By default `release-notes`. */
  readonly key?: string;
  /** By default `HX_STORAGE_BACKEND`. */
  readonly storage?: HxStorageBackend;
  readonly texts?: HxReleaseNotesTexts;
}

export const RELEASE_NOTES_TEXTS: Required<HxReleaseNotesTexts> = {
  title: 'Release notes',
  loading: 'Loading the release notes…',
  empty: 'There are no release notes to show.',
  failed: 'The release notes could not be loaded.',
  allReleases: 'All releases',
  close: 'Close',
  updated: (version) => `Updated to version ${version}`,
  whatsNew: "What's new",
};

/** Set by `provideHxReleaseNotes()`. */
export const RELEASE_NOTES_OPTIONS = new InjectionToken<HxReleaseNotesOptions>(
  'HX_RELEASE_NOTES_OPTIONS',
  { providedIn: 'root', factory: () => ({}) },
);
