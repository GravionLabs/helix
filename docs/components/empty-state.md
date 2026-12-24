# Empty state

`hx-empty-state` is the state of a list, table or page that has nothing to show: an icon, a title, a sentence that says
what to do, and projected actions.

```ts
import { HxEmptyState } from '@gravionlabs/helix-ui';
```

```html
<hx-empty-state icon="pi pi-inbox" title="No invoices yet" description="Invoices you create appear here.">
  <button hx-button type="button">New invoice</button>
</hx-empty-state>
```

| Input          | Type                  | Default    | Description                                                               |
| -------------- | --------------------- | ---------- | ------------------------------------------------------------------------- |
| `title`        | `string` (required)   |            | The title.                                                                |
| `description`  | `string`              |            | What to do next.                                                          |
| `icon`         | `string`              |            | Classes of your icon font.                                                |
| `size`         | `'small' \| 'medium'` | `'medium'` | `small` fits inside a table or a card.                                    |
| `headingLevel` | `number`              | `3`        | The heading element of the title, 2 to 6; any other number gives an `h3`. |

The projected content is the row of actions. `helix-empty-state`, the name of `helix-shell`, works as well until that
package is gone ([ADR 0041](../adr/0041-helix-app-takes-over-helix-shell.md)).

- **Accessibility:** the title is a real heading; the icon is `aria-hidden`.

## Tokens

Text uses `--h-text-color` and `--h-text-muted-color`, the icon circle `--h-surface-hover`.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
