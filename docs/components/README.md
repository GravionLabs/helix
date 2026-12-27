# @gravionlabs/helix-ui: component reference

One page per component: usage, inputs and outputs, accessibility and tokens. The pages are those of `@gravionlabs/helix-ui`, except the group Code (`@gravionlabs/helix-code`); [Testing](testing.md) describes the test harnesses. Selectors use the `hx-` prefix. The helix-ui overview, install, theming and rules are in [HELIX-UI](../HELIX-UI.md).

```ts
import { HxButton } from '@gravionlabs/helix-ui';
```

## Buttons and actions (5)

| Component                         | Description                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------- |
| [Button](button.md)               | `button[hx-button]`, `a[hx-button]`: a native element styled as a Helix button. |
| [Button group](button-group.md)   | `hx-button-group` joins the `hx-button`s inside it into one control.            |
| [Split button](split-button.md)   | `hx-split-button`: a default action with a menu of related actions.             |
| [Toggle button](toggle-button.md) | `hx-toggle-button`: a two-state button with its own labels.                     |
| [Select button](select-button.md) | `hx-select-button`: a choice among a few options as joined toggle buttons.      |

## Form controls (22)

| Component                                             | Description                                                                             |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Form controls](form-controls.md)                     | `hx-input`, `hx-checkbox`, `hx-radio`, `hx-switch`: **native elements drawn with CSS**. |
| [Form field](form-field.md)                           | `hx-field`: label, hint, error, required marker and ARIA wiring around one control.     |
| [Float label](float-label.md)                         | `hx-float-label` wraps one control and its `<label for>`.                               |
| [Icon field](icon-field.md)                           | `hx-icon-field` puts an icon inside a text field.                                       |
| [Input group](input-group.md)                         | `hx-input-group` joins a field with text or button addons.                              |
| [Input number](input-number.md)                       | `hx-input-number`: a numeric field with locale formatting and step buttons.             |
| [Password](password.md)                               | `hx-password`: a password field that can show the text.                                 |
| [Select](select.md)                                   | `hx-select`: a listbox in an overlay with a combobox trigger.                           |
| [Auto complete](auto-complete.md)                     | `hx-auto-complete`: a text field that suggests values while typing.                     |
| [Chips input](chips-input.md)                         | `hx-chips-input`: a field for a list of short free texts.                               |
| [Multi select](multi-select.md)                       | `hx-multi-select`: a select for several values.                                         |
| [Listbox](listbox.md)                                 | `hx-listbox`: an inline list of options, single or `multiple`.                          |
| [Quick pick](quick-pick.md)                           | `hx-quick-pick`: an inline pick list with fuzzy search and groups.                      |
| [Date time range picker](date-time-range-picker.md)   | `hx-date-time-range-picker`: a date-time range in one field.                            |
| [Date range quick select](date-range-quick-select.md) | `hx-date-range-quick-select`: Kibana-style relative and recent date ranges.             |
| [Date picker](date-picker.md)                         | `hx-date-picker`: a calendar field or `[inline]` calendar for a day, range or days.     |
| [Date time picker](date-time-picker.md)               | `hx-date-time-picker`: a date and time field, or `[inline]`.                            |
| [Time picker](time-picker.md)                         | `hx-time-picker`: a time field, or `[inline]` time row.                                 |
| [File upload](file-upload.md)                         | `hx-file-upload` collects and emits files; the app uploads.                             |
| [Rating](rating.md)                                   | `hx-rating`: a star rating.                                                             |
| [Shortcut recorder](shortcut-recorder.md)             | `hx-shortcut-recorder`: a form control that records a keyboard shortcut.                |
| [Slider](slider.md)                                   | `hx-slider`: a number, or with `range` a pair, on a track.                              |

## Containers (7)

| Component                 | Description                                                                 |
| ------------------------- | --------------------------------------------------------------------------- |
| [Card](card.md)           | `hx-card`: a surface for grouped content.                                   |
| [Panel](panel.md)         | `hx-panel`: a titled container that can collapse.                           |
| [Fieldset](fieldset.md)   | `hx-fieldset`: a native `<fieldset>` that groups controls and can collapse. |
| [Accordion](accordion.md) | `hx-accordion`: stacked panels, one or `multiple` open.                     |
| [Toolbar](toolbar.md)     | `hx-toolbar` groups actions in start, center and end areas.                 |
| [Divider](divider.md)     | `hx-divider`: a line between content.                                       |
| [Splitter](splitter.md)   | `hx-splitter`: a resize handle between two areas.                           |

## Overlays and messages (7)

