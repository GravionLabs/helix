# Stat card

`hx-stat-card` is a dashboard figure in a [card](card.md): a label, the value, an icon in a tinted box and a trend.

```ts
import { HxStatCard } from '@gravionlabs/helix-ui';
```

```html
<hx-stat-card label="Orders" [value]="152" icon="pi pi-shopping-cart" [trend]="24" trendUnit="" trendLabel="since last visit" />
<hx-stat-card label="Revenue" [value]="2100" [format]="{ style: 'currency', currency: 'EUR' }" [trend]="-3.2" severity="warn" />
```

| Input           | Type                                                                    | Default     | Description                                                                                                    |
| --------------- | ----------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `label`         | `string` (required)                                                     |             | What the figure counts; also the name of the card.                                                             |
| `value`         | `string \| number` (required)                                           |             | The figure.                                                                                                    |
| `format`        | `Intl.NumberFormatOptions`                                              |             | Formats a numeric `value`.                                                                                     |
| `locale`        | `string`                                                                |             | Locale of the value and the trend.                                                                             |
| `icon`          | `string`                                                                |             | Classes of your icon font, drawn in the box.                                                                   |
| `severity`      | `'primary' \| 'info' \| 'success' \| 'warn' \| 'danger' \| 'secondary'` | `'primary'` | The colour of the icon box; `secondary` is neutral.                                                            |
| `trend`         | `number`                                                                |             | The change: above 0 is up, below is down, 0 is flat.                                                           |
| `trendSeverity` | `'success' \| 'warn' \| 'danger' \| 'secondary'`                        |             | The colour of the trend, whatever its direction; `secondary` is neutral. Unset, up is success and down danger. |
| `trendUnit`     | `string`                                                                | `'%'`       | Appended to the trend figure.                                                                                  |
| `trendLabel`    | `string`                                                                |             | The text after the trend ("since last month").                                                                 |
| `trendDigits`   | `number`                                                                | `1`         | Fraction digits of the trend.                                                                                  |

Projected content is shown under the trend. `helix-stat-card`, the name of `helix-shell`, works as well until that
package is gone ([ADR 0041](../adr/0041-helix-app-takes-over-helix-shell.md)).

- **Accessibility:** the trend arrow (inline SVG) and the icon are `aria-hidden`; the direction is read out as "up",
  "down" or "flat", so colour is not the only carrier.

## Tokens

The surface is the card's (`--h-card-*`); a rising and a falling trend use `--h-tag-success-color` and `--h-tag-danger-color`,
`trendSeverity` those or `--h-tag-warn-color`, and `secondary` (icon box and trend) `--h-text-muted-color`.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
