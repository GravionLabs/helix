# Helix Zod

`@gravionlabs/helix-zod` is the Zod v4 adapter for Helix forms. The validators and their keys come from `@gravionlabs/helix-ui/validators`. Two independent features:

1. **Reactive-forms validator bridge** — `HelixZodValidators.fromZod()` converts a Zod field schema into an Angular `ValidatorFn` that emits `ValidatorKey`-keyed `ValidationErrors` — for anything that reads `control.errors`.
2. **Dynamic forms** — `HelixDynamicForm` generates a complete, validated form from a single annotated Zod object schema, built on Angular's signal forms (`@angular/forms/signals`).

---

## Installation

```bash
npm install @gravionlabs/helix-zod zod
```

## Peer Dependencies

| Package                                                | Version   |
| ------------------------------------------------------ | --------- |
| `@angular/core` / `@angular/common` / `@angular/forms` | `>=22`    |
| `@gravionlabs/helix-ui`                                | `>=0.1.0` |
| `zod`                                                  | `^4.6.6`  |

`@gravionlabs/helix-shell` is no longer a peer: the widgets draw their fields with `hx-field` of `helix-ui`. An app that
uses the shell only through `helix-zod` can uninstall it, together with its stylesheets. An app that uses
`HelixFormField` or other parts of the shell itself has to keep `@gravionlabs/helix-shell` in its own dependencies.

---

## Styles

The built-in widgets draw their fields (label, hint, error, required marker) with `hx-field` and their controls
(`input[hx-input]`, `hx-input-number`, `hx-select`, `input[hx-checkbox]`, `button[hx-button]`) with
`@gravionlabs/helix-ui`. They have no styles of their own for these: the app must load the helix-ui styles and tokens
(`@gravionlabs/helix-ui/styles.css` and `tokens.css`, see [Helix UI](HELIX-UI.md)) or the fields render unstyled.

Label, hint and error are tied to the control: a click on the label focuses it, and a screen reader hears the hint or
the error with it. The error shows once the field was touched, and takes the place of the hint.

---

## Dynamic Forms from Zod Schemas

### Quick start

```ts
import { z } from 'zod';
import { HelixDynamicForm, helixMeta, provideHelixDynamicForms } from '@gravionlabs/helix-zod';

const UserSchema = z.object({
  email: helixMeta(z.email('Invalid email'), { label: 'E-mail', placeholder: 'you@example.com' }),
  age: helixMeta(z.number().min(18, 'Must be 18+'), { label: 'Age' }),
  role: helixMeta(z.enum(['user', 'editor']), { label: 'Role' }),
  newsletter: helixMeta(z.boolean(), { label: 'Subscribe' }),
  frequency: helixMeta(z.enum(['daily', 'weekly']), {
    label: 'Frequency',
    hiddenWhen: (root) => !root['newsletter'],   // conditional visibility
  }),
});

// app.config.ts (or the `providers` of a route)
export const appConfig: ApplicationConfig = {
  providers: [provideHelixDynamicForms()],
};

@Component({
  imports: [HelixDynamicForm],
  template: `<helix-dynamic-form [schema]="schema" (submitted)="save($event)" />`,
})
export class UserForm {
  readonly schema = UserSchema;
  save(value: unknown) { /* value is UserSchema.parse()d */ }
}
```

Validation runs through signal forms' `validateStandardSchema` against the whole Zod schema — issue paths route each error to its field, including cross-field `.refine(..., { path })` errors.

### Widget inference

| Zod type                   | Widget                                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `z.string()`               | `text` (`z.email()` → `email`)                                   |
| `z.number()` / `z.int()`   | `number`                                                         |
| `z.boolean()`              | `checkbox`                                                       |
| `z.date()`                 | `date` (`Date \| null` model)                                    |
| `z.enum()` / `z.literal()` | `select`                                                         |
| `z.array()`                | `array` (add/remove UI)                                          |
| `z.object()`               | `object` (fieldset recursion)                                    |
| `z.discriminatedUnion()`   | `union` (variant switcher; switching **resets** the union value) |