| Component             | Description                                                 |
| --------------------- | ----------------------------------------------------------- |
| [Dialog](dialog.md)   | `hx-dialog`: a modal or non-modal dialog.                   |
| [Drawer](drawer.md)   | `hx-drawer`: a panel that slides in from a screen edge.     |
| [Popover](popover.md) | `hx-popover`: a small panel anchored to an element.         |
| [Confirm](confirm.md) | `HxConfirmationService` asks the user to confirm an action. |
| [Toast](toast.md)     | `hx-toast`: short messages that go away.                    |
| [Message](message.md) | `hx-message`: an inline message next to its content.        |
| [Tooltip](tooltip.md) | `[hx-tooltip]`: a short text on hover and focus.            |

## Navigation (8)

| Component                   | Description                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- |
| [List row](list-row.md)     | `hx-list`, `[hx-list-row]`: button and link rows for sidebars, results and pickers. |
| [Menu](menu.md)             | `hx-menu`: a list of `HxMenuItem`s, inline or popup, with submenus.                 |
| [Menubar](menubar.md)       | `hx-menubar`: a horizontal menu with dropdown submenus.                             |
| [Tabs](tabs.md)             | `hx-tabs`: one panel at a time, chosen by a row of tabs.                            |
| [Tab bar](tab-bar.md)       | `hx-tab-bar`: an editor-style strip of closable, draggable tabs without panels.     |
| [Stepper](stepper.md)       | `hx-stepper`: the steps of a process above the active panel.                        |
| [Paginator](paginator.md)   | `hx-paginator`: page navigation of a list or table.                                 |
| [Breadcrumb](breadcrumb.md) | `hx-breadcrumb`: the path to the current page.                                      |

## Display (8)

| Component               | Description                                                            |
| ----------------------- | ---------------------------------------------------------------------- |
| [Avatar](avatar.md)     | `hx-avatar`, `hx-avatar-group`: picture, icon or initials of a person. |
| [Badge](badge.md)       | `hx-badge`: a small count or status marker, or a dot.                  |
| [Chip](chip.md)         | `hx-chip`: a compact, optionally removable entity.                     |
| [Kbd](kbd.md)           | `hx-kbd`: key caps of a shortcut; `hxTooltipShortcut` in a tooltip.    |
| [Tag](tag.md)           | `hx-tag`: a label for a category or status.                            |
| [Progress](progress.md) | `hx-progress-bar`, `hx-progress-spinner`: known or unknown progress.   |
| [Skeleton](skeleton.md) | `hx-skeleton`: a placeholder for loading content.                      |
| [Timeline](timeline.md) | `hx-timeline`: events along a line.                                    |

## Page (4)

| Component                                 | Description                                                          |
| ----------------------------------------- | -------------------------------------------------------------------- |
| [Page header](page-header.md)             | `hx-page-header`: breadcrumb, title, subtitle and actions of a page. |
| [Stat card](stat-card.md)                 | `hx-stat-card`: a figure with an icon and a trend.                   |
| [Empty state](empty-state.md)             | `hx-empty-state`: what a list or page shows when it has nothing.     |
| [Environment badge](environment-badge.md) | `hx-environment-badge`: which environment the application runs in.   |

## Media (3)

| Component               | Description                                                      |
| ----------------------- | ---------------------------------------------------------------- |
| [Galleria](galleria.md) | `hx-galleria`: an image gallery with thumbnails and full screen. |
| [Image](image.md)       | `hx-image`: a picture with a preview that rotates and zooms.     |
| [Carousel](carousel.md) | `hx-carousel` slides over a list of items.                       |

## Data (4)

| Component                   | Description                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------- |
| [Table](table.md)           | `table[hx-table]`: a native `<table>` styled with CSS only.                        |
| [Data table](data-table.md) | `hx-data-table`: a column-model table with sorting, paging, selection and filters. |
| [Tree](tree.md)             | `hx-tree`: hierarchical data with selection, filter and lazy children.             |
| [Chart](chart.md)           | `hx-chart`: a chart.js chart in Helix tokens, from `@gravionlabs/helix-ui/chart`.  |

## Code (7)

| Component                               | Description                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------------- |
| [Code editor](code-editor.md)           | `hx-code-editor`: a CodeMirror editor as a form control.                     |
| [Diff view](diff-view.md)               | `hx-diff-view`: a read-only split or unified diff.                           |
| [Changed files](changed-files.md)       | `hx-changed-files`: the files of a change set; from `helix-code/git`.        |
| [Commit graph](commit-graph.md)         | `hx-commit-graph`: history with lanes and ref labels; from `helix-code/git`. |
| [Code theme](code-theme.md)             | `hxCodeTheme()`, `hxCodeHighlight()`: the Helix look for CodeMirror.         |
| [Conflict markers](conflict-markers.md) | `hxConflictMarkers()`: Git conflict markers as blocks with accept actions.   |
| [Conflict merge](conflict-merge.md)     | `<hx-conflict-merge>` merges two versions of a text, part by part.           |

## Testing (1)

| Page                  | Description                                                                   |
| --------------------- | ----------------------------------------------------------------------------- |
| [Testing](testing.md) | `@gravionlabs/helix-ui/testing`: CDK test harnesses such as `HxFieldHarness`. |
