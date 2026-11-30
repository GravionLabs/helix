# ADR 0027: Footer and size for dialogs of `HxDialogService`

- Status: Proposed
- Date: 2026-11-30
- Issues: #1254, #1242
- Builds on: [ADR 0013](0013-size-classes-for-hx-dialog.md)

## Context

A component opened with `HxDialogService` is rendered through `NgComponentOutlet`, so its `[hxDialogFooter]` buttons
are not projected into the footer of `hx-dialog-frame`; they stay in the content. `HxDialogConfig` has no `size`.
The style guide could therefore not apply its footer and size rules to service dialogs.

## Options

1. A directive on `[hxDialogFooter]` that moves its element into the footer of the frame: the component keeps the
   markup of the template form.
2. A template-ref API (`<ng-template hxDialogFooter>`) that the host renders in the footer.

## Decision

- Option 1: footer elements are moved into the frame by the directive `HxDialogFooter`, not passed through a
  template-ref API. The component keeps the same markup as the template form, and the change is additive, not
  breaking. The directive finds the dialog through an internal token that `HxDialogHost` provides; `hx-dialog` and
  `hx-drawer` provide `null`, so their projection is unchanged.
- `HxDialogConfig.size` sets the `hx-dialog-size-*` class of ADR 0013: `size` now also applies to service dialogs.
  `width` wins over it.
- A service dialog has no default `size`, so existing service dialogs keep their width.

## Consequences

- A component of a service dialog has to import `HxDialogFooter`; without it the buttons stay in the content.
- The moved elements are outside their place in the component's DOM: styles of the component that select them through
  an ancestor do not apply, a submit button needs the `form` attribute, and a `@for` that inserts a footer button
  before another one or reorders them is not supported.
- Unlike `hx-dialog` (default `md`), a service dialog without `size` has no size class.