Anything else needs a `widget` override in its metadata pointing at a registered (custom) widget — unmapped types throw in dev mode.

### Metadata (`HelixFieldMeta`)

Attach UI metadata with `helixMeta(schema, meta)` — it registers on the **same schema instance** (unlike `.meta()`, which clones; metadata must sit on the exact instance composed into the `z.object()` shape). Alternatively `schema.meta({ title, description, helix: {...} })` works: `title` → `label`, `description` → `hint`.

Keys: `label`, `placeholder`, `hint`, `widget`, `options`, `order`, `addLabel`/`removeLabel` (arrays), and the conditional engine: `hiddenWhen`, `disabledWhen` (string return = disabled reason), `readonlyWhen`, `requiredWhen` — all predicates over the root form value — plus `extraSchema(path)` as an escape hatch for arbitrary signal-forms rules.

### Custom widgets & error messages

```ts
provideHelixDynamicForms({
  widgets: [{ widget: 'rating', component: RatingWidget }],        // or override built-ins
  errorMessageResolver: (error, helixKey) =>
    helixKey === ValidatorKey.Required ? 'Pflichtfeld' : null, // null → default message
})
```

Custom widgets extend `HelixFieldWidgetBase` (inputs `field` + `descriptor`, computeds
`state`/`firstError`/`label`/`hint`/`fieldHint`/`placeholder`) and bind their control via `[formField]="field()"`. Draw
the field with `hx-field`:

```html
<hx-field [label]="label()" [hint]="fieldHint()" [error]="firstError()">
  <input hx-input fluid [formField]="field()" />
</hx-field>
```

**A widget of your own that uses `helix-form-field`** keeps working as long as your app depends on
`@gravionlabs/helix-shell` itself. To move it to `hx-field`:

- import `HxField` from `@gravionlabs/helix-ui` instead of `HelixFormField`;
- pass `fieldHint()` as `hint`: `hx-field` shows hint and error together, `fieldHint()` is empty while an error shows;
- keep `[error]="firstError()"`, which shows the error only after the field was touched;
- with a control that is bound by `value` and `valueChange` instead of `[formField]`, set
  `[required]="state().required()"`, as the field cannot read it from the form;
- for a control made of several inputs (radios, `hx-rating`), set `group` on the field: the label then names the
  controls instead of pointing at the first one.

### Notes & caveats

- Passing a new `schema` input **recreates the form and resets its state**.
- Provide your own `WritableSignal` via `[model]` to control/observe the raw value; otherwise an initial model is derived from the schema (`buildDefaultValue`).
- `submitted` emits the `schema.parse()`d output (defaults/transforms applied) — only when the form is valid.
- Lower-level building blocks are exported for advanced use: `zodToFieldDescriptors`, `buildHelixSchema`, `buildDefaultValue`, `helixFirstErrorMessage`, `fieldAtPath`.

---

## Reactive-Forms Bridge

```ts
import { z } from 'zod';
import { HelixZodValidators } from '@gravionlabs/helix-zod';

// Wrap any Zod field schema in a reactive form control
form = this.fb.group({
  email: ['', HelixZodValidators.fromZod(z.string().email('Invalid email'))],
  name:  ['', HelixZodValidators.fromZod(z.string().min(1, 'Required'), { allowEmpty: false })],
});
```

The value of each `ValidationErrors` key is the Zod message. `hx-field` does not read it from a reactive form: pass it as
`error`.

---

## API

### `HelixZodValidators.fromZod(schema, options?)`

Converts a Zod field schema into a Helix-compatible Angular `ValidatorFn`.

```ts
import type { ValidatorFn } from '@angular/forms';
import type { ZodSchema } from 'zod';
import type { ZodHelixOptions } from '@gravionlabs/helix-zod';

fromZod(schema: ZodSchema, options?: ZodHelixOptions): ValidatorFn
```

**Parameters**

