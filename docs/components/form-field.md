# Form field

`hx-field` is a form field around one control. It renders the label, the hint, the error and the required marker
and does the wiring between them, so a form writes no `<label for>`, no message id and no `aria-*` attribute.

```html
<hx-field label="Name" error="Enter your name">
  <input hx-input formControlName="name" />
</hx-field>

<hx-field label="Email" hint="We never share it">
  <input hx-input type="email" [formField]="signup.email" />
</hx-field>

<hx-field label="City" error="Pick a city">
  <hx-select required [options]="cities" [(ngModel)]="city" />
</hx-field>

<hx-field label="Dark mode">
  <input type="checkbox" hx-switch [formField]="signup.darkMode" />
</hx-field>
```

| Input      | Type             | Default | Description                                                                 |
| ---------- | ---------------- | ------- | --------------------------------------------------------------------------- |
| `label`    | `string`         |         | The visible label.                                                          |
| `hint`     | `string`         |         | Help text below the control.                                                |
| `error`    | `string \| null` |         | The error text; it replaces the message of the form's error.                |
| `required` | `boolean`        | `false` | Marks the field as required; the control's validator or attribute does too. |

## The control

Put exactly one control in the field: `hx-input` (input or textarea), `hx-checkbox`, `hx-radio`, `hx-switch`,
`hx-select`, `hx-input-number`, `hx-password`, `hx-auto-complete`, `hx-date-picker`, `hx-date-time-picker`,
`hx-time-picker`, `hx-multi-select` or `hx-date-time-range-picker`. A checkbox, radio or switch stands before the
label on one line. Float label and input group are not supported inside a field.

The last nine are composite controls: the field writes nothing into them, and each binds the wiring below to its
own focusable element (the text field; for `hx-select` and `hx-multi-select` the trigger). The trigger of
`hx-multi-select` is no labelable element, so it also gets the label as `aria-labelledby` unless you set `ariaLabel`
or `ariaLabelledby`; a click on that label does not focus it. An inline picker has no text field: the field
shows its label, hint and error, but the label points at nothing and no ARIA attribute is set, so name the calendar
or time row with `ariaLabel`.

## Wiring

- **Id:** the control gets a generated `id` unless it has one (`inputId` for a composite control); the label points
  at it.
- **Description:** `aria-describedby` holds the ids of the hint and the error while they are shown. Ids you set
  yourself (`ariaDescribedby` for a composite control) stay.
- **Required:** from the `required` input, the control's `required` attribute, `Validators.required` /
  `Validators.requiredTrue` or a signal forms `required()` rule. The control gets `aria-required="true"`; the `*`
  in the label is visual only. The `required` input does not add a validator.
- **Invalid:** with a form on the control (`ngModel`, `formControl`, `formControlName` or `[formField]`), it is
  invalid when the form says so **and** it is touched; `aria-invalid="true"` and the error appear then. A composite
  control in a field shows its invalid look at the same moment.
- **Error text:** `error`, else with signal forms the `message` of the first error. Reactive and template-driven
  errors carry no message, so set `error`. Without a form, a set `error` shows at once.
- The error sits in a polite live region.

## Tokens

The field has no tokens of its own: type is `--h-font-size-sm`, the gaps are `--h-space-*`, the hint is
`--h-text-muted-color` and the error and the required marker are `--h-form-field-invalid-placeholder-color`
(see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
