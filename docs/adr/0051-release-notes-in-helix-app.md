# ADR 0051: Release notes in helix-app

- Status: Proposed
- Date: 2026-12-31
- Issues: #1813

## Context

helix-app has an update service, but no view of release notes, so an app that wants one builds it itself, as nixe did.
The notes are Markdown from outside, and an app on Tauri has access to its commands: a script in a note must not run,
and a link must not replace the app in its webview.

## Decision

- `HxReleaseNotesService` in the main entry of `@gravionlabs/helix-app` (`projects/app/src/lib/release-notes/`) has
  `show(since)`, which opens the dialog, and `announce()`, which offers the notes once after an update. The app calls
  `announce()` itself, as it calls `HxUpdateService.start()`: the version may be known only after the app initializers.
- What differs per app is injected: `HX_RELEASE_NOTES_BACKEND` reads the notes (default: none, no network),
  `HX_RELEASE_NOTES_LINK_OPENER` opens an `http(s)` address (default: links do nothing), `HX_STORAGE_BACKEND` keeps the
  last seen version. `provideHxReleaseNotes()` takes the releases page, the texts and the storage. The dialog component
  is not exported.
- The version is stored before the message is added, and nothing is announced when that fails: a lost message is better
  than one that comes back on every start.
- `marked` renders the Markdown and DOMPurify sanitizes it with a list of allowed elements and attributes. The result
  goes through the `innerHTML` binding of Angular, whose own sanitizer stays on; nothing uses `bypassSecurityTrustHtml`.
- `marked` and `dompurify` are dependencies of the package, not peers: no type of theirs is in the API. They are
  imported dynamically, so they are loaded only when notes are shown.

## Consequences

- An app gives a backend, an opener and an address, and builds no dialog. A backend for GitHub is an issue of its own.
- helix-app has two more dependencies to keep current; a fix of DOMPurify is a security fix of the package.
- What Angular or the list drops does not show, for example task list checkboxes and inline styles.
