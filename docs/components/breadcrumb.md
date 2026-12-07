# Breadcrumb

`hx-breadcrumb` renders the path to the current page as a `nav` landmark with an ordered list. The last item is
the current page (`aria-current="page"`); items with `routerLink` or `url` are links. It needs `@angular/router`.

```ts
import { HxBreadcrumb, type HxBreadcrumbItem } from '@gravionlabs/helix-ui';
```

```html
<hx-breadcrumb [model]="items" [home]="{ icon: 'pi pi-home', routerLink: '/' }" />
```

An item is `{ label?, icon?, routerLink?, url?, target?, disabled?, visible? }`; `icon` is the CSS classes of an
icon font. An item without a label (the home icon) gets `aria-label="Home"`.

| Input       | Type                 | Default        | Description                                                      |
| ----------- | -------------------- | -------------- | ---------------------------------------------------------------- |
| `model`     | `HxBreadcrumbItem[]` | `[]`           | The path to the current page; the last item is the current page. |
| `home`      | `HxBreadcrumbItem`   |                | A first item before the path.                                    |
| `ariaLabel` | `string`             | `'Breadcrumb'` | Accessible name of the navigation landmark.                      |

## Tokens

The look comes from the design tokens `--h-breadcrumb-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
