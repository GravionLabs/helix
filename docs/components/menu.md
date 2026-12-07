# Menu

`hx-menu` shows a list of [`HxMenuItem`s](../HELIX-UI.md#menu-item-model), inline or as a popup, with nested submenus. It is built on
`@angular/cdk/menu`.

```ts
import { HxMenu, type HxMenuItem } from '@gravionlabs/helix-ui';
```

```html
<button hx-button aria-haspopup="menu" (click)="menu.toggle($event)">Actions</button>
<hx-menu #menu popup ariaLabel="Actions" [model]="items" (triggered)="onPick($event)" />

<hx-menu [model]="items" ariaLabel="Account" />
```

| Input / output        | Type           | Default | Description                                                                                                                |
| --------------------- | -------------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `model`               | `HxMenuItem[]` | `[]`    | The entries: label, icon, `routerLink`, `url`, `command`, `disabled`, `separator`, `badge`, `shortcut`, `active`, `items`. |
| `popup`               | `boolean`      | `false` | Open in an overlay with `toggle(event)` / `show(event)`; otherwise inline.                                                 |
| `ariaLabel`           | `string`       |         | Name of the menu.                                                                                                          |
| `(triggered)`         | `HxMenuItem`   |         | An item was activated (after its `command`).                                                                               |
| `(shown)`, `(hidden)` | `void`         |         | A popup opened, closed.                                                                                                    |

`toggle(event)`, `show(event)` and `hide()` control a popup; it opens at the element of the event.

- **Items:** an item at the first level that has `items` and no action of its own is a group heading above its
  children; deeper levels open as submenus. A disabled item runs nothing; a hidden one (`visible: false`) is left out.
- **Active entry:** `active: true` marks the current entry: `aria-current="true"` and a bolder label. Only `hx-menu` renders it; `hx-menubar`, `hx-split-button` and `hx-breadcrumb` ignore it.
- **Keyboard:** Arrow Down/Up and Home/End move, typing jumps by label, Right or Enter opens a submenu and Left closes
  it, Enter or Space activates, Escape closes the menu and returns the focus to the element that opened it.
- **Accessibility:** the WAI-ARIA menu from the CDK: `role="menu"`, `menuitem`, `separator`, `group`; submenu items
  have `aria-haspopup="menu"` and `aria-expanded`. Put `aria-haspopup="menu"` on the button that opens a popup, and
  name an icon-only item with `ariaLabel`.

## Shortcuts

`shortcut` of an item takes an [`hxShortcut`](kbd.md) spec such as `'Mod+S'`. The item shows it as
[`hx-kbd`](kbd.md) key caps at its end, labelled for the platform of the user, and has `aria-keyshortcuts`.

The menu does not run the shortcut. The app's key handler tests the same spec and calls the same `command`:

```ts
protected readonly items: HxMenuItem[] = [{ label: 'Save', shortcut: 'Mod+S', command: () => this.save() }];
private readonly saveShortcut = hxShortcut('Mod+S');

// host: { '(document:keydown)': 'onKeydown($event)' }
protected onKeydown(event: KeyboardEvent): void {
  if (!this.saveShortcut.matches(event)) return;
  event.preventDefault();
  this.save();
}
```

A spec that `hxShortcut` rejects (an unknown modifier, no key) throws when the item is rendered.

## Tokens

The look comes from the design tokens `--h-menu-*`, `--h-tieredmenu-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
