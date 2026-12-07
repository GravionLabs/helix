# Form controls

`hx-input`, `hx-checkbox`, `hx-radio` and `hx-switch` are **native elements drawn with CSS**, not wrapper
components: they work unchanged with template-driven forms, reactive forms and Angular's signal forms, keep
the native keyboard and screen-reader behaviour, and need no `ControlValueAccessor`. The look comes from the
tokens `--h-inputtext-*`, `--h-checkbox-*`, `--h-radiobutton-*` and `--h-toggleswitch-*`.

```ts
import { HxCheckbox, HxInput, HxRadio, HxSwitch } from '@gravionlabs/helix-ui';
```

### Text field and textarea: `hx-input`

```html
<label for="name">Name</label>
<input hx-input id="name" [(ngModel)]="name" />
<textarea hx-input rows="4" variant="filled"></textarea>
```

| Input        | Type                             | Default      | Description                                    |
| ------------ | -------------------------------- | ------------ | ---------------------------------------------- |
| `variant`    | `'outlined' \| 'filled'`         | `'outlined'` | A tinted field instead of an outline.          |
| `size`       | `'small' \| 'medium' \| 'large'` | `'medium'`   | Font size and padding.                         |
| `fluid`      | `boolean`                        | `false`      | Full width of the container.                   |
| `autoResize` | `boolean`                        | `false`      | Textarea only: the height follows the content. |

- **Auto resize:** `rows` (and `min-height`) is the minimum height; the textarea grows and shrinks on input, when a
  form writes a value (`ngModel`, reactive or signal forms) and when its width changes the wrapping at the next render.
  The resize handle and the scrollbar are off while it is on. Accessibility: nothing beyond the native textarea.

### Checkbox, radio, switch

```html
<label><input type="checkbox" hx-checkbox [(ngModel)]="agreed" /> I agree</label>
<input type="checkbox" hx-checkbox [indeterminate]="some" aria-label="Select all" />

<label><input type="radio" hx-radio name="plan" value="free" [(ngModel)]="plan" /> Free</label>
<label><input type="radio" hx-radio name="plan" value="pro" [(ngModel)]="plan" /> Pro</label>

<label><input type="checkbox" hx-switch [(ngModel)]="darkMode" /> Dark mode</label>
```

| `hx-checkbox`, `hx-radio` input | Type                             | Default    | Description                |
| ------------------------------- | -------------------------------- | ---------- | -------------------------- |
| `size`                          | `'small' \| 'medium' \| 'large'` | `'medium'` | Size of the box or circle. |

`hx-switch` sets `role="switch"` on its
checkbox; use it for a setting that takes effect immediately and name the setting, not the action.

### Labels, invalid state, messages

Put the control in an [`hx-field`](form-field.md): it renders the label, the hint, the error and the required
marker and wires `id`/`for`, `aria-describedby`, `aria-invalid` and `aria-required` in template-driven,
reactive and signal forms.

```html
<hx-field label="Email">
  <input hx-input type="email" [formField]="form.email" />
</hx-field>
```

Without a field (a table cell, a label that wraps its checkbox):

- Give every control a visible `<label>` (wrap the control in it, or use `for`/`id`) or an `aria-label`; a
  placeholder is a hint.
- The invalid look comes from `aria-invalid="true"` and from Angular's `ng-invalid ng-touched` classes.

The demo page "Helix UI Form" shows all of this, including a signal form with
`required`, `minLength` and `email` validators and a loading submit button.

## Tokens

The look comes from the design tokens `--h-inputtext-*`, `--h-textarea-*`, `--h-checkbox-*`, `--h-radiobutton-*`, `--h-toggleswitch-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
