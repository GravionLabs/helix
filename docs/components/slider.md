# Slider

`hx-slider` chooses a number, or with `range` a pair, on a track. It is built on native `<input type="range">`
elements (one, or two for a range), so the keyboard and screen readers work natively; the track and thumbs are drawn
with the `--h-slider-*` tokens. It works with `ngModel`, reactive forms (including `disable()`) and signal forms.

```ts
import { HxSlider } from '@gravionlabs/helix-ui';
```

```html
<hx-slider ariaLabel="Volume" [(ngModel)]="volume" />
<hx-slider range ariaLabelStart="Minimum price" ariaLabelEnd="Maximum price" [min]="0" [max]="500" [(value)]="price" />
<hx-slider orientation="vertical" ariaLabel="Gain" [(value)]="gain" />
```

| Input                                    | Type                         | Default         | Description                                               |
| ---------------------------------------- | ---------------------------- | --------------- | --------------------------------------------------------- |
| `range`                                  | `boolean`                    | `false`         | Two thumbs; the value is `[start, end]`.                  |
| `min`, `max`, `step`                     | `number`                     | `0`, `100`, `1` | Bounds and step.                                          |
| `orientation`                            | `'horizontal' \| 'vertical'` | `'horizontal'`  | A vertical slider has its minimum at the bottom.          |
| `inputId`, `ariaLabel`, `ariaLabelledby` | `string`                     |                 | `id` and name of the thumb of a single slider.            |
| `ariaLabelStart`, `ariaLabelEnd`         | `string`                     |                 | Names of the two thumbs of a range.                       |
| `ariaDescribedby`                        | `string \| null`             |                 | `id` of a text that describes the thumbs.                 |
| `value`                                  | `number \| [number, number]` | `0`             | `[(value)]`: the number, or `[start, end]` with `range`.  |
| `disabled`, `invalid`                    | `boolean`                    | `false`         | Disables the control; shows it as invalid.                |
| `(touch)`                                | `void`                       |                 | The control was touched; forms mark the field as touched. |

- **Behaviour:** in a range the start thumb never passes the end thumb. Only the thumbs take the pointer in a
  range.
- **Keyboard:** the native range keys: arrows, Page Up/Down, Home, End.
- **Accessibility:** every thumb is an `input type="range"` with `aria-orientation`; give it a name with
  `ariaLabel` (`ariaLabelStart` and `ariaLabelEnd` for a range), a `<label for>` with `inputId`,
  or an [`hx-field` with `group`](form-field.md#groups).

## Tokens

The look comes from the design tokens `--h-slider-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
