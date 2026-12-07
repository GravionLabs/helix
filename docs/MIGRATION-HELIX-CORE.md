# Migrating from helix-core or PrimeNG

`@gravionlabs/helix-ui` is the successor of `@gravionlabs/helix-core`, the former PrimeNG fork
([ADR 0002](adr/0002-retire-helix-core.md)). It is not a drop-in replacement: the selectors, inputs, outputs and
templates differ, so each use is rewritten. This page says what replaces what. Install and first setup are in
[Getting started](GETTING-STARTED.md).

helix-core used `h-` / `h*` selectors where PrimeNG uses `p-` / `p*`: read `h-button` also as `p-button`, and
`hTooltip` as `pTooltip`. The entry point `@gravionlabs/helix-core/<name>` is `primeng/<name>`. helix-ui has one
entry point, `@gravionlabs/helix-ui`, plus `/chart`, `/validators` and `/testing`.

## Components

"No successor" means helix-ui has nothing for it; the note says what to use instead, if anything.

| Entry point         | Old selector                       | Successor                                                                                                                                                                                                |
| ------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accordion`         | `h-accordion`                      | [`hx-accordion`](components/accordion.md)                                                                                                                                                                |
| `animateonscroll`   | `[hAnimateOnScroll]`               | No successor.                                                                                                                                                                                            |
| `autocomplete`      | `h-autocomplete`                   | [`hx-auto-complete`](components/auto-complete.md)                                                                                                                                                        |
| `autofocus`         | `[hAutoFocus]`                     | No successor: `cdkFocusInitial` of `@angular/cdk/a11y` inside a focus trap, or the native `autofocus`.                                                                                                   |
| `avatar`            | `h-avatar`                         | [`hx-avatar`](components/avatar.md)                                                                                                                                                                      |
| `avatargroup`       | `h-avatar-group`                   | [`hx-avatar-group`](components/avatar.md)                                                                                                                                                                |
| `badge`             | `h-badge`, `[hBadge]`              | [`hx-badge`](components/badge.md); `hx-overlay-badge` puts it on a corner of an element.                                                                                                                 |
| `blockui`           | `h-blockui`                        | No successor.                                                                                                                                                                                            |
| `breadcrumb`        | `h-breadcrumb`                     | [`hx-breadcrumb`](components/breadcrumb.md)                                                                                                                                                              |
| `button`            | `h-button`, `[hButton]`            | [`button[hx-button]`, `a[hx-button]`](components/button.md)                                                                                                                                              |
| `buttongroup`       | `h-button-group`                   | [`hx-button-group`](components/button-group.md)                                                                                                                                                          |
| `card`              | `h-card`                           | [`hx-card`](components/card.md)                                                                                                                                                                          |
| `carousel`          | `h-carousel`                       | [`hx-carousel`](components/carousel.md)                                                                                                                                                                  |
| `cascadeselect`     | `h-cascadeselect`                  | No successor: [`hx-tree`](components/tree.md) in an [`hx-popover`](components/popover.md), or dependent [`hx-select`](components/select.md)s.                                                            |
| `chart`             | `h-chart`                          | [`hx-chart`](components/chart.md), from `@gravionlabs/helix-ui/chart`.                                                                                                                                   |
| `checkbox`          | `h-checkbox`                       | [`input[hx-checkbox]`](components/form-controls.md)                                                                                                                                                      |
| `chip`              | `h-chip`                           | [`hx-chip`](components/chip.md)                                                                                                                                                                          |
| `colorpicker`       | `h-colorpicker`                    | No successor: the native `<input type="color">`.                                                                                                                                                         |
| `confirmdialog`     | `h-confirmdialog`                  | [`hx-confirm-dialog`](components/confirm.md) with `HxConfirmationService`.                                                                                                                               |
| `confirmpopup`      | `h-confirmpopup`                   | [`hx-confirm-popup`](components/confirm.md) with `HxConfirmationService`.                                                                                                                                |
| `contextmenu`       | `h-contextmenu`                    | A popup [`hx-menu`](components/menu.md) opened with `showAt({ x, y })`.                                                                                                                                  |
| `dataview`          | `h-dataview`                       | No successor: render the items with `@for` and page them with [`hx-paginator`](components/paginator.md).                                                                                                 |
| `datepicker`        | `h-datepicker` (`p-calendar`)      | [`hx-date-picker`](components/date-picker.md); with time [`hx-date-time-picker`](components/date-time-picker.md), time only [`hx-time-picker`](components/time-picker.md).                               |
| `dialog`            | `h-dialog`                         | [`hx-dialog`](components/dialog.md)                                                                                                                                                                      |
| `divider`           | `h-divider`                        | [`hx-divider`](components/divider.md)                                                                                                                                                                    |
| `dock`              | `h-dock`                           | No successor.                                                                                                                                                                                            |
| `dragdrop`          | `[hDraggable]`, `[hDroppable]`     | No successor: `@angular/cdk/drag-drop`.                                                                                                                                                                  |
| `drawer`            | `h-drawer` (`p-sidebar`)           | [`hx-drawer`](components/drawer.md)                                                                                                                                                                      |
| `dynamicdialog`     | `h-dynamicdialog`                  | `HxDialogService.open()`, see [Dialog](components/dialog.md).                                                                                                                                            |
| `editor`            | `h-editor`                         | No successor for rich text. For code: [`hx-code-editor`](components/code-editor.md) of `@gravionlabs/helix-code`.                                                                                        |
| `fieldset`          | `h-fieldset`                       | [`hx-fieldset`](components/fieldset.md)                                                                                                                                                                  |
| `fileupload`        | `h-fileupload`                     | [`hx-file-upload`](components/file-upload.md); it emits the files, the app uploads them.                                                                                                                 |
| `floatlabel`        | `h-floatlabel`                     | [`hx-float-label`](components/float-label.md)                                                                                                                                                            |
| `fluid`             | `h-fluid`                          | No wrapper: the `fluid` input of each control.                                                                                                                                                           |
| `focustrap`         | `[hFocusTrap]`                     | No successor: `cdkTrapFocus` of `@angular/cdk/a11y`.                                                                                                                                                     |
| `galleria`          | `h-galleria`                       | [`hx-galleria`](components/galleria.md)                                                                                                                                                                  |
| `iconfield`         | `h-iconfield`                      | [`hx-icon-field`](components/icon-field.md)                                                                                                                                                              |
| `iftalabel`         | `h-iftalabel`                      | No successor: [`hx-field`](components/form-field.md) or [`hx-float-label`](components/float-label.md).                                                                                                   |
| `image`             | `h-image`                          | [`hx-image`](components/image.md)                                                                                                                                                                        |
| `imagecompare`      | `h-imagecompare`                   | No successor.                                                                                                                                                                                            |
| `inplace`           | `h-inplace`                        | No successor.                                                                                                                                                                                            |
| `inputgroup`        | `h-inputgroup`                     | [`hx-input-group`](components/input-group.md)                                                                                                                                                            |
| `inputgroupaddon`   | `h-inputgroup-addon`               | [`hx-input-group-addon`](components/input-group.md)                                                                                                                                                      |
| `inputicon`         | `h-inputicon`                      | [`[hx-input-icon]`](components/icon-field.md)                                                                                                                                                            |
| `inputmask`         | `h-inputmask`, `[hInputMask]`      | No successor.                                                                                                                                                                                            |
| `inputnumber`       | `h-inputnumber`                    | [`hx-input-number`](components/input-number.md)                                                                                                                                                          |
| `inputotp`          | `h-inputotp`                       | No successor.                                                                                                                                                                                            |
| `inputtext`         | `[hInputText]`                     | [`input[hx-input]`](components/form-controls.md)                                                                                                                                                         |
| `keyfilter`         | `[hKeyFilter]`                     | No successor.                                                                                                                                                                                            |
| `knob`              | `h-knob`                           | No successor: [`hx-slider`](components/slider.md).                                                                                                                                                       |
| `listbox`           | `h-listbox`                        | [`hx-listbox`](components/listbox.md)                                                                                                                                                                    |
| `megamenu`          | `h-megamenu`                       | No successor: [`hx-menubar`](components/menubar.md) with nested items.                                                                                                                                   |
| `menu`              | `h-menu`                           | [`hx-menu`](components/menu.md)                                                                                                                                                                          |
| `menubar`           | `h-menubar`                        | [`hx-menubar`](components/menubar.md)                                                                                                                                                                    |
| `message`           | `h-message` (`p-messages`)         | [`hx-message`](components/message.md)                                                                                                                                                                    |
| `metergroup`        | `h-metergroup`                     | No successor.                                                                                                                                                                                            |
| `multiselect`       | `h-multiselect`                    | [`hx-multi-select`](components/multi-select.md)                                                                                                                                                          |
| `orderlist`         | `h-orderlist`                      | No successor: [`hx-listbox`](components/listbox.md) or `@angular/cdk/drag-drop`.                                                                                                                         |
| `organizationchart` | `h-organizationchart`              | No successor.                                                                                                                                                                                            |
| `overlay`           | `h-overlay`                        | No successor: `@angular/cdk/overlay`, or [`hx-popover`](components/popover.md).                                                                                                                          |
| `overlaybadge`      | `h-overlaybadge`                   | [`hx-overlay-badge`](components/badge.md)                                                                                                                                                                |
| `paginator`         | `h-paginator`                      | [`hx-paginator`](components/paginator.md)                                                                                                                                                                |
| `panel`             | `h-panel`                          | [`hx-panel`](components/panel.md)                                                                                                                                                                        |
| `panelmenu`         | `h-panelmenu`                      | No successor: `helix-nav-rail` of the [shell](HELIX-SHELL.md#helixnavrail) for navigation.                                                                                                               |
| `password`          | `h-password`, `[hPassword]`        | [`hx-password`](components/password.md)                                                                                                                                                                  |
| `picklist`          | `h-picklist`                       | No successor: two [`hx-listbox`](components/listbox.md)es.                                                                                                                                               |
| `popover`           | `h-popover` (`p-overlayPanel`)     | [`hx-popover`](components/popover.md)                                                                                                                                                                    |
| `progressbar`       | `h-progressbar`                    | [`hx-progress-bar`](components/progress.md)                                                                                                                                                              |
| `progressspinner`   | `h-progressspinner`                | [`hx-progress-spinner`](components/progress.md)                                                                                                                                                          |
| `radiobutton`       | `h-radiobutton`                    | [`input[hx-radio]`](components/form-controls.md)                                                                                                                                                         |
| `rating`            | `h-rating`                         | [`hx-rating`](components/rating.md)                                                                                                                                                                      |
| `ripple`            | `[hRipple]`                        | No successor: remove it.                                                                                                                                                                                 |
| `scroller`          | `h-scroller`                       | No successor: virtual scrolling of `@angular/cdk/scrolling`.                                                                                                                                             |
| `scrollpanel`       | `h-scrollpanel`                    | No successor: native `overflow: auto`.                                                                                                                                                                   |
| `scrolltop`         | `h-scrolltop`                      | No successor.                                                                                                                                                                                            |
| `select`            | `h-select` (`p-dropdown`)          | [`hx-select`](components/select.md)                                                                                                                                                                      |
| `selectbutton`      | `h-selectbutton`                   | [`hx-select-button`](components/select-button.md)                                                                                                                                                        |
| `skeleton`          | `h-skeleton`                       | [`hx-skeleton`](components/skeleton.md)                                                                                                                                                                  |
| `slider`            | `h-slider`                         | [`hx-slider`](components/slider.md)                                                                                                                                                                      |
| `speeddial`         | `h-speeddial`                      | No successor.                                                                                                                                                                                            |
| `splitbutton`       | `h-splitbutton`                    | [`hx-split-button`](components/split-button.md)                                                                                                                                                          |
| `splitter`          | `h-splitter`                       | [`hx-splitter`](components/splitter.md): a resize handle between two areas, not a panel container.                                                                                                       |
| `stepper`           | `h-stepper`                        | [`hx-stepper`](components/stepper.md)                                                                                                                                                                    |
| `steps`             | `h-steps`                          | [`hx-stepper`](components/stepper.md)                                                                                                                                                                    |
| `styleclass`        | `[hStyleClass]`                    | No successor: a signal and a class binding.                                                                                                                                                              |
| `table`             | `h-table`                          | Use AG Grid ([`helix-ag-grid`](HELIX-AG-GRID.md)) for large or very interactive grids; else [`hx-data-table`](components/data-table.md), or [`table[hx-table]`](components/table.md) for a static table. |
| `tabs`              | `h-tabs` (`p-tabView`)             | [`hx-tabs`](components/tabs.md)                                                                                                                                                                          |
| `tag`               | `h-tag`                            | [`hx-tag`](components/tag.md)                                                                                                                                                                            |
| `terminal`          | `h-terminal`                       | No successor.                                                                                                                                                                                            |
| `textarea`          | `[hTextarea]` (`pInputTextarea`)   | [`textarea[hx-input]`](components/form-controls.md)                                                                                                                                                      |
| `tieredmenu`        | `h-tieredmenu`                     | [`hx-menu`](components/menu.md) with `popup` and nested items.                                                                                                                                           |
| `timeline`          | `h-timeline`                       | [`hx-timeline`](components/timeline.md)                                                                                                                                                                  |
| `toast`             | `h-toast`                          | [`hx-toast`](components/toast.md) with `HxMessageService`.                                                                                                                                               |
| `togglebutton`      | `h-togglebutton`                   | [`hx-toggle-button`](components/toggle-button.md)                                                                                                                                                        |
| `toggleswitch`      | `h-toggleswitch` (`p-inputSwitch`) | [`input[hx-switch]`](components/form-controls.md)                                                                                                                                                        |
| `toolbar`           | `h-toolbar`                        | [`hx-toolbar`](components/toolbar.md)                                                                                                                                                                    |
| `tooltip`           | `[hTooltip]`                       | [`[hx-tooltip]`](components/tooltip.md)                                                                                                                                                                  |
| `tree`              | `h-tree`                           | [`hx-tree`](components/tree.md)                                                                                                                                                                          |
| `treeselect`        | `h-treeselect`                     | No successor: [`hx-tree`](components/tree.md) in an [`hx-popover`](components/popover.md).                                                                                                               |
| `treetable`         | `h-treetable`                      | No successor. Tree data in AG Grid is an Enterprise feature; `helix-ag-grid` is built on Community.                                                                                                      |

## Other entry points

The names in this table are TypeScript imports, not elements.

| helix-core entry point                         | Successor                                                                                                                                                                                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api`                                          | `MenuItem` → [`HxMenuItem`](HELIX-UI.md#menu-item-model), `TreeNode` → `HxTreeNode`, `MessageService` → `HxMessageService`, `ConfirmationService` → `HxConfirmationService`. `hTemplate` → the typed `ng-template` directives on each component page. |
| `config`                                       | `provideHelix()` → `provideHxTheme()`, see [below](#providers). No global translation or ripple setting: texts are inputs ([Translating texts](ACCESSIBILITY.md#translating-texts)).                                                                  |
| `themes`, `themes/helix`, `themes/aura`, …     | `tokens.css`, see [below](#stylesheets). helix-ui ships one look; there is no Lara or Nora preset.                                                                                                                                                    |
| `validators`                                   | `Validators` and `ValidatorKey` of [`@gravionlabs/helix-ui/validators`](HELIX-UI.md#validators).                                                                                                                                                      |
| `firsterror`                                   | No pipe: [`hx-field`](components/form-field.md) shows the error of its control.                                                                                                                                                                       |
| `icons/*`                                      | No icon components. Components draw their own [icons](HELIX-UI.md#icons); `icon` inputs take the classes of an icon font such as PrimeIcons.                                                                                                          |
| `base*`, `bind`, `classnames`, `passthrough`   | No successor: internals of the fork. Style through the tokens and your own CSS.                                                                                                                                                                       |
| `dom`, `utils`, `ts-helpers`, `types/*`, `uix` | No successor. Component types are exported by `@gravionlabs/helix-ui` itself.                                                                                                                                                                         |
| `motion`, `usestyle`                           | No successor: components animate with CSS and ship their styles in `styles.css`.                                                                                                                                                                      |

`helix-shell` and `helix-zod` no longer depend on helix-core: they take `HxMenuItem` and the validators of
helix-ui, so update them together with the components.

## Styles, providers and tokens

### Stylesheets

helix-core generated its CSS in the browser from a preset. helix-ui ships static stylesheets that you list in
`angular.json`:

```json
"styles": [
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/styles.css",
  "src/styles.css"
]
```

`tokens.css` replaces the preset (`helixPreset`, or `Aura` in PrimeNG) and `styles.css` replaces the component
styles the engine injected. The full list, with the font, the shell and `core.css`, is in
[Getting started](GETTING-STARTED.md#styles). Remove the stylesheets and packages of PrimeNG (`primeng`,
`@primeuix/*`) once nothing imports them. Keep `primeicons` if your pages or the shell use `pi pi-*` icons.

### Providers

Replace the configuration of helix-core:

```ts
import { helixPreset } from "@gravionlabs/helix-core/themes/helix";
import { provideHelix } from "@gravionlabs/helix-core/config";

provideHelix({ theme: { preset: helixPreset, options: { darkModeSelector: ".app-dark" } } });
```

with the theme service of helix-ui (the PrimeNG equivalent of the old call is `providePrimeNG()`):

```ts
import { provideHxTheme } from "@gravionlabs/helix-ui";

provideHxTheme({ darkSelector: ".app-dark", storageKey: "my-app-theme" });
```

- `darkModeSelector` is now `darkSelector`. `.app-dark` is its default, and the published `tokens.css` reacts to
  that class only ([Dark mode](THEMING.md#dark-mode)).
- Colors changed at runtime with `updatePreset()`, `updatePrimaryPalette()` or `usePreset()` now go through
  `HxTheme`: `setPrimary()`, `setSurface()`, `setPreset()` ([Theming](THEMING.md#colours-at-runtime)).
- A preset of your own made with `definePreset()` has no equivalent: override the `--h-*` custom properties in
  your CSS.

### Tokens and class names

| PrimeNG             | helix-core          | helix-ui              |
| ------------------- | ------------------- | --------------------- |
| `--p-primary-color` | `--h-primary-color` | `--h-primary-color`   |
| `--p-<component>-*` | `--h-<component>-*` | `--h-<component>-*`   |
| `.p-button`, `.p-*` | `.h-button`, `.h-*` | `.hx-button`, `.hx-*` |
| `[data-p-*]`        | `[data-h-*]`        | No successor          |

- **Tokens from PrimeNG:** rename the prefix `--p-` to `--h-`. The token paths and the names of the token sets
  stay (`--h-inputtext-*`, `--h-datatable-*`, `--h-toggleswitch-*`), although the components are called
  differently. `tokens.css` carries only the sets of components that helix-ui has, so a variable of a component
  without successor is undefined.
- **Values differ:** the Helix look has other neutrals and muted hues than Aura ([Theming](THEMING.md#the-helix-look)).
  For backgrounds and borders use the [surface roles](THEMING.md#surface-roles) instead of scale steps.
- **Class names:** CSS that targets the internal classes of the old components does not match. Prefer tokens over
  new class selectors.
