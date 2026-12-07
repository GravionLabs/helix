# Progress

`hx-progress-bar` fills from 0 to 100 or slides while the duration is unknown; `hx-progress-spinner` is a spinning
ring.

```ts
import { HxProgressBar, HxProgressSpinner } from '@gravionlabs/helix-ui';
```

```html
<hx-progress-bar [value]="progress()" ariaLabel="Upload" />
<hx-progress-bar mode="indeterminate" ariaLabel="Loading" />
<hx-progress-spinner ariaLabel="Saving" />
```

| `hx-progress-bar` input | Type                               | Default         | Description                            |
| ----------------------- | ---------------------------------- | --------------- | -------------------------------------- |
| `value`                 | `number`                           | `0`             | 0 to 100, clamped.                     |
| `mode`                  | `'determinate' \| 'indeterminate'` | `'determinate'` | Indeterminate slides and has no value. |
| `showValue`, `unit`     | `boolean`, `string`                | `true`, `'%'`   | The value text inside the bar.         |
| `ariaLabel`             | `string`                           |                 | Accessible name.                       |

| `hx-progress-spinner` input | Type     | Default     | Description                |
| --------------------------- | -------- | ----------- | -------------------------- |
| `strokeWidth`               | `string` | `'2'`       | Ring width in the drawing. |
| `animationDuration`         | `string` | `'2s'`      | CSS time of one turn.      |
| `ariaLabel`                 | `string` | `'Loading'` | Accessible name.           |

- **Accessibility:** `role="progressbar"` with `aria-valuemin`/`aria-valuemax` and, when determinate, `aria-valuenow`;
  the spinner and an indeterminate bar leave `aria-valuenow` out. Name every bar. Motion stops under
  `prefers-reduced-motion`.

## Tokens

The look comes from the design tokens `--h-progressbar-*`, `--h-progressspinner-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
