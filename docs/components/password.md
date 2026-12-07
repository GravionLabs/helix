# Password

`hx-password` is a password field with an optional button that shows or hides the text. It works with `ngModel`,
reactive forms and signal forms, like the Select.

```ts
import { HxPassword } from '@gravionlabs/helix-ui';
```

```html
<label for="pw">Password</label>
<hx-password inputId="pw" [(ngModel)]="password" toggleMask fluid />
```

| Input                         | Type             | Default              | Description                                               |
| ----------------------------- | ---------------- | -------------------- | --------------------------------------------------------- |
| `toggleMask`                  | `boolean`        | `false`              | The show/hide button (`aria-pressed`).                    |
| `inputId`                     | `string`         |                      | Id of the field, for `<label for>`.                       |
| `placeholder`                 | `string`         |                      | A hint, not a label.                                      |
| `autocomplete`                | `string`         | `'current-password'` | Use `new-password` when choosing one.                     |
| `variant`, `size`, `fluid`    |                  | as `hx-input`        | Same look as the text field.                              |
| `showLabel`, `hideLabel`      | `string`         | English              | Accessible names of the toggle, to translate.             |
| `ariaLabel`, `ariaLabelledby` | `string`         |                      | Accessible name when there is no visible label.           |
| `ariaDescribedby`             | `string \| null` |                      | Id of a text of your own that describes the field.        |
| `value`                       | `string`         | `''`                 | `[(value)]`: the password.                                |
| `disabled`, `invalid`         | `boolean`        | `false`              | Disables the control; shows it as invalid.                |
| `(touch)`                     | `void`           |                      | The control was touched; forms mark the field as touched. |

There is no strength meter yet.

## Tokens

The look comes from the design tokens `--h-password-*`, `--h-inputtext-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

## In a form field

In an [`hx-field`](form-field.md) the field labels the text field and gives it `aria-describedby`, `aria-invalid`
and `aria-required`; the control shows as invalid once it is touched. The input `ariaDescribedby`
(`string | null`) names a text of your own that describes the field; it stays beside the field's texts.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
