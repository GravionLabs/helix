# Testing

`@gravionlabs/helix-ui/testing` is a secondary entry point with **component test harnesses** on the Angular CDK
(`@angular/cdk/testing`): classes that find a Helix component in a test and read or drive it the way a user does,
so that a test does not depend on the component's DOM. `@angular/cdk` is already a peer dependency of
`@gravionlabs/helix-ui`; the harnesses need no other package. They work with `TestbedHarnessEnvironment` and with
the other CDK harness environments. The decision is [ADR 0016](../adr/0016-component-test-harnesses-in-helix-ui-testing.md).

```ts
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HxFieldHarness } from '@gravionlabs/helix-ui/testing';

const loader = TestbedHarnessEnvironment.loader(fixture);
const email = await loader.getHarness(HxFieldHarness.with({ label: 'Email' }));
```

> The entry point is not yet in the `exports` of the published package (#1320). Until then the import path resolves
> only inside this repository.

## Conventions

- A harness extends `ComponentHarness` of `@angular/cdk/testing`. Its `static hostSelector` is the selector of the
  component; `static with(options)` returns a `HarnessPredicate` with the filters of
  `Hx<Name>HarnessFilters extends BaseHarnessFilters` (so `selector` and `ancestor` work as well).
- Names: `Hx<Name>Harness` in `projects/ui/testing/<name>-harness.ts`, its spec `<name>-harness.spec.ts` next to it.
- A harness reads the DOM by role, ARIA attribute and the documented `hx-*` classes only. It imports no component
  of `@gravionlabs/helix-ui`, so the entry point does not bundle the components.
- Content in a CDK overlay (the panel of a select, a dialog) is located with `documentRootLocatorFactory()`.
- Every harness is exported from `projects/ui/testing/public_api.ts` and has a section on this page.
- All methods are `async`; a method that reads an optional part returns `null` when the part is absent.

## HxFieldHarness

The harness of [`hx-field`](form-field.md). Host selector: `hx-field`.

| Filter  | Type               | Description                                                      |
| ------- | ------------------ | ---------------------------------------------------------------- |
| `label` | `string \| RegExp` | The text of the label (`.hx-field-label`), without the `*` mark. |

| Method                    | Returns               | Description                                                                                                                |
| ------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `getLabel()`              | `string \| null`      | The text of the label without the required marker; `null` without a label.                                                 |
| `getHint()`               | `string \| null`      | The text of `.hx-field-hint`; `null` without a hint.                                                                       |
| `getError()`              | `string \| null`      | The text of `.hx-field-error` while it has `.hx-field-error-shown`; else `null`.                                           |
| `isRequired()`            | `boolean`             | Whether the field shows the required marker, or the control carries `aria-required="true"`.                                |
| `isInvalid()`             | `boolean`             | Whether the control (or, in a composite control such as `hx-select`, its focusable element) carries `aria-invalid="true"`. |
| `getControl()`            | `TestElement \| null` | The first element inside `.hx-field-control`; `null` when the field is empty.                                              |
| `getHarness(query)`       | `T`                   | The harness of a control inside the field (in `.hx-field-control`); throws when there is none.                             |
| `getHarnessOrNull(query)` | `T \| null`           | As `getHarness`, but `null` when there is none.                                                                            |

With a form on the control, the field shows the error only once the control is invalid and touched
([ADR 0011](../adr/0011-hx-field-wiring-context-and-error-visibility.md)): `getError()` is `null` before, so a test
blurs the control or submits the form first.

```ts
const name = await loader.getHarness(HxFieldHarness.with({ label: 'Name' }));
expect(await name.isRequired()).toBe(true);
expect(await name.getError()).toBeNull();

const input = (await name.getControl())!;
await input.focus();
await input.blur();

expect(await name.getError()).toBe('Enter your name');
expect(await name.isInvalid()).toBe(true);
```

A control harness is found inside the field with `getHarness`, so that a test reaches the control by its label:

```ts
const country = await loader.getHarness(HxFieldHarness.with({ label: 'Country' }));
const select = await country.getHarness(SomeSelectHarness);
```
