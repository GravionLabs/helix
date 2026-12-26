# Dialog

`hx-dialog` is a modal or non-modal dialog on `@angular/cdk/dialog`. `HxDialogService` opens a component in one and
returns its result.

<!-- example: dialog/basic 16rem -->

```ts
import { HxDialog, HxDialogFooter, HxDialogService } from '@gravionlabs/helix-ui';
```

```html
<hx-dialog [(visible)]="open" header="Edit profile" size="md">
  <input hx-input [(ngModel)]="name" aria-label="Name" />
  <button hxDialogFooter hx-button type="button" variant="text" severity="secondary" (click)="open = false">Cancel</button>
  <button hxDialogFooter hx-button type="button" (click)="save()">Save</button>
</hx-dialog>
```

```ts
const ref = inject(HxDialogService).open(EditUser, { header: 'Edit user', width: '30rem', data: { id: 7 } });
ref.closed.subscribe((result) => console.log(result));
// inside EditUser: inject(HX_DIALOG_DATA) is { id: 7 }; inject(HxDialogRef).close(result)
```

| Input / output        | Type                                                                                                                 | Default    | Description                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| `visible`             | `boolean`                                                                                                            | `false`    | `[(visible)]`: open or closed; closing from inside sets it to `false`. |
| `header`              | `string`                                                                                                             |            | Title (a heading); content marked `hxDialogHeader` follows it.         |
| `modal`               | `boolean`                                                                                                            | `true`     | Mask, focus trap, page behind hidden from assistive technology.        |
| `closable`            | `boolean`                                                                                                            | `true`     | The close button.                                                      |
| `closeOnEscape`       | `boolean`                                                                                                            | `true`     | Escape closes it.                                                      |
| `dismissableMask`     | `boolean`                                                                                                            | `false`    | A click on the mask closes it.                                         |
| `canClose`            | `(reason: HxDialogCloseReason) => boolean \| Promise<boolean>`                                                       |            | Guard of a user close, see [Ask before closing](#ask-before-closing).  |
| `position`            | `'center' \| 'top' \| 'bottom' \| 'left' \| 'right' \| 'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'center'` | Where it sits.                                                         |
| `size`                | `'sm' \| 'md' \| 'lg'`                                                                                               | `'md'`     | Width class by content, see [Sizes](#sizes).                           |
| `width`, `height`     | CSS length                                                                                                           |            | Fixed size; `width` wins over `size`.                                  |
| `panelClass`          | `string \| string[]`                                                                                                 |            | Extra classes on the overlay pane.                                     |
| `closeLabel`          | `string`                                                                                                             | `'Close'`  | Name of the close button.                                              |
| `ariaLabel`           | `string`                                                                                                             |            | Name of the dialog when there is no `header`.                          |
| `(shown)`, `(hidden)` | `void`                                                                                                               |            | Opened, closed (by whatever means).                                    |

## Footer

Elements marked `hxDialogFooter` are at the end of the footer. An element marked `hxDialogFooterStart` sits apart at
its start, for a destructive action next to a primary one
([footer rules](../styleguide/dialogs.md#footer)). The start group comes first in the DOM, so also in the tab order,
wherever the element stands in the template. `hx-drawer` has no start group.

```html
<hx-dialog [(visible)]="open" header="Edit profile" size="sm">
  <input hx-input [(ngModel)]="name" aria-label="Name" />
  <button hxDialogFooterStart hx-button type="button" severity="danger" variant="outlined" (click)="remove()">Delete</button>
  <button hxDialogFooter hx-button type="button" variant="text" severity="secondary" (click)="open = false">Cancel</button>
  <button hxDialogFooter hx-button type="button" (click)="save()">Save</button>
</hx-dialog>
```

## Sizes

The default is `md`: an `hx-dialog` without `size` and `width` is `32rem` wide, not the width of its content. Apps
should pick a size for every dialog and set `size` explicitly, by what the dialog holds. A
[service dialog](#dialog-service) takes `size` in its config and has no default: without it, it is as wide as its
`width` or its content. The dialog never grows beyond the screen and the content scrolls.

| `size` | Token                 | Value   | Content                                   |
| ------ | --------------------- | ------- | ----------------------------------------- |
| `sm`   | `--h-dialog-sm-width` | `24rem` | A confirmation or a short message.        |
| `md`   | `--h-dialog-md-width` | `32rem` | A form of a few fields in one column.     |
| `lg`   | `--h-dialog-lg-width` | `56rem` | A wide form (several columns) or a table. |

`width` is for the rare content that fits no class. To change a class for the whole app, override its token. The size is
read when the dialog opens.

## Dialog service

`HxDialogService.open(Component, config)` takes the same options (`header`, `size`, `width`, `height`, `modal`,
`closable`, `closeOnEscape`, `dismissableMask`, `canClose`, `position`, `panelClass`, `closeLabel`, `ariaLabel`) plus
`data`. It returns an `HxDialogRef` with `close(result)`, `closed` (emits the result, or `undefined` when closed some
other way) and `componentInstance`.

The component marks its buttons `hxDialogFooter` or `hxDialogFooterStart`, as in a template, and imports the
`HxDialogFooter` directive (it handles both), which moves them into the footer of the dialog:

```ts
@Component({
  imports: [HxButton, HxDialogFooter],
  template: `
    <p>Archive this project?</p>
    <button hxDialogFooter hx-button type="button" variant="text" severity="secondary" (click)="ref.close()">Cancel</button>
    <button hxDialogFooter hx-button type="button" (click)="ref.close(true)">Archive</button>
  `,
})
class ArchiveProject {
  protected readonly ref = inject(HxDialogRef<boolean>);
}

inject(HxDialogService).open(ArchiveProject, { header: 'Archive', size: 'sm' });
```

- `size` sets the width class of [Sizes](#sizes); `width` wins over it.
- The buttons may be created later with `@if`; they keep the order of the template. A `@for` that inserts a footer
  button before another one or reorders them is not supported, because the buttons have left the template's element.
- A submit button is outside its `<form>` once moved: it names the form in its `form` attribute.

## Ask before closing

`canClose` is asked before the user closes the dialog, with the way they chose: `HxDialogCloseReason` is `'escape'`,
`'close-button'` or `'backdrop'` (with `dismissableMask`). It answers with a boolean or a promise of one; `false` keeps
the dialog open. While a promise is pending, further requests are ignored. A guard that throws or rejects keeps the
dialog open, and the error goes to the `ErrorHandler`.

Closing in code (`visible` set to `false`, `HxDialogRef.close()`) does not ask, so Save and Cancel handlers stay in
control. A Cancel button that should ask calls the same guard.

To ask whether to discard unsaved changes, answer with
[`HxConfirmationService.confirmAsync`](confirm.md) (the app has one `<hx-confirm-dialog />`):

```html
<hx-dialog [(visible)]="open" header="Edit profile" size="sm" [canClose]="confirmDiscard">
  <form id="profile-form" [formGroup]="form" (ngSubmit)="save()">
    <hx-field label="Name" required>
      <input hx-input formControlName="name" />
    </hx-field>
  </form>
  <button hxDialogFooter hx-button type="button" variant="text" severity="secondary" (click)="cancel()">Cancel</button>
  <button hxDialogFooter hx-button type="submit" form="profile-form">Save</button>
</hx-dialog>
```

```ts
// Escape and the close button leave the form as it was changed: reset it when the dialog opens
show(): void {
  this.form.reset();
  this.open.set(true);
}

// an arrow function, so that `this` is the component when the dialog calls it
readonly confirmDiscard = (): boolean | Promise<boolean> =>
  !this.form.dirty ||
  this.confirmation.confirmAsync({
    header: 'Discard changes',
    message: 'Your changes are not saved.',
    acceptLabel: 'Discard',
    rejectLabel: 'Keep editing',
    acceptSeverity: 'danger',
  });

async cancel(): Promise<void> {
  if (!(await this.confirmDiscard())) return;
  this.form.reset();
  this.open.set(false);
}
```

A service dialog takes the guard in its config: `open(EditUser, { canClose: () => this.confirmDiscard() })`.

## Behavior

- **Content:** `hx-dialog` creates its content when it opens and destroys it when it closes.
- **Accessibility:** the CDK container has `role="dialog"`, `aria-modal` (modal only) and `aria-labelledby` pointing at
  the title (or `aria-label`). The focus moves to the first control of the content (the close button comes last in the
  DOM), is trapped while a modal dialog is open, and returns to the element that had it when the dialog closes.
  Escape closes it. If the content has no focusable element, the dialog itself is focused.

## Tokens

The look comes from the design tokens `--h-dialog-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
