# Settings

Deep dive of the [UX style guide](STYLEGUIDE.md): read it when you add or change settings. It says how many settings
with defaults and inherited values stay readable. Fields, labels and validation follow [forms.md](forms.md).

A desktop or web app on `@gravionlabs/helix-app` uses [`HxSettingsView`](../HELIX-APP.md#settings): it has the
navigation, the groups and the rows. The rules below hold inside it and for settings an app lays out itself.

## Groups

- Settings are grouped by subject, not by the kind of control. A group has a title and at most about 8 fields; a
  larger subject is split. The carrier is [`hx-fieldset`](../components/fieldset.md) with a `legend`, or a section of
  `HxSettingsView`.
- With one or two groups, the page shows them below each other with `--h-space-6` between them.
- From 3 groups on, the page shows one group at a time ([`hx-tabs`](../components/tabs.md)) or has a navigation:
  `HxSettingsView`, or a `nav` with an [`hx-list`](../components/list-row.md) of `a[hx-list-row]`s whose open one has
  `current`.

## Saving

A setting either holds at once or is saved. The control says which.

| The value                | Control                                               | Button                      |
| ------------------------ | ----------------------------------------------------- | --------------------------- |
| Holds at once, on or off | `input[hx-switch]`                                    | none                        |
| Is saved, yes or no      | `input[hx-checkbox]`                                  | the Save button of its form |
| Is saved, any other kind | [its control](forms.md#which-control-for-which-value) | the Save button of its form |

- A form has one primary `hx-button`, `type="submit"`, that saves it. A visible form has exactly one; a group of
  switches alone has none.
- A view still has at most one filled primary `hx-button`, so it shows one form at a time: a page with all groups is
  one form, groups shown one at a time are a form each. In `HxSettingsView`, a page has at most one section with a
  `form`, and `toggle` items sit in a section without one, because there they are switches.
- While a save runs, the button has `[loading]`. A save that fails keeps the values as typed and shows an
  `hx-message severity="error"`.
- A switch that fails to apply goes back to the value in force and shows an `hx-message severity="error"` next to it.
  While it is being applied it is `disabled`, so it cannot be changed twice.

## Defaults and inherited values

A setting can have a default or the value of a level above (a workspace, an organization).

- An empty field says which value is in force and where it comes from, with the
  [`inherited`](../components/form-field.md#inherited-value) input of its `hx-field`: "In force: 10 (default)",
  "In force: main (workspace)". No `hint` repeats it. In `HxSettingsView` it is the `description` of the item
  ("Empty uses 10 (default)"), and a value nobody can change here is a `readonly` item with its `source`.
- A field with a value of its own says that it is overridden and offers **Reset**, which empties it: `inherited` does
  both. No app button does it.
- The value in force is not a `placeholder` and not filled into the field: a saved copy would stop following the
  default.
- While it is not known yet or could not be loaded, `inherited` is `null` and no text names a value.

```html
<hx-field label="Parallel jobs" [inherited]="{ value: '10', source: 'default' }">
  <hx-input-number formControlName="jobs" [min]="1" />
</hx-field>
```

## Fields that depend on a switch

- A field that counts only while a switch or checkbox is on sits directly below it, in the same group.
- While it is off, the field stays visible and is disabled: `disable()` of its form control, a `disabled()` rule of
  signal forms, or `disabled()` of the `HxSettingItem` with `disabledReason()`. It keeps its value.
- A disabled control is missing from `value` of a reactive form: save `getRawValue()`, so the kept value is not lost.

## Removal

- What removes something (the project, the account, all data) is at the end of the page, apart from the fields:
  in a group of its own, after the Save button, with `--h-space-6` before it.
- It is an `hx-button` with `variant="outlined"` and `severity="danger"` that names what it removes, and it asks
  through [`HxConfirmationService`](../components/confirm.md) ([Confirm or undo](ux-rules.md#confirm-or-undo)).
- In `HxSettingsView` it is a `custom` item in the last section, whose `template` holds that button. It is not an
  `action` item: that one takes no `variant` and draws a filled button.
