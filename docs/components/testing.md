# Testing

## Use in an app

`@gravionlabs/helix-ui/testing` is a secondary entry point with **component test harnesses** on the Angular CDK
(`@angular/cdk/testing`): classes that find a Helix component in a test and read or drive it the way a user does,
so that a test does not depend on the component's DOM. They work with `TestbedHarnessEnvironment` and with
the other CDK harness environments. The decision is [ADR 0024](../adr/0024-component-test-harnesses-in-helix-ui-testing.md).

The harnesses come with `@gravionlabs/helix-ui`; its peer dependency `@angular/cdk` brings the harness environment, so
an app installs nothing else:

```bash
npm install @gravionlabs/helix-ui @angular/cdk
```

Import them in tests only. A loader of the fixture finds what is inside the component; a dialog and other overlays
live outside it, so load them with `documentRootLoader`:

```ts
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HxDialogHarness, HxFieldHarness } from '@gravionlabs/helix-ui/testing';

const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
const dialog = await root.getHarness(HxDialogHarness.with({ title: 'Clone vault' }));
const url = await dialog.getHarness(HxFieldHarness.with({ label: 'Repository URL' }));
```

The spec of the reference form dialog,
[`form-patterns-demo.spec.ts`](https://github.com/GravionLabs/helix/blob/main/apps/helix-demo/src/app/pages/uikit/form-patterns/form-patterns-demo.spec.ts),
uses them throughout.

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
const select = await country.getHarness(HxSelectHarness);
```

## HxSelectHarness

The harness of [`hx-select`](select.md). Host selector: `hx-select`. The panel lives in a CDK overlay; the harness
finds it by the `aria-controls` id of the trigger, so several selects in one test do not mix.

| Filter        | Type               | Description                                                                                              |
| ------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| `label`       | `string \| RegExp` | The accessible name of the combobox: its `aria-label`, else the text of `label[for=<id>]` (without `*`). |
| `placeholder` | `string \| RegExp` | The shown placeholder; a select with a selected value shows none.                                        |

| Method                | Returns                   | Description                                                                                           |
| --------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `getLabel()`          | `string \| null`          | The accessible name as for the `label` filter; `null` without one.                                    |
| `open()`              | `void`                    | Opens the panel; nothing happens when it is open or the select is disabled.                           |
| `close()`             | `void`                    | Closes the panel with Escape on the trigger.                                                          |
| `isOpen()`            | `boolean`                 | `aria-expanded` of the trigger.                                                                       |
| `getValueText()`      | `string`                  | The text of `.hx-select-label`; `''` while the placeholder is shown.                                  |
| `getPlaceholder()`    | `string`                  | The placeholder while it is shown; `''` once a value is selected.                                     |
| `getOptions(filter?)` | `HxSelectOptionHarness[]` | The options of the panel, filtered by `text`; opens the panel and leaves it open. `[]` when disabled. |
| `selectOption(text)`  | `void`                    | Opens the panel and clicks the first matching option; throws when there is none or it is disabled.    |
| `filter(query)`       | `void`                    | Opens the panel and replaces the text of `.hx-select-filter` with the query; throws without `filter`. |
| `clear()`             | `void`                    | Clicks `.hx-select-clear`; nothing happens when there is none.                                        |
| `isDisabled()`        | `boolean`                 | Whether the trigger is disabled.                                                                      |
| `isInvalid()`         | `boolean`                 | `aria-invalid` of the trigger.                                                                        |
| `isRequired()`        | `boolean`                 | `aria-required` of the trigger (set by a surrounding `hx-field`).                                     |
| `focus()`, `blur()`   | `void`                    | Focus or blur the trigger.                                                                            |

A string filter matches the whole text; use a `RegExp` for a part of it.

jsdom has no `Element.prototype.scrollIntoView`, which the CDK listbox calls when an option is picked: a test in
jsdom sets it first (`Element.prototype.scrollIntoView = () => {};`).

### HxSelectOptionHarness

One option of the panel (`.hx-select-option`), returned by `getOptions`. Filter: `text` (`string | RegExp`).

| Method         | Returns   | Description             |
| -------------- | --------- | ----------------------- |
| `getText()`    | `string`  | The text of the option. |
| `isSelected()` | `boolean` | `aria-selected`.        |
| `isDisabled()` | `boolean` | `aria-disabled`.        |
| `click()`      | `void`    | Clicks the option.      |

```ts
const city = await loader.getHarness(HxSelectHarness.with({ label: 'City' }));

const [berlin] = await city.getOptions({ text: 'Berlin' });
expect(await berlin.isSelected()).toBe(false);

await city.selectOption('Berlin');
expect(await city.getValueText()).toBe('Berlin');
expect(await city.isOpen()).toBe(false);
```

## HxChipsInputHarness

The harness of [`hx-chips-input`](chips-input.md). Host selector: `hx-chips-input`.

| Filter  | Type               | Description                                                                                                |
| ------- | ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `label` | `string \| RegExp` | The accessible name of the text field: its `aria-label`, else the text of `label[for=<id>]` (without `*`). |

| Method                   | Returns          | Description                                                                            |
| ------------------------ | ---------------- | -------------------------------------------------------------------------------------- |
| `getLabel()`             | `string \| null` | The accessible name as for the `label` filter; `null` without one.                     |
| `getEntries()`           | `string[]`       | The entries, in their order.                                                           |
| `add(text)`              | `void`           | Types the text and presses Enter.                                                      |
| `type(text)`             | `void`           | Replaces the text of the field; a comma adds what stands before it.                    |
| `getText()`              | `string`         | The text that is no entry yet.                                                         |
| `remove(text)`           | `void`           | Presses the remove button of the entry; throws when there is none or it is not usable. |
| `getAnnouncement()`      | `string`         | What the live region says about the last change.                                       |
| `getSuggestions()`       | `string[]`       | The open suggestions; `[]` while they are closed.                                      |
| `selectSuggestion(text)` | `void`           | Clicks the matching open suggestion; throws when there is none.                        |
| `isDisabled()`           | `boolean`        | Whether the text field is disabled.                                                    |
| `isReadonly()`           | `boolean`        | Whether the text field is read-only.                                                   |
| `isInvalid()`            | `boolean`        | `aria-invalid` of the text field.                                                      |
| `isRequired()`           | `boolean`        | `aria-required` of the text field (set by a surrounding `hx-field`).                   |
| `focus()`, `blur()`      | `void`           | Focus or blur the text field; leaving it adds its text.                                |

```ts
const tags = await loader.getHarness(HxChipsInputHarness.with({ label: 'Tags' }));
await tags.add('urgent');
expect(await tags.getEntries()).toEqual(['urgent']);

await tags.remove('urgent');
expect(await tags.getAnnouncement()).toBe('urgent removed');
```

## HxSwitchHarness

The harness of [`input[hx-switch]`](form-controls.md). Host selector: `input[hx-switch]`.

| Filter     | Type               | Description                                                                                       |
| ---------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `label`    | `string \| RegExp` | The accessible name: `aria-label`, else the text of `label[for=<id>]` or of a wrapping `<label>`. |
| `checked`  | `boolean`          | Whether the switch is on.                                                                         |
| `disabled` | `boolean`          | Whether the switch is disabled.                                                                   |

| Method                 | Returns          | Description                                                                                   |
| ---------------------- | ---------------- | --------------------------------------------------------------------------------------------- |
| `getLabel()`           | `string \| null` | The accessible name as for the `label` filter (without `*`); `null` without one.              |
| `isChecked()`          | `boolean`        | The `checked` state of the input.                                                             |
| `isDisabled()`         | `boolean`        | Whether the input is disabled, by itself or by a disabled `<fieldset>`.                       |
| `isRequired()`         | `boolean`        | Whether the input has `required` or `aria-required="true"` (set by a surrounding `hx-field`). |
| `isInvalid()`          | `boolean`        | Whether the input carries `aria-invalid="true"`.                                              |
| `toggle()`             | `void`           | Clicks the input; nothing happens when it is disabled.                                        |
| `check()`, `uncheck()` | `void`           | Click only when the state differs; nothing happens when it is disabled.                       |
| `focus()`, `blur()`    | `void`           | Focus or blur the input.                                                                      |

```ts
const darkMode = await loader.getHarness(HxSwitchHarness.with({ label: 'Dark mode' }));
expect(await darkMode.isChecked()).toBe(false);

await darkMode.check();
expect(await darkMode.isChecked()).toBe(true);
```

The text of a wrapping `<label>` is read from the `labels` of the input, so it needs an environment that returns DOM
nodes from `getProperty`, as `TestbedHarnessEnvironment` does.

## HxCheckboxHarness

The harness of [`input[hx-checkbox]`](form-controls.md). Host selector: `input[hx-checkbox]`.

| Filter     | Type               | Description                                                                                       |
| ---------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `label`    | `string \| RegExp` | The accessible name: `aria-label`, else the text of `label[for=<id>]` or of a wrapping `<label>`. |
| `checked`  | `boolean`          | Whether the checkbox is checked.                                                                  |
| `disabled` | `boolean`          | Whether the checkbox is disabled.                                                                 |

| Method                 | Returns          | Description                                                                                   |
| ---------------------- | ---------------- | --------------------------------------------------------------------------------------------- |
| `getLabel()`           | `string \| null` | The accessible name as for the `label` filter (without `*`); `null` without one.              |
| `isChecked()`          | `boolean`        | The `checked` state of the input.                                                             |
| `isDisabled()`         | `boolean`        | Whether the input is disabled, by itself or by a disabled `<fieldset>`.                       |
| `isRequired()`         | `boolean`        | Whether the input has `required` or `aria-required="true"` (set by a surrounding `hx-field`). |
| `isInvalid()`          | `boolean`        | Whether the input carries `aria-invalid="true"`.                                              |
| `isIndeterminate()`    | `boolean`        | The `indeterminate` state of the input.                                                       |
| `toggle()`             | `void`           | Clicks the input; nothing happens when it is disabled.                                        |
| `check()`, `uncheck()` | `void`           | Click only when the state differs; nothing happens when it is disabled.                       |
| `focus()`, `blur()`    | `void`           | Focus or blur the input.                                                                      |

```ts
const all = await loader.getHarness(HxCheckboxHarness.with({ label: 'Select all' }));
expect(await all.isIndeterminate()).toBe(true);

await all.toggle();
expect(await all.isIndeterminate()).toBe(false);
```

The text of a wrapping `<label>` is read from the `labels` of the input, so it needs an environment that returns DOM
nodes from `getProperty`, as `TestbedHarnessEnvironment` does.

## HxButtonHarness

The harness of [`button[hx-button]` and `a[hx-button]`](button.md). Host selector:
`button[hx-button], a[hx-button]`. The accessible name is the `aria-label`, else the trimmed text, so an icon-only
button is found by its label; `aria-labelledby` is not resolved.

| Filter     | Type               | Description                        |
| ---------- | ------------------ | ---------------------------------- |
| `text`     | `string \| RegExp` | The accessible name of the button. |
| `disabled` | `boolean`          | Whether the button is disabled.    |

| Method         | Returns   | Description                                                       |
| -------------- | --------- | ----------------------------------------------------------------- |
| `getText()`    | `string`  | The accessible name of the button.                                |
| `isDisabled()` | `boolean` | Whether the element carries `disabled` or `aria-disabled="true"`. |
| `click()`      | `void`    | Clicks the button; a disabled button ignores the click.           |
| `focus()`      | `void`    | Focuses the button.                                               |

```ts
const save = await loader.getHarness(HxButtonHarness.with({ text: 'Save' }));
expect(await save.isDisabled()).toBe(false);
await save.click();
```

## HxSelectButtonHarness

The harness of [`hx-select-button`](select-button.md). Host selector: `hx-select-button`. An option is named by the
`aria-label` of its button, else its trimmed text, so the options of an icon-only control (an option template) are
found by their labels.

| Filter  | Type               | Description                                                       |
| ------- | ------------------ | ----------------------------------------------------------------- |
| `label` | `string \| RegExp` | The `aria-label` of the group; `aria-labelledby` is not resolved. |

| Method                   | Returns    | Description                                                                      |
| ------------------------ | ---------- | -------------------------------------------------------------------------------- |
| `getOptions()`           | `string[]` | The accessible names of the options, in their order.                             |
| `getSelected()`          | `string[]` | The names of the options with `aria-pressed="true"`; `[]` when none is selected. |
| `select(name)`           | `void`     | Clicks the first matching option; throws when there is none or it is disabled.   |
| `isOptionDisabled(name)` | `boolean`  | Whether the first matching option is disabled; throws when there is none.        |
| `isDisabled()`           | `boolean`  | Whether the whole control is disabled (`hx-select-button-disabled`).             |

`select` is a click: with `multiple` it toggles the option, and with a single choice a click on the selected option
clears it unless `allowEmpty` is off. `name` is a `string \| RegExp`.

```ts
const alignment = await loader.getHarness(HxSelectButtonHarness.with({ label: 'Text alignment' }));

await alignment.select('Align center');
expect(await alignment.getSelected()).toEqual(['Align center']);
```

## HxToggleButtonHarness

The harness of [`hx-toggle-button`](toggle-button.md). Host selector: `hx-toggle-button`.

| Filter  | Type               | Description                              |
| ------- | ------------------ | ---------------------------------------- |
| `label` | `string \| RegExp` | The accessible name of the inner button. |

| Method         | Returns   | Description                                                                                     |
| -------------- | --------- | ----------------------------------------------------------------------------------------------- |
| `getLabel()`   | `string`  | The `aria-label` of the inner button, else its trimmed text; `aria-labelledby` is not resolved. |
| `isPressed()`  | `boolean` | `aria-pressed` of the button.                                                                   |
| `toggle()`     | `void`    | Clicks the button; a disabled button ignores the click.                                         |
| `isDisabled()` | `boolean` | Whether the button is disabled.                                                                 |

Without an `ariaLabel` the name is the text of the current state (`onLabel` or `offLabel`), so it changes with a
toggle.

```ts
const bold = await loader.getHarness(HxToggleButtonHarness.with({ label: 'Bold' }));

await bold.toggle();
expect(await bold.isPressed()).toBe(true);
```

## HxDialogHarness

The harness of an open dialog: the box (`hx-dialog-frame`) of [`hx-dialog`](dialog.md) and of the dialogs opened with
`HxDialogService`. Host selector: `hx-dialog-frame`. A dialog lives in the CDK overlay container, outside the
component under test: load it with `TestbedHarnessEnvironment.documentRootLoader(fixture)`.

| Filter  | Type               | Description                                  |
| ------- | ------------------ | -------------------------------------------- |
| `title` | `string \| RegExp` | The text of the header (`.hx-dialog-title`). |

| Method                   | Returns          | Description                                                                                                                      |
| ------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `getTitle()`             | `string \| null` | The text of the title; `null` without a header.                                                                                  |
| `getContentText()`       | `string`         | The text of `.hx-dialog-content`, without the title and the footer.                                                              |
| `isClosable()`           | `boolean`        | Whether the dialog shows the close button (`.hx-dialog-close`, named by `closeLabel`).                                           |
| `close()`                | `void`           | Clicks the close button; throws when there is none. A [`canClose`](dialog.md#ask-before-closing) guard may keep the dialog open. |
| `getHarness(query)`      | `T`              | The harness of a component inside the dialog (title, content or footer); throws when there is none.                              |
| `getAllHarnesses(query)` | `T[]`            | All matching harnesses inside the dialog.                                                                                        |

```ts
const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
const profile = await root.getHarness(HxDialogHarness.with({ title: 'Edit profile' }));
const error = await profile.getHarness(HxMessageHarness.with({ severity: 'error' }));
expect(await error.getText()).toBe('Name is taken');

await profile.close();
expect(fixture.componentInstance.open()).toBe(false);
```

As every CDK content container, the harness also has `getHarnessOrNull`, `hasHarness` and `getChildLoader`.

## HxMessageHarness

The harness of [`hx-message`](message.md). Host selector: `hx-message`.

| Filter     | Type                       | Description                                                                |
| ---------- | -------------------------- | -------------------------------------------------------------------------- |
| `severity` | `HxMessageHarnessSeverity` | `'success'`, `'info'`, `'warn'`, `'error'`, `'secondary'` or `'contrast'`. |
| `text`     | `string \| RegExp`         | The text of the message (`.hx-message-text`).                              |

| Method          | Returns                    | Description                                                       |
| --------------- | -------------------------- | ----------------------------------------------------------------- |
| `getSeverity()` | `HxMessageHarnessSeverity` | The severity, from the `hx-message-<severity>` class.             |
| `getText()`     | `string`                   | The text of the message.                                          |
| `getRole()`     | `string \| null`           | The `role`: `alert` for `error`, else `status`.                   |
| `isClosable()`  | `boolean`                  | Whether the message shows the close button (`.hx-message-close`). |
| `close()`       | `void`                     | Clicks the close button; throws when there is none.               |

A closed message (by the button or by `life`) stays in the DOM with the `hidden` attribute, so a loader still finds
it.

```ts
const error = await loader.getHarness(HxMessageHarness.with({ severity: 'error' }));
expect(await error.getRole()).toBe('alert');
expect(await error.getText()).toBe('The card was declined.');

await error.close();
expect(await (await error.host()).getAttribute('hidden')).not.toBeNull();
```

## HxListHarness

The harness of [`hx-list`](list-row.md). Host selector: `hx-list`.

| Filter  | Type               | Description                                                   |
| ------- | ------------------ | ------------------------------------------------------------- |
| `label` | `string \| RegExp` | The `aria-label` of the list (`aria-labelledby` is not read). |

| Method              | Returns                | Description                                                                                                  |
| ------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `getRole()`         | `'group' \| 'listbox'` | The `role`: `group` for a list with `role="list"` (the default), else `listbox`.                             |
| `getRows(filter?)`  | `HxListRowHarness[]`   | The rows inside the list, filtered as [`HxListRowHarness`](#hxlistrowharness); includes nested and `hidden`. |
| `getSelectedRows()` | `HxListRowHarness[]`   | The rows with `isSelected()`.                                                                                |

```ts
const results = await loader.getHarness(HxListHarness.with({ label: 'Results' }));
expect(await results.getRole()).toBe('listbox');

const [hit] = await results.getRows({ text: 'Release notes' });
await hit.click();

expect(await hit.isSelected()).toBe(true);
expect(await results.getSelectedRows()).toHaveLength(1);
```

## HxListRowHarness

The harness of [`[hx-list-row]`](list-row.md). Host selector: `button[hx-list-row], a[hx-list-row]`.

| Filter     | Type               | Description                                       |
| ---------- | ------------------ | ------------------------------------------------- |
| `text`     | `string \| RegExp` | The accessible name: `aria-label`, else the text. |
| `selected` | `boolean`          | Whether the row is selected, as `isSelected()`.   |

| Method         | Returns   | Description                                                                                        |
| -------------- | --------- | -------------------------------------------------------------------------------------------------- |
| `getText()`    | `string`  | The accessible name: `aria-label`, else the trimmed text of the row, `.hx-list-row-meta` included. |
| `isSelected()` | `boolean` | `aria-selected` (in a listbox) or `aria-pressed` (a button in a list), whichever is set.           |
| `isDisabled()` | `boolean` | A disabled button (also by a `<fieldset>`) or `aria-disabled="true"`.                              |
| `click()`      | `void`    | Clicks the row; a disabled button emits no click, an `aria-disabled` row does.                     |
| `focus()`      | `void`    | Focuses the row.                                                                                   |

A selected link in a list carries `aria-current="true"` instead of `aria-selected` or `aria-pressed`, so
`isSelected()` is `false` for it.

```ts
const main = await loader.getHarness(HxListRowHarness.with({ text: /^main/ }));
expect(await main.isDisabled()).toBe(false);

await main.click();
expect(await main.isSelected()).toBe(true);
```
