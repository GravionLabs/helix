# Form field

`hx-field` is a form field around one control. It renders the label, the hint, the error and the required marker
and does the wiring between them, so a form writes no `<label for>`, no message id and no `aria-*` attribute.

```ts
import { HxField, HxForm, HxInput } from '@gravionlabs/helix-ui';
```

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
| `group`    | `boolean`        | `false` | The label names a group around the controls ([Groups](#groups)).            |

The inputs of an inherited value are in [Inherited value](#inherited-value).

## The control

Without [`group`](#groups), put exactly one control in the field: `hx-input` (input or textarea), `hx-checkbox`, `hx-radio`, `hx-switch`,
`hx-select`, `hx-input-number`, `hx-password`, `hx-auto-complete`, `hx-date-picker`, `hx-date-time-picker`,
`hx-time-picker`, `hx-multi-select`, `hx-date-time-range-picker` or `hx-chips-input`. A checkbox, radio or switch stands before the
label on one line. Float label is not supported inside a field.

An [`hx-input-group`](input-group.md) is a wrapper: the field wires its first `input[hx-input]` like a plain one, in
all three form APIs, and writes nothing into the buttons and addons. A group without such an input is reported as an
error in development. A group with several inputs stays outside the field.

```html
<hx-field label="Folder" [error]="form.controls.folder.errors?.['Required']" required>
  <hx-input-group>
    <input hx-input formControlName="folder" />
    <button hx-button type="button" severity="secondary" (click)="browse()">Browse</button>
  </hx-input-group>
</hx-field>
```

The last nine are composite controls: the field writes nothing into them, and each binds the wiring below to its
own focusable element (the text field; for `hx-select` and `hx-multi-select` the trigger). The trigger of
`hx-multi-select` is no labelable element, so it also gets the label as `aria-labelledby` unless you set `ariaLabel`
or `ariaLabelledby`; a click on that label does not focus it. An inline picker has no text field: the field
shows its label, hint and error, but the label points at nothing and no ARIA attribute is set, so name the calendar
or time row with `ariaLabel`.

## Wiring

- **Id:** the control gets a generated `id` unless it has one (`inputId` for a composite control); the label points
  at it.
- **Description:** `aria-describedby` holds the ids of the [inherited text](#inherited-value), the hint and the error
  while they are shown. Ids you set
  yourself (`ariaDescribedby` for a composite control) stay.
- **Required:** from the `required` input, the control's `required` attribute, `Validators.required` /
  `Validators.requiredTrue` or a signal forms `required()` rule. The control gets `aria-required="true"`; the `*`
  in the label is visual only. The `required` input does not add a validator.
- **Invalid:** with a form on the control (`ngModel`, `formControl`, `formControlName` or `[formField]`), it is
  invalid when the form says so **and** it is touched (inside [`hxForm`](#errors-after-the-first-submit): **and** the
  form was submitted); `aria-invalid="true"` and the error appear then. A composite control in a field shows its
  invalid look at the same moment.
- **Error text:** `error`, else with signal forms the `message` of the first error. Reactive and template-driven
  errors carry no message, so set `error`. Without a form, a set `error` shows at once.
- The error sits in a polite live region.

## Errors after the first submit

Put `hxForm` on the `<form>` so that its fields show no error while the user fills the form in for the first time:

```html
<form hxForm [formGroup]="form" (ngSubmit)="save()">
  <hx-field label="Name" error="Enter your name">
    <input hx-input formControlName="name" />
  </hx-field>
  <button hx-button type="submit">Save</button>
</form>
```

- Before the first submit a field shows no error, and its control gets no `aria-invalid` and no invalid look, also
  after the user leaves it. The field has the class `hx-field-unsubmitted` then.
- The submit shows the error of every invalid field. After it, a field shows its error whenever its control is
  invalid, so also when the user leaves it.
- `HxForm` listens to the native `submit` and `reset` events, so it works with reactive, template-driven and signal
  forms. A signal form without `formRoot` calls `preventDefault()` in its `(submit)` handler, as without `hxForm`.
- `submitted` (a signal) tells whether the form was submitted. `reset()` and a native reset event clear it. A reset
  of the values in code (`form.reset()`) sends no event: call `reset()` of the directive too
  (`#hxForm="hxForm"`).
- `hxForm` is opt-in: a field outside it shows its error once its control is invalid and touched. A set `error` on a
  control without a form still shows at once.

| Member      | Type              | Description                                                   |
| ----------- | ----------------- | ------------------------------------------------------------- |
| `submitted` | `Signal<boolean>` | Whether the form was submitted since it was created or reset. |
| `reset()`   | `() => void`      | Clears `submitted`.                                           |

## Groups

Radios of one question, an `hx-slider` and an `hx-select-button` have no single element a `<label for>` can name.
Put them in a field with `group`:

```html
<hx-field label="Theme" group error="Pick a theme">
  <label><input type="radio" hx-radio value="light" formControlName="theme" /> Light</label>
  <label><input type="radio" hx-radio value="dark" formControlName="theme" /> Dark</label>
</hx-field>

<hx-field label="Price" group hint="In euros">
  <hx-slider range formControlName="price" ariaLabelStart="Lowest price" ariaLabelEnd="Highest price" />
</hx-field>

<hx-field label="Alignment" group>
  <hx-select-button formControlName="align" [options]="['Left', 'Right']" />
</hx-field>
```

- The box around the controls is the group: `role="radiogroup"` when it holds `input[hx-radio]` elements,
  `role="group"` otherwise. The label names it with `aria-labelledby`; a click on the label focuses nothing.
- The group carries `aria-describedby` (hint, error), `aria-invalid` and `aria-required`, on the same conditions as
  in [Wiring](#wiring). The field writes nothing into the controls.
- Put the controls of one question in the group, each radio with its own `<label>`. Template-driven radios count as
  touched as soon as the user leaves one of them.
- `hx-slider` and `hx-select-button` also carry the hint and error as `aria-describedby` of their thumbs or buttons,
  next to the ids of their `ariaDescribedby` input, and show their invalid look with the field. One of them per field.
- The field's label also names a slider thumb you gave no name (`ariaLabel`, `ariaLabelStart`, `ariaLabelEnd`,
  `ariaLabelledby`, or for a single slider `inputId`).

## Inherited value

A setting often has a default or the value of a level above. `inherited` tells the field which value holds while its
control has none of its own, and from where.

```html
<hx-field label="Parallel jobs" [inherited]="{ value: '10', source: 'default' }">
  <hx-input-number formControlName="jobs" />
</hx-field>
```

| The control is | The field shows                                          |
| -------------- | -------------------------------------------------------- |
| Empty          | "In force: 10 (default)"                                 |
| Filled         | "Overridden, instead of 10 (default)" and a Reset button |

- Empty means `null`, `undefined`, `''` or an empty list. `false` and `0` are values of their own.
- **Reset** empties the control through its form (`''` for a text, `[]` for a list, else `null`), marks it dirty and
  puts the focus on it. Its accessible name is "Reset to 10 (default)". A disabled or read-only control gets no
  button.
- The text is part of `aria-describedby`.
- It needs a form bound to the control (`ngModel`, `formControl`, `formControlName` or `[formField]`); without one the
  field shows nothing of it. It works with `hx-input`, `hx-input-number`, `hx-select`, `hx-time-picker`,
  `hx-chips-input` and `hx-checkbox`; for a checkbox the text and the button stand beside the label.
- A checkbox is empty while its form value is `null`, and is unchecked then. Signal forms type a checkbox as
  `boolean`, so use reactive or template-driven forms for one.
- Without `inherited` (also `null`, as while it is not loaded) the field is as without this feature.
- The value is not a `placeholder` and not filled into the control, so a saved copy does not stop following it.

| Input               | Type                       | Default                            | Description                                                      |
| ------------------- | -------------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `inherited`         | `HxInheritedValue \| null` |                                    | `{ value: string; source: string }`, the value that holds.       |
| `inheritedMessage`  | `string`                   | `In force: {0} ({1})`              | Shown while empty; `{0}` is the value, `{1}` the source.         |
| `overriddenMessage` | `string`                   | `Overridden, instead of {0} ({1})` | Shown with a value of its own.                                   |
| `resetLabel`        | `string`                   | `Reset`                            | The text of the button.                                          |
| `resetName`         | `string`                   | `Reset to {0} ({1})`               | Its accessible name; keep the text of `resetLabel` at its start. |

## Tokens

The field has no tokens of its own: type is `--h-font-size-sm`, the gaps are `--h-space-*`, the hint is
`--h-text-muted-color` and the error and the required marker are `--h-form-field-invalid-placeholder-color`
(see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
