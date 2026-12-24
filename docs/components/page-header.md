# Page header

`hx-page-header` is the header of a page: an optional breadcrumb, the title with a subtitle, and the page's actions on
the end edge. The actions wrap under the title on narrow screens.

```ts
import { HxPageHeader } from '@gravionlabs/helix-ui';
```

```html
<hx-page-header title="Invoices" subtitle="Open and paid invoices" [breadcrumb]="crumbs">
  <button hxPageActions hx-button type="button">New invoice</button>
</hx-page-header>
```

| Input          | Type                          | Default | Description                                                               |
| -------------- | ----------------------------- | ------- | ------------------------------------------------------------------------- |
| `title`        | `string` (required)           |         | The title.                                                                |
| `subtitle`     | `string`                      |         | A line under the title.                                                   |
| `breadcrumb`   | `readonly HxBreadcrumbItem[]` |         | The trail above the title; the current page is its last item.             |
| `home`         | `HxBreadcrumbItem`            |         | The first item of the [breadcrumb](breadcrumb.md), usually a home icon.   |
| `headingLevel` | `number`                      | `1`     | The heading element of the title, 1 to 6; any other number gives an `h1`. |

| Slot              | Content                            |
| ----------------- | ---------------------------------- |
| `[hxPageActions]` | The actions of the page (buttons). |

`helix-page-header` and `helixPageActions`, the names of `helix-shell`, work as well until that package is gone
([ADR 0041](../adr/0041-helix-app-takes-over-helix-shell.md)).

- **Accessibility:** the title is a real heading; pick `headingLevel` to fit the page's outline. The breadcrumb is a
  navigation landmark.

## Tokens

Title and subtitle use `--h-text-color` and `--h-text-muted-color`; the space below is `--helix-layout-gap` (1.5rem without it).

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
