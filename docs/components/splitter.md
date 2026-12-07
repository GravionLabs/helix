# Splitter

`hx-splitter`: the handle between two areas that the user resizes by dragging. It draws a gutter with a line on each side and a centered grip of three squares, as in VS Code. The grip shows on hover, keyboard focus and while dragging; the hit area is larger than the visible line.

```ts
import { HxSplitter } from '@gravionlabs/helix-ui';
```

```html
<div class="flex">
  <nav [style.width.px]="width()">...</nav>
  <hx-splitter [(value)]="width" [min]="160" [max]="480" label="Resize sidebar" />
  <main>...</main>
</div>

<!-- a bottom panel grows when the splitter moves up -->
<hx-splitter orientation="horizontal" inverse [(value)]="height" [min]="80" [max]="480" />
```

| Input         | Type                         | Default      | Description                                                                                       |
| ------------- | ---------------------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `value`       | `number` (two-way)           | `0`          | Size in px of the area the splitter resizes; kept between `min` and `max`.                        |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | The line: `vertical` resizes a width, `horizontal` a height.                                      |
| `min`, `max`  | `number`                     | `0`, no cap  | The range of `value`.                                                                             |
| `step`        | `number`                     | `16`         | Arrow key step in px; Shift multiplies it by 4.                                                   |
| `label`       | `string`                     | `'Resize'`   | The accessible name.                                                                              |
| `inverse`     | `boolean`                    | `false`      | The resized area is after the splitter (below it): the size grows when the pointer moves up/left. |
| `disabled`    | `boolean`                    | `false`      | No pointer or keyboard resize; the splitter leaves the tab order.                                 |

It has `role="separator"` with `aria-orientation` and `aria-valuenow/min/max`. Drag it, or use the arrow keys along its axis, Home and End. A vertical splitter follows RTL. `HxAppShell` uses it for its sidebar and bottom panel.

## Tokens

The look comes from the design tokens `--h-splitter-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
