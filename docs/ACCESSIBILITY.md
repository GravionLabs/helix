# Accessibility and i18n

What `@gravionlabs/helix-ui` does for keyboard, focus and target size, and which texts an app translates. The details of
a component are on its [component page](components/README.md); the rules an app follows are in the
[UX style guide](styleguide/STYLEGUIDE.md).

## Focus ring

- Helix components draw their own focus. The app adds none and removes none.
- The ring comes from `--h-focus-ring-width`, `-style`, `-color`, `-offset` and `-shadow`; by default a 1px solid line
  in the primary color with a 2px offset. Change it through these tokens ([Theming](THEMING.md)). Some components, such
  as the form fields, have focus ring tokens of their own.
- An element the app makes focusable draws the ring in a `:focus-visible` rule with all these tokens, and the tokens
  mark nothing but focus: [Focus](styleguide/color.md#focus).

## Target size

- `--h-target-size-min` is the smallest height and width of an interactive target: 24px (WCAG 2.2 AA, 2.5.8), and 44px
  inside `hx-mobile-shell`, its drawer and `hx-bottom-bar` ([Theming](THEMING.md#target-size)).
- `hx-button` and `[hx-list-row]` meet it. A target the app draws itself sets it with `min-block-size` and
  `min-inline-size` ([Targets](styleguide/components.md#targets)).
- `hx-checkbox`, `hx-radio` and `hx-switch` do not meet it yet: their boxes are 14px to 21px high
  ([Not carried yet](styleguide/components.md#not-carried-yet)).

## Keyboard patterns

Actions are native buttons and links, so Tab reaches them and Enter or Space activates them. A composite widget is one
tab stop, and the arrow keys move inside it. Escape closes what is open and, where the focus was moved into it, gives
the focus back.

| Family                          | Keys                                                                                                                                                          | Details                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Buttons and toggles             | Enter or Space. A loading button stays focusable and ignores the activation.                                                                                  | [Button](components/button.md), [Toggle button](components/toggle-button.md)                                                             |
| Native form controls            | The keys of the browser: Space for a checkbox or switch, arrows in a radio group; a slider takes arrows, Page Up/Down, Home and End.                          | [Form controls](components/form-controls.md), [Slider](components/slider.md), [Rating](components/rating.md)                             |
| Number and time fields          | Arrow Up/Down step, Home and End go to the first and last value. The step buttons are not in the tab order.                                                   | [Input number](components/input-number.md), [Time picker](components/time-picker.md)                                                     |
| Selects and suggestion lists    | Arrows open the list and move, Enter chooses, Escape closes. In `hx-select` and `hx-multi-select` Home, End and typeahead move too.                           | [Select](components/select.md), [Multi select](components/multi-select.md), [Auto complete](components/auto-complete.md)                 |
| Chips input                     | Enter or a comma adds; Backspace in the empty field marks the last entry, again removes it. Arrows move in the suggestions, Escape closes them.               | [Chips input](components/chips-input.md)                                                                                                 |
| Inline lists and trees          | Arrows, Home and End; Enter or Space chooses. Trees add Left and Right to collapse and expand. Rows with actions take Arrow Right and Left.                   | [Listbox](components/listbox.md), [List row](components/list-row.md), [Tree](components/tree.md), [Quick pick](components/quick-pick.md) |
| Date pickers                    | Arrow Down opens the popup. In the day grid the arrows move by a day or a week, Home and End within the week, Page Up/Down by a month (with Shift by a year). | [Date picker](components/date-picker.md), [Date time range picker](components/date-time-range-picker.md)                                 |
| Menus                           | Arrows, Home, End and typeahead; Right or Enter opens a submenu, Left or Escape closes it. In a menubar Left and Right move between the top items.            | [Menu](components/menu.md), [Menubar](components/menubar.md), [Split button](components/split-button.md)                                 |
| Tabs and accordion              | Tabs: Left and Right (wrapping), Home and End. Accordion: Tab reaches each header, Arrow Up/Down, Home and End move between them.                             | [Tabs](components/tabs.md), [Tab bar](components/tab-bar.md), [Accordion](components/accordion.md)                                       |
| Dialogs, drawers, popovers      | The focus moves into the panel, Escape closes it and the focus returns. A modal dialog or drawer traps the focus.                                             | [Dialog](components/dialog.md), [Drawer](components/drawer.md), [Popover](components/popover.md), [Confirm](components/confirm.md)       |
| Tables                          | Sort and filter controls are buttons. A selectable row (`single` or meta key selection) takes Enter or Space.                                                 | [Data table](components/data-table.md), [Table](components/table.md)                                                                     |
| Slides, pictures and separators | Carousel and galleria: arrows, Home and End on the focused viewport. Image preview: `+` and `-` zoom. Splitter: arrows along its axis, Home and End.          | [Carousel](components/carousel.md), [Galleria](components/galleria.md), [Image](components/image.md), [Splitter](components/splitter.md) |

A tab holds no control: the close buttons of `hx-tab-bar` are outside its `tablist`, lie over their tabs and are no tab
stops. `apps/helix-demo/e2e/tab-bar.e2e.ts` checks this with axe (`nested-interactive`, `aria-required-children`,
`aria-required-parent`).

Shortcuts of the app itself are in [Platform](styleguide/platform.md) and [Kbd](components/kbd.md).

## Translating texts

Every text below is English until the app sets it. helix-ui has no global label provider: an input is set on each use of
its component.

### Setting them once

Keep the translations in one object and bind from it. A component the app uses in many places gets a thin wrapper of the
app, so the binding exists once.

```ts
// labels.ts: the only place with the translated texts
import { hxDateRangePresets } from "@gravionlabs/helix-ui";

export const LABELS = {
  fileUpload: {
    choose: "Auswählen",
    upload: "Hochladen",
    cancel: "Abbrechen",
    remove: "Entfernen",
    drop: "Dateien hierher ziehen",
    invalidSize: "{0}: Die Datei ist zu groß, höchstens {1}.",
  },
  confirm: { acceptLabel: "Ja", rejectLabel: "Nein" },
} as const;

export const DATE_PRESETS = hxDateRangePresets({ today: "Heute", yesterday: "Gestern" });
```

```ts
import { Component, output } from "@angular/core";
import { HxFileUpload } from "@gravionlabs/helix-ui";
import { LABELS } from "./labels";

@Component({
  selector: "app-file-upload",
  imports: [HxFileUpload],
  template: ` <hx-file-upload [chooseLabel]="t.choose" [uploadLabel]="t.upload" [cancelLabel]="t.cancel" [removeLabel]="t.remove" [dropLabel]="t.drop" [invalidFileSizeMessage]="t.invalidSize" (select)="selected.emit($event)" /> `,
})
export class AppFileUpload {
  readonly selected = output<File[]>();
  protected readonly t = LABELS.fileUpload;
}
```

Texts outside a template come from the same object: spread `LABELS.confirm` into each request
(`confirmation.confirm({ ...LABELS.confirm, message, accept })`) and bind `[presets]="presets"` to `DATE_PRESETS`.

Keep the placeholders (`{0}`, `{page}`, `{count}`) in a translated template: the component fills them.

## Label inputs

| Component                    | Input                       | English default                                                 |
| ---------------------------- | --------------------------- | --------------------------------------------------------------- |
| `hx-auto-complete`           | `emptyMessage`              | `No results found`                                              |
| `hx-breadcrumb`              | `ariaLabel`                 | `Breadcrumb`                                                    |
| `hx-carousel`                | `ariaLabel`                 | `Carousel`                                                      |
| `hx-carousel`                | `prevLabel`                 | `Previous page`                                                 |
| `hx-carousel`                | `nextLabel`                 | `Next page`                                                     |
| `hx-carousel`                | `pageLabelTemplate`         | `Page {page} of {pageCount}`                                    |
| `hx-carousel`                | `itemLabelTemplate`         | `{index} of {count}`                                            |
| `hx-chip`                    | `removeLabel`               | `Remove`                                                        |
| `hx-chips-input`             | `entriesLabel`              | `Entries`                                                       |
| `hx-chips-input`             | `suggestionsLabel`          | `Suggestions`                                                   |
| `hx-chips-input`             | `removeLabel`               | `Remove {0}`                                                    |
| `hx-chips-input`             | `addedMessage`              | `{0} added`                                                     |
| `hx-chips-input`             | `removedMessage`            | `{0} removed`                                                   |
| `hx-chips-input`             | `duplicateMessage`          | `{0} is already in the list`                                    |
| `hx-chips-input`             | `maxMessage`                | `No more than {0} entries`                                      |
| `hx-chips-input`             | `markedMessage`             | `Press Backspace again to remove {0}`                           |
| `hx-chips-input`             | `suggestionsMessage`        | `Suggestions: {0}`                                              |
| `hx-data-table`              | `emptyMessage`              | `No records found`                                              |
| `hx-data-table`              | `allLabel`                  | `All`                                                           |
| `hx-data-table`              | `selectAllLabel`            | `Select all rows`                                               |
| `hx-data-table`              | `selectRowLabel`            | `Select row {row}`                                              |
| `hx-data-table`              | `filterLabel`               | `Filter {header}`                                               |
| `hx-data-table`              | `clearLabel`                | `Clear`                                                         |
| `hx-data-table`              | `expandLabel`               | `Expand row`                                                    |
| `hx-data-table`              | `collapseLabel`             | `Collapse row`                                                  |
| `hx-date-picker`             | `todayLabel`                | `Today`                                                         |
| `hx-date-picker`             | `clearLabel`                | `Clear`                                                         |
| `hx-date-picker`             | `chooseLabel`               | `Choose date`                                                   |
| `hx-date-picker`             | `presetsLabel`              | `Presets`                                                       |
| `hx-date-picker`             | `presetRefusedLabel`        | `This range cannot be chosen.`                                  |
| `hx-date-range-quick-select` | `chooseLabel`               | `Choose date range`                                             |
| `hx-date-time-picker`        | `todayLabel`                | `Today`                                                         |
| `hx-date-time-picker`        | `clearLabel`                | `Clear`                                                         |
| `hx-date-time-picker`        | `chooseLabel`               | `Choose date and time`                                          |
| `hx-date-time-picker`        | `timeLabel`                 | `Time`                                                          |
| `hx-date-time-picker`        | `hourLabel`                 | `Hour`                                                          |
| `hx-date-time-picker`        | `minuteLabel`               | `Minute`                                                        |
| `hx-date-time-picker`        | `secondLabel`               | `Second`                                                        |
| `hx-date-time-picker`        | `periodLabel`               | `AM/PM`                                                         |
| `hx-date-time-range-picker`  | `fromLabel`                 | `From`                                                          |
| `hx-date-time-range-picker`  | `toLabel`                   | `To`                                                            |
| `hx-date-time-range-picker`  | `presetsLabel`              | `Presets`                                                       |
| `hx-date-time-range-picker`  | `clearLabel`                | `Clear`                                                         |
| `hx-date-time-range-picker`  | `cancelLabel`               | `Cancel`                                                        |
| `hx-date-time-range-picker`  | `submitLabel`               | `Submit`                                                        |
| `hx-date-time-range-picker`  | `chooseLabel`               | `Choose date range`                                             |
| `hx-dialog`                  | `closeLabel`                | `Close`                                                         |
| `hx-drawer`                  | `closeLabel`                | `Close`                                                         |
| `hx-field`                   | `inheritedMessage`          | `In force: {0} ({1})`                                           |
| `hx-field`                   | `overriddenMessage`         | `Overridden, instead of {0} ({1})`                              |
| `hx-field`                   | `resetLabel`                | `Reset`                                                         |
| `hx-field`                   | `resetNameTemplate`         | `Reset to {0} ({1})`                                            |
| `hx-file-upload`             | `chooseLabel`               | `Choose`                                                        |
| `hx-file-upload`             | `uploadLabel`               | `Upload`                                                        |
| `hx-file-upload`             | `cancelLabel`               | `Cancel`                                                        |
| `hx-file-upload`             | `removeLabel`               | `Remove`                                                        |
| `hx-file-upload`             | `dropLabel`                 | `Drag and drop files here`                                      |
| `hx-file-upload`             | `invalidFileSizeMessage`    | `{0}: Invalid file size, file size should be smaller than {1}.` |
| `hx-file-upload`             | `invalidFileTypeMessage`    | `{0}: Invalid file type, allowed file types: {1}.`              |
| `hx-file-upload`             | `invalidFileLimitMessage`   | `Maximum number of files exceeded, limit is {0} at most.`       |
| `hx-galleria`                | `ariaLabel`                 | `Gallery`                                                       |
| `hx-galleria`                | `prevLabel`                 | `Previous picture`                                              |
| `hx-galleria`                | `nextLabel`                 | `Next picture`                                                  |
| `hx-galleria`                | `closeLabel`                | `Close`                                                         |
| `hx-galleria`                | `itemLabelTemplate`         | `{index} of {count}`                                            |
| `hx-image`                   | `previewLabelTemplate`      | `Preview {alt}`                                                 |
| `hx-image`                   | `rotateLeftLabel`           | `Rotate left`                                                   |
| `hx-image`                   | `rotateRightLabel`          | `Rotate right`                                                  |
| `hx-image`                   | `zoomOutLabel`              | `Zoom out`                                                      |
| `hx-image`                   | `zoomInLabel`               | `Zoom in`                                                       |
| `hx-image`                   | `closeLabel`                | `Close`                                                         |
| `hx-input-number`            | `incrementLabel`            | `Increment`                                                     |
| `hx-input-number`            | `decrementLabel`            | `Decrement`                                                     |
| `hx-listbox`                 | `filterPlaceholder`         | `Filter`                                                        |
| `hx-listbox`                 | `emptyMessage`              | `No options`                                                    |
| `hx-menubar`                 | `buttonLabel`               | `Menu`                                                          |
| `hx-message`                 | `closeLabel`                | `Close`                                                         |
| `hx-multi-select`            | `emptyMessage`              | `No options`                                                    |
| `hx-multi-select`            | `selectedItemsLabel`        | `{0} items selected`                                            |
| `hx-multi-select`            | `filterPlaceholder`         | `Search`                                                        |
| `hx-multi-select`            | `toggleAllLabel`            | `Select all`                                                    |
| `hx-paginator`               | `currentPageReportTemplate` | `{first} - {last} of {totalRecords}`                            |
| `hx-paginator`               | `ariaLabel`                 | `Pagination`                                                    |
| `hx-paginator`               | `firstPageLabel`            | `First page`                                                    |
| `hx-paginator`               | `previousPageLabel`         | `Previous page`                                                 |
| `hx-paginator`               | `nextPageLabel`             | `Next page`                                                     |
| `hx-paginator`               | `lastPageLabel`             | `Last page`                                                     |
| `hx-paginator`               | `pageLabelTemplate`         | `Page {page}`                                                   |
| `hx-paginator`               | `rowsPerPageLabel`          | `Rows per page`                                                 |
| `hx-paginator`               | `allLabel`                  | `All`                                                           |
| `hx-password`                | `showLabel`                 | `Show password`                                                 |
| `hx-password`                | `hideLabel`                 | `Hide password`                                                 |
| `hx-progress-spinner`        | `ariaLabel`                 | `Loading`                                                       |
| `hx-quick-pick`              | `emptyMessage`              | `No results`                                                    |
| `hx-quick-pick`              | `resultsLabel`              | `{n} results` (a function; `1 result`)                          |
| `hx-rating`                  | `ariaLabel`                 | `Rating`                                                        |
| `hx-select`                  | `emptyMessage`              | `No options`                                                    |
| `hx-select`                  | `filterPlaceholder`         | `Search`                                                        |
| `hx-select`                  | `emptyFilterMessage`        | `No results`                                                    |
| `hx-shortcut-recorder`       | `ariaLabel`                 | `Shortcut`                                                      |
| `hx-shortcut-recorder`       | `emptyLabel`                | `Not set`                                                       |
| `hx-shortcut-recorder`       | `recordingLabel`            | `Press a shortcut…`                                             |
| `hx-shortcut-recorder`       | `clearLabel`                | `Clear shortcut`                                                |
| `hx-split-button`            | `menuButtonLabel`           | `More actions`                                                  |
| `hx-splitter`                | `label`                     | `Resize`                                                        |
| `hx-tab-bar`                 | `modifiedLabel`             | `Unsaved changes`                                               |
| `hx-tab-bar`                 | `unreadLabel`               | `Unread`                                                        |
| `hx-tab-bar`                 | `missingTitle`              | `File missing`                                                  |
| `hx-time-picker`             | `nowLabel`                  | `Now`                                                           |
| `hx-time-picker`             | `clearLabel`                | `Clear`                                                         |
| `hx-time-picker`             | `chooseLabel`               | `Choose time`                                                   |
| `hx-time-picker`             | `timeLabel`                 | `Time`                                                          |
| `hx-time-picker`             | `hourLabel`                 | `Hour`                                                          |
| `hx-time-picker`             | `minuteLabel`               | `Minute`                                                        |
| `hx-time-picker`             | `secondLabel`               | `Second`                                                        |
| `hx-time-picker`             | `periodLabel`               | `AM/PM`                                                         |
| `hx-toggle-button`           | `onLabel`                   | `Yes`                                                           |
| `hx-toggle-button`           | `offLabel`                  | `No`                                                            |
| `hx-tree`                    | `filterLabel`               | `Filter`                                                        |
| `hx-tree`                    | `emptyMessage`              | `No results found`                                              |

### Texts that are not a string input

| Where                                    | How to translate                                                                                                                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hx-date-range-quick-select`             | `labels` takes any part of `HxQuickSelectLabels` (defaults: `HX_QUICK_SELECT_LABELS`); `commonlyUsed` takes the ranges with their labels (`HX_QUICK_SELECT_COMMONLY_USED`). |
| Date range presets                       | `hxDateRangePresets(labels)` gives the built-in presets of `presets` with translated labels; `HX_DATE_RANGE_PRESETS` and `HX_DATE_RANGE_DAY_PRESETS` are English.           |
| `HxConfirmationService.confirm()`        | `acceptLabel` and `rejectLabel` of each request (`Yes`, `No`).                                                                                                              |
| `HxDialogService.open()`                 | `closeLabel` of the dialog config (`Close`).                                                                                                                                |
| Popup of `hx-date-picker`                | `ariaLabel` replaces its names (`Choose date`, `Calendar`); the field then has the same name.                                                                               |
| Month names, weekdays, dates and numbers | Not texts of the library: they follow the `locale` input of the date, time and number components.                                                                           |

### Not translatable yet

These texts are fixed in the library. An app cannot set them:

- Calendar: `Previous month`, `Next month`, `Previous year`, `Next year`, `Previous years`, `Next years`.
- `hx-select` and `hx-multi-select`: `Clear selection`. `hx-auto-complete`: `Show suggestions`.
- Remove buttons of the chips of `hx-auto-complete` and `hx-multi-select` and of the files of `hx-file-upload`:
  `Remove` and the name. `hx-file-upload` also has `Upload progress`.
- `hx-tab-bar`: `Close` and the tab name, `All tabs`. Scroll buttons of tabs: `Scroll tabs left`, `Scroll tabs right`.
- `hx-data-table`: `Row details` and the announcements of a sort change (`Sorted by …`, `Sorting by … removed`).
- `hx-breadcrumb`: `Home` for an item without a label. `hx-rating`: `1 star`, `n stars`.
- Close button of a toast: `Close`. A confirmation without a header is named `Confirmation`.
