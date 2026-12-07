# Auto complete

`hx-auto-complete` is a text field that suggests values while the user types. It does not search: it emits
`(complete)` with `{ query }` (after `delay` ms and `minLength` characters) and shows the `suggestions` the app sets in
answer. The value is the chosen suggestion (an array with `multiple`); without `forceSelection` it is the typed text
while nothing is chosen. It works with `ngModel`, reactive forms (including `disable()`) and signal forms.

```ts
import { HxAutoComplete } from '@gravionlabs/helix-ui';
```

```html
<label for="country">Country</label>
<hx-auto-complete inputId="country" [suggestions]="found()" optionLabel="name" (complete)="search($event.query)"
                  forceSelection dropdown [(ngModel)]="country" />
```

| Input / output                | Type                             | Default              | Description                                                    |
| ----------------------------- | -------------------------------- | -------------------- | -------------------------------------------------------------- |
| `suggestions`                 | `unknown[]`                      | `[]`                 | What to show; set it in answer to `(complete)`.                |
| `optionLabel`                 | `string \| function`             | `'label'`            | The text of a suggestion (primitives are their own text).      |
| `minLength`                   | `number`                         | `1`                  | Characters before `(complete)` fires.                          |
| `delay`                       | `number`                         | `300`                | Milliseconds after the last key before `(complete)` fires.     |
| `forceSelection`              | `boolean`                        | `false`              | Text that matches no suggestion is cleared on blur.            |
| `dropdown`                    | `boolean`                        | `false`              | A button that asks for all suggestions (empty query).          |
| `multiple`                    | `boolean`                        | `false`              | Chosen values are removable chips; Backspace removes the last. |
| `emptyMessage`                | `string`                         | `'No results found'` | Shown and announced when the query finds nothing.              |
| `optionDisabled`              | `string \| function`             | `'disabled'`         | What disables a suggestion.                                    |
| `placeholder`                 | `string`                         | `''`                 | Placeholder of the text field.                                 |
| `size`                        | `'small' \| 'medium' \| 'large'` | `'medium'`           | Field size.                                                    |
| `fluid`                       | `boolean`                        | `false`              | Full width of the container.                                   |
| `inputId`                     | `string`                         |                      | Id of the text field, for `<label for>`.                       |
| `ariaLabel`, `ariaLabelledby` | `string`                         |                      | Accessible name when there is no visible label.                |
| `ariaDescribedby`             | `string \| null`                 |                      | Id of a text of your own that describes the field.             |
| `compareWith`                 | `(a, b) => boolean`              | `Object.is`          | How values are compared to mark the chosen suggestions.        |
| `value`                       | `unknown`                        | `null`               | `[(value)]`: the chosen suggestion, an array with `multiple`.  |
| `disabled`, `invalid`         | `boolean`                        | `false`              | Disables the control; shows it as invalid.                     |
| `(complete)`                  | `{ query }`                      |                      | Look up the suggestions for `query`.                           |
| `(touch)`                     | `void`                           |                      | The control was touched; forms mark the field as touched.      |

- **Keyboard:** Arrow Down/Up open the panel and move, Home and End jump, Enter chooses, Escape closes, Tab leaves.
- **Accessibility:** the field is a `combobox` with `aria-autocomplete="list"`, `aria-expanded`, `aria-controls` and
  `aria-activedescendant`; the panel is a `listbox` of `option`s. The result count ("3 results", or the empty message)
  is announced in a polite live region. Give the field a visible label or `ariaLabel`.

## Tokens

The look comes from the design tokens `--h-autocomplete-*`, `--h-inputtext-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

## In a form field

In an [`hx-field`](form-field.md) the field labels the text field and gives it `aria-describedby`, `aria-invalid`
and `aria-required`; the control shows as invalid once it is touched. The input `ariaDescribedby`
(`string | null`) names a text of your own that describes the field; it stays beside the field's texts.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