| Parameter | Type              | Description                                                                                                                                                                 |
| --------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema`  | `ZodSchema`       | A Zod field schema. Prefer `UserSchema.shape.email` over a full object schema. Do **not** pass schemas with `.transform()` — use the pre-transform shape for form controls. |
| `options` | `ZodHelixOptions` | Optional configuration (see below).                                                                                                                                         |

### `ZodHelixOptions`

```ts
export interface ZodHelixOptions {
  fallbackKey?: ValidatorKey; // required when schema uses .refine() / .superRefine()
  allowEmpty?: boolean;            // default: true
}
```

---

## Zod v4 → `ValidatorKey` Mapping

> This library targets **Zod v4**. Zod v4 introduced breaking changes from v3:
> `invalid_string` → `invalid_format` (with a `format` property), `too_small`/`too_big` use `origin` instead of `type`, and `not_integer` was replaced by `invalid_type` with `expected: 'int'`.

| Zod v4 issue code | Condition                                     | `ValidatorKey`                     |
| ----------------- | --------------------------------------------- | ---------------------------------- |
| `invalid_type`    | value is `''`, `null`, or `undefined`         | `Required`                         |
| `invalid_type`    | `expected === 'int'`                          | `Integer`                          |
| `invalid_type`    | `expected === 'number'` / `'float'`           | `Number`                           |
| `invalid_format`  | `format === 'email'`                          | `Email`                            |
| `invalid_format`  | `format === 'regex'`                          | `Pattern`                          |
| `invalid_format`  | `format === 'datetime'` / `'date'` / `'time'` | `Date`                             |
| `too_small`       | `origin === 'string'` or `'array'`            | `MinLength`                        |
| `too_big`         | `origin === 'string'` or `'array'`            | `MaxLength`                        |
| `too_small`       | `origin === 'number'`                         | `Min`                              |
| `too_big`         | `origin === 'number'`                         | `Max`                              |
| `custom`          | —                                             | requires `fallbackKey` (see below) |
| anything else     | —                                             | requires `fallbackKey` (see below) |

All issues from a single `safeParse` are processed simultaneously, producing one error key per issue — equivalent to stacking multiple `Validators` calls.

### Known gaps — no automatic mapping

| Scenario                      | Recommendation                                     |
| ----------------------------- | -------------------------------------------------- |
| `z.enum()` → `invalid_value`  | Use `fallbackKey` or keep using `Validators.oneOf` |
| `z.array()` item-level errors | Use `fallbackKey` or `Validators.allOf`            |
| `invalid_type` for `boolean`  | Helix has no `Boolean` key — use `fallbackKey`     |

---

## `allowEmpty` Behaviour

`Validators` defaults to `allowEmpty = true`: validation passes silently on empty values. `fromZod` mirrors this:

| Scenario                            | Recommended pattern                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| Optional field with format check    | Default `allowEmpty: true` — empty passes, invalid format shows error                          |
| Mandatory field (required + format) | Stack `Validators.required('msg')` alongside `fromZod(schema)`                                 |
| Required via Zod only               | `allowEmpty: false` — empty triggers `Required` (null/undefined) or `MinLength` (empty string) |

```ts
// Optional — empty passes, bad format shows Email error
HelixZodValidators.fromZod(z.string().email('Invalid email'))

// Required — must have a value; empty string → MinLength, null → Required
HelixZodValidators.fromZod(z.string().min(1, 'Name is required'), { allowEmpty: false })

// Stacked — explicit required message + Zod format check
[
  Validators.required('Email is required'),
  HelixZodValidators.fromZod(z.string().email('Invalid email')),
]
```

**Note:** when `allowEmpty: false` and the value is `null` or `undefined`, Zod emits `invalid_type` with its default mismatch message, not the message from `.min()` or `.email()`. Stack `Validators.required('...')` for a custom required message.

---

## `.refine()` and `fallbackKey`

`.refine()` and `.superRefine()` produce `ZodIssueCode.custom`, which has no automatic `ValidatorKey` mapping. Provide a `fallbackKey` to capture these errors:

```ts
const bannedUsernames = ['admin', 'root', 'system'];

