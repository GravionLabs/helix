# Select button

`hx-select-button` is a choice among a few options as a joined group of toggle buttons: native buttons with
`aria-pressed` in a `role="group"`. Single choice by default, `multiple` for an array.

```ts
import { HxSelectButton } from '@gravionlabs/helix-ui';
```

```html
<hx-select-button [options]="['Left', 'Center', 'Right']" [(ngModel)]="align" [allowEmpty]="false" ariaLabel="Alignment" />
<hx-select-button [options]="toppings" multiple [(value)]="chosen" />
```

| Input / output                                 | Type                             | Default                            | Description                                                       |
| ---------------------------------------------- | -------------------------------- | ---------------------------------- | ----------------------------------------------------------------- |
| `options`                                      | `unknown[]`                      | `[]`                               | Objects or primitives.                                            |
| `optionLabel`, `optionValue`, `optionDisabled` | `string \| function`             | `'label'`, `'value'`, `'disabled'` | Text, value and disabled state of an option.                      |
| `multiple`                                     | `boolean`                        | `false`                            | Several options can be chosen; the value is an array.             |
| `allowEmpty`                                   | `boolean`                        | `true`                             | The chosen option can be switched off again (single choice).      |
| `size`                                         | `'small' \| 'medium' \| 'large'` | `'medium'`                         | Font size and padding.                                            |
| `fluid`                                        | `boolean`                        | `false`                            | Full width of the container.                                      |
| `ariaLabel`, `ariaLabelledby`                  | `string`                         |                                    | Name of the group.                                                |
| `ariaDescribedby`                              | `string \| null`                 |                                    | Id of a text that describes the buttons.                          |
| `optionTooltip`                                | `boolean`                        | `false`                            | Each option shows its label in a tooltip.                         |
| `value`                                        | `unknown`                        | `null`                             | `[(value)]`: the chosen option's value, an array with `multiple`. |
| `disabled`, `invalid`                          | `boolean`                        | `false`                            | Disables the control; shows it as invalid.                        |
| `(touch)`                                      | `void`                           |                                    | The control was touched; forms mark the field as touched.         |

It works with `ngModel`, reactive forms and signal forms. Give the group a name with `ariaLabel` or `ariaLabelledby`, or put
it in an [`hx-field` with `group`](form-field.md#groups).

## Option template and tooltips

An `ng-template[hxSelectButtonOption]` (`HxSelectButtonOption`, import it next to `HxSelectButton`) replaces the
content of every option, for example with an own SVG icon. The context is the entry of `options` as the app passed it
(`let-option`), plus `label`, `value` and `checked`. With a template each button takes the option label as its
`aria-label`, so the label stays its accessible name; give every option a label.

`optionTooltip` (default `false`) shows the label of each option in a [tooltip](tooltip.md) on hover and keyboard
focus, with or without a template. A disabled button takes no focus, and browsers differ in whether it reports hover.

An icon-only segmented control:

```ts
readonly alignments = [
  { label: 'Align left', value: 'left', icon: 'M3 6h18M3 12h12M3 18h15' },
  { label: 'Align center', value: 'center', icon: 'M3 6h18M6 12h12M5 18h14' },
  { label: 'Align right', value: 'right', icon: 'M3 6h18M9 12h12M6 18h15' },
];
```

```html
<hx-select-button ariaLabel="Text alignment" optionTooltip [options]="alignments" [(value)]="alignment" [allowEmpty]="false">
  <ng-template hxSelectButtonOption let-option>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path [attr.d]="option.icon" />
    </svg>
  </ng-template>
</hx-select-button>
```

An SVG that draws with `currentColor` takes the text color of the rest, hover, checked and disabled option. It is
`1em` wide and high, so it follows `size`; a CSS rule of the app overrides that. `hxIcon` belongs to the
[toggle button](toggle-button.md) and is not used here.

## Tokens

The look comes from the design tokens `--h-selectbutton-*`, `--h-togglebutton-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
