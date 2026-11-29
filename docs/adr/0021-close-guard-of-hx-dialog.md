# ADR 0021: Close guard of `hx-dialog`

- Status: Proposed
- Date: 2026-11-29
- Issues: #1253, #1242
- Builds on: [ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md)

## Context

`closeOnEscape` and `closable` of `hx-dialog` could only be switched off. An app could not veto a close and ask whether
to discard unsaved changes, so the style guide switched Escape and the close button off while a form was dirty.

## Options

- A cancellable output that the app vetoes: it cannot wait for an asynchronous answer without extra API, and it has no
  place in `HxDialogConfig`.
- A callback `canClose` that returns a boolean or a promise: it can be async and also sits in `HxDialogConfig`.
- Whether closes in code run the guard too, or only the closes the user asks for.

## Decision

- `hx-dialog` and `HxDialogConfig` take `canClose: (reason: HxDialogCloseReason) => boolean | Promise<boolean>`, a
  callback rather than a cancellable output. `HxDialogCloseReason` is `'escape' | 'close-button' | 'backdrop'`.
- Only the user's close paths run the guard. `visible.set(false)` and `HxDialogRef.close()` skip it, so Save and Cancel
  handlers stay in control.
- While a guard promise is pending, further close requests are ignored. A guard that throws or rejects keeps the dialog
  open.

## Consequences

- `HxDialogCloseReason` is public API. The change is additive: without a guard nothing changes.
- A Cancel button that should ask calls the guard itself.
- The guard is a function value, so an app writes it as an arrow function or binds it.
