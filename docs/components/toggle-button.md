# Toggle button

`hx-toggle-button` is a two-state button with its own labels, the look of one Select button segment. The value is
a `boolean`; it works with `ngModel`, reactive forms (including `disable()`) and signal forms (`[formField]`), or
`[(value)]` without forms.

```ts
import { HxToggleButton } from '@gravionlabs/helix-ui';
```

```html
<hx-toggle-button onLabel="Subscribed" offLabel="Subscribe" onIcon="pi pi-check" [(ngModel)]="subscribed" />
<hx-toggle-button ariaLabel="Bold" onLabel="" offLabel="" onIcon="pi pi-bold" offIcon="pi pi-bold" [(value)]="bold" />
```

| Input                                    | Type                             | Default     | Description                                               |
| ---------------------------------------- | -------------------------------- | ----------- | --------------------------------------------------------- |
| `onLabel`, `offLabel`                    | `string`                         | `Yes`, `No` | Text per state; empty for an icon-only button.            |
| `onIcon`, `offIcon`                      | `string`                         | `''`        | Icon classes per state, for example `pi pi-check`.        |
| `size`                                   | `'small' \| 'medium' \| 'large'` | `'medium'`  | Font size and padding.                                    |
| `fluid`                                  | `boolean`                        | `false`     | Full width of the container.                              |
| `inputId`, `ariaLabel`, `ariaLabelledby` | `string`                         |             | `id` of the button, and its accessible name.              |
| `value`                                  | `boolean`                        | `false`     | `[(value)]`: whether the button is pressed.               |
| `disabled`, `invalid`                    | `boolean`                        | `false`     | Disables the control; shows it as invalid.                |
| `(touch)`                                | `void`                           |             | The control was touched; forms mark the field as touched. |

- **Accessibility:** a native `<button>` with `aria-pressed`; Enter and Space toggle it and the focus ring shows
  on keyboard focus. Icons are `aria-hidden`; an icon-only toggle needs `ariaLabel`. When the labels differ per
  state, an `ariaLabel` keeps the name stable, since `aria-pressed` already announces the state.

## SVG icons

An app without an icon font projects its own icon and marks it with `hxIcon` (`HxToggleButtonIcon`, import it next
to `HxToggleButton`). For an icon-only button set `onLabel=""`, `offLabel=""` and `ariaLabel`. A different icon per
state is an `@if` / `@else` around the elements:

```html
<hx-toggle-button ariaLabel="Mute" onLabel="" offLabel="" [(value)]="muted">
  @if (muted()) {
    <svg hxIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M11 5 6 9H3v6h3l5 4zM16 9l6 6M22 9l-6 6" />
    </svg>
  } @else {
    <svg hxIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6" />
    </svg>
  }
</hx-toggle-button>
```

An SVG that draws with `currentColor` takes the icon color of the rest, hover, checked and disabled state. It is
`1em` wide and high, so it follows `size`; a CSS rule of the app overrides that. Use either `onIcon` / `offIcon` or
a projected icon: with both, both show, the class icon first.

## Tokens

The look comes from the design tokens `--h-togglebutton-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
