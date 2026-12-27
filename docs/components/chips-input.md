# Chips input

`hx-chips-input` is a field for a list of short free texts, such as labels or tags: entries are typed one by one and
each shows as a [chip](chip.md). The value is a `string[]`.

```ts
import { HxChipsInput } from '@gravionlabs/helix-ui';
```

```html
<hx-field label="Labels" hint="Enter or a comma adds a label">
  <hx-chips-input formControlName="labels" placeholder="Add a label" [suggestions]="known" [maxEntries]="10" />
</hx-field>
```

## Behavior

- **Adding:** Enter, a comma and leaving the text field add the text. Pasted text with commas or line breaks adds
  several. With an empty field, Enter keeps its meaning (it submits the form).
- **Clean entries:** spaces around an entry are cut; empty entries and doubles are not added. Doubles are compared
  exactly, so `Bug` and `bug` are two entries. A value the app sets is shown as it is.
- **Removing:** each entry has a remove button. In the empty field the first Backspace marks the last entry and the
  second removes it; any other key takes the mark away.
- **`maxEntries`:** what does not fit stays in the text field and the limit is announced.
- **`suggestions`:** offered while the user types, filtered by the text and without the entries. Arrow keys and Enter
  or a click choose one; Escape closes the list; free text stays possible.
- **`readonly`:** the entries are shown without remove buttons and the field stays focusable.

## API

| Input / output          | Type                  | Default                                 | Description                                                |
| ----------------------- | --------------------- | --------------------------------------- | ---------------------------------------------------------- |
| `value` / `valueChange` | `string[]`            | `[]`                                    | The entries (two-way; or use a forms API).                 |
| `placeholder`           | `string`              | `''`                                    | Shown while there are no entries.                          |
| `suggestions`           | `readonly string[]`   | `[]`                                    | Texts offered while the user types.                        |
| `maxEntries`            | `number \| undefined` |                                         | The most entries the user can add.                         |
| `disabled`              | `boolean`             | `false`                                 | Nothing can be focused, added or removed.                  |
| `readonly`              | `boolean`             | `false`                                 | Nothing can be added or removed.                           |
| `invalid`               | `boolean`             | `false`                                 | Shows the invalid look without a form.                     |
| `fluid`                 | `boolean`             | `false`                                 | Takes the full width.                                      |
| `inputId`               | `string`              |                                         | The `id` of the text field, for a `<label for>`.           |
| `ariaLabel`             | `string`              |                                         | Accessible name without a visible label.                   |
| `ariaLabelledby`        | `string`              |                                         | The `id` of the text that names the field.                 |
| `ariaDescribedby`       | `string \| null`      |                                         | The `id` of a text that describes the field.               |
| `entriesLabel`          | `string`              | `'Entries'`                             | Name of the list of entries.                               |
| `suggestionsLabel`      | `string`              | `'Suggestions'`                         | Name of the list of suggestions.                           |
| `removeLabel`           | `string`              | `'Remove {0}'`                          | Name of a remove button.                                   |
| `addedMessage`          | `string`              | `'{0} added'`                           | Announced after adding.                                    |
| `removedMessage`        | `string`              | `'{0} removed'`                         | Announced after removing.                                  |
| `duplicateMessage`      | `string`              | `'{0} is already in the list'`          | Announced for a double.                                    |
| `maxMessage`            | `string`              | `'No more than {0} entries'`            | Announced when a text is refused; `{0}` is the limit.      |
| `markedMessage`         | `string`              | `'Press Backspace again to remove {0}'` | Announced when Backspace marks an entry.                   |
| `suggestionsMessage`    | `string`              | `'Suggestions: {0}'`                    | Announced for the open suggestions; `{0}` is their number. |
| `(touch)`               | `void`                |                                         | The focus left the component.                              |

It works with `ngModel`, reactive forms and Signal Forms (`[formField]`). Inside an
[`hx-field`](form-field.md) the label, hint, error and `aria-describedby` are wired; a
`Validators.required` control is invalid with no entry. Tests use
[`HxChipsInputHarness`](testing.md#hxchipsinputharness).

- **Accessibility:** the text field is the first stop after the entries' remove buttons; with suggestions it is a
  `combobox`. Adding, removing and refusing is announced in a polite live region.

## Tokens

The box uses the `--h-inputtext-*` tokens, the entries `--h-chip-*` and the suggestions `--h-autocomplete-*` (see
[Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