HelixZodValidators.fromZod(
  z.string()
    .min(3, 'At least 3 characters')
    .refine((v) => !bannedUsernames.includes(v), 'Username is not allowed'),
  { fallbackKey: ValidatorKey.Pattern },
)
```

**Missing `fallbackKey` behaviour:**

- **Development** (`ngDevMode = true`): throws a descriptive error identifying the unmapped issue code and the failing issue JSON.
- **Production** (`ngDevMode = false`): the unmapped issue is silently skipped. The control remains invalid if other issues produce mapped errors.

---

## Component Example

```ts
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { type AbstractControl, ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { z } from 'zod';
import { HxField, HxInput } from '@gravionlabs/helix-ui';
import { Validators, ValidatorKey } from '@gravionlabs/helix-ui/validators';
import { HelixZodValidators } from '@gravionlabs/helix-zod';

// Define your schema once — reuse it for both API parsing and form validation
const UserSchema = z.object({
  email: z.string().email('Invalid email'),
  name:  z.string().min(1, 'Name is required'),
});

const bannedUsernames = ['admin', 'root'];

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, HxField, HxInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <hx-field label="Email" [error]="message(form.controls.email)">
        <input hx-input type="email" formControlName="email" />
      </hx-field>

      <hx-field label="Name" [error]="message(form.controls.name)">
        <input hx-input type="text" formControlName="name" />
      </hx-field>

      <hx-field label="Username" [error]="message(form.controls.username)">
        <input hx-input type="text" formControlName="username" />
      </hx-field>

      <button type="submit" [disabled]="form.invalid">Register</button>
    </form>
  `,
})
export class RegisterComponent {
  readonly #fb = inject(FormBuilder);

  form = this.#fb.group({
    // Stack required + Zod for a custom required message
    email: [
      '',
      [
        Validators.required('Email is required'),
        HelixZodValidators.fromZod(UserSchema.shape.email),
      ],
    ],

    // allowEmpty: false — Zod handles both empty and format validation
    name: [
      '',
      HelixZodValidators.fromZod(UserSchema.shape.name, { allowEmpty: false }),
    ],

    // .refine() requires fallbackKey
    username: [
      '',
      HelixZodValidators.fromZod(
        z.string()
          .min(3, 'At least 3 characters')
          .refine((v) => !bannedUsernames.includes(v), 'Username is not allowed'),
        { fallbackKey: ValidatorKey.Pattern },
      ),
    ],
  });

  /** The first message of a control; `hx-field` shows it once the control was touched. */
  protected message(control: AbstractControl): string | null {
    const first = Object.values(control.errors ?? {})[0];
    return typeof first === 'string' ? first : null;
  }

  protected onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // Parse the form value through the full schema for the API call
    const payload = UserSchema.parse(this.form.value);
    console.log(payload);
  }
}
```

### How errors surface in `hx-field`

`fromZod` stores the Zod error message as the value of the key (e.g. `{ Email: 'Invalid email' }`). `hx-field` shows the
`error` it is given once the control is invalid and touched; `message()` above takes the first string value.

The same errors are on `form.controls.email.errors`, so any code that reads `control.errors` (for example a summary of all field errors) works the same way.

---

## `UserSchema.shape` — Single Source of Truth

Using `UserSchema.shape.<field>` directly in `fromZod` eliminates duplicated validation rules between your API schema and your form:

```ts
// Without shape — rules written twice
z.string().email()              // API parsing
Validators.email('...')    // form (same rule, again)

// With shape — one definition drives both
HelixZodValidators.fromZod(UserSchema.shape.email)
```

> Do **not** pass fields with `.transform()` (e.g. a Luxon `IsoDateTime` field) into form controls. Use the input-only (pre-transform) field shape instead, or define a separate schema without the transform.

---

## Scope

App-level patterns (domain schemas, response validation, configuration checks at startup) live in your application; the
reactive-forms bridge provides only the Angular `ValidatorFn`.
