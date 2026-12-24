# Tab bar

`hx-tab-bar` is an editor-style tab strip: tabs that the user closes, reorders, moves between bars and scrolls. It has no panels, the app renders the content of the active tab itself.

```ts
import { HxTabBar, type HxTabBarItem } from '@gravionlabs/helix-ui';
```

```html
<hx-tab-bar
  ariaLabel="Open files"
  groupId="left"
  allTabsButton
  [tabs]="tabs()"
  [(value)]="active"
  [menu]="menu"
  (closed)="close($event)"
  (moved)="move($event)"
  (received)="receive($event)"
  (menuAction)="run($event)"
>
  <ng-template #tabContent let-tab><span class="mode-badge">{{ tab.id }}</span></ng-template>
  <button hx-button>New</button>
</hx-tab-bar>
```

## hx-tab-bar or hx-tabs

|              | `hx-tabs`                             | `hx-tab-bar`                                            |
| ------------ | ------------------------------------- | ------------------------------------------------------- |
| Tabs         | a fixed set, declared in the template | dynamic, from a `tabs` array                            |
| Content      | `hx-tab-panel`s, linked to the tabs   | none: the app renders it                                |
| User changes | picks the active tab                  | also closes, pins, reorders and moves tabs between bars |
| Pattern      | WAI-ARIA tabs with panels             | `tablist` and `tab` without panels                      |

Use `hx-tabs` for a page or card split into a few sections; use `hx-tab-bar` for documents, terminals or views that come and go.

## Inputs and outputs

| Input           | Type                 | Default             | Description                                                                                                                                                                                                                                 |
| --------------- | -------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tabs`          | `HxTabBarItem[]`     | -                   | Required. The tabs, in order.                                                                                                                                                                                                               |
| `value`         | `string \| null`     | `null`              | `[(value)]`: the `id` of the active tab.                                                                                                                                                                                                    |
| `ariaLabel`     | `string`             | -                   | Accessible name of the tab strip.                                                                                                                                                                                                           |
| `groupId`       | `string`             | `''`                | Identifies the bar when a tab is dragged between bars.                                                                                                                                                                                      |
| `menu`          | `HxTabBarMenuItem[]` | `[]`                | Entries of the context menu; none disables it.                                                                                                                                                                                              |
| `allTabsButton` | `boolean`            | `false`             | While the tabs overflow, a button at the right end opens a menu of all tabs.                                                                                                                                                                |
| `fitTabs`       | `boolean`            | `false`             | The tabs share the strip: each at most its width divided by the number of tabs, between the tokens `tabbar.tab.minWidth` (9rem) and `tabbar.tab.maxWidth`; labels get an ellipsis. The strip scrolls only when all tabs are at the minimum. |
| `modifiedLabel` | `string`             | `'Unsaved changes'` | Accessible text of the dot of a tab with `modified`.                                                                                                                                                                                        |
| `unreadLabel`   | `string`             | `'Unread'`          | Accessible text of the unread mark; ends the name of a tab with `unread`.                                                                                                                                                                   |
| `missingTitle`  | `string`             | `'File missing'`    | Tooltip of a tab with `missing`, also shown in the all-tabs menu.                                                                                                                                                                           |

| Output        | Payload                                       | Description                                                          |
| ------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| `valueChange` | `string`                                      | A tab was chosen (`[(value)]`).                                      |
| `closed`      | `string`                                      | The close button, a middle click, Delete or Ctrl+W on a tab: its id. |
| `pinned`      | `string`                                      | Double click on a tab: its id.                                       |
| `moved`       | `{ from: number; to: number }`                | A tab was dropped on another tab of the same bar.                    |
| `received`    | `{ from: string; id: string; index: number }` | A tab of the bar with `groupId` `from` was dropped here at `index`.  |
| `menuAction`  | `{ id: string; action: string }`              | A context menu entry was chosen for the tab `id`.                    |

The bar reports, the app changes `tabs`: remove the tab on `closed`, reorder on `moved`, take the tab over on `received` (and remove it from the other bar).

`HxTabBarItem`: `id`, `label`, and optional `icon` (CSS classes of an icon font, drawn before the label), `note` (a quiet mark after the label; its text is the tooltip and part of the tab name), `group` (shown in capitals before the label), `title` (tooltip, the label by default), `preview` (italic), `attention` (rings the tab) and `unread` (a dot), `modified` and `missing` (see below).

**Unsaved and missing files:** `modified` shows a dot in the slot of the close button (hovering or focusing the tab shows the button instead), so the tab width never changes when the dot appears or goes; the dot has the accessible text `modifiedLabel`. `missing` strikes the label through and sets the tooltip to `missingTitle`. Both marks are part of the tab name and show in the all-tabs menu (`●` and the `missingTitle` text).

**All-tabs menu marks:** the entry of the active tab has `aria-current="true"` and a bolder label; the entry shows the `icon` of the tab; `attention` (`!`) comes first in the badge, then `●`, the `missingTitle` text and `○` for `unread`, and `unreadLabel` ends the accessible name of an unread tab.

`HxTabBarMenuItem`: `action`, `label`, and optional `shortcut` (shown next to the label), `disabled` and `appliesTo(tabId)` (the entry is offered only for tabs where it returns `true`).

**Content:** `<ng-template #tabContent let-tab>` renders extra content (a mode badge, an icon) before the label of every tab; projected content sits at the right end of the bar.

## Overflow

When the tabs are wider than the bar, the strip scrolls:

- buttons at both ends scroll it, only while it overflows: the same scroller and tokens as `hx-tabs` with `scrollable`;
- the vertical mouse wheel scrolls it sideways;
- with `allTabsButton`, a button opens an `hx-menu` of every tab (label, with `!` for a tab that needs attention) and activates the chosen one;
- the active tab is scrolled into view when `value` changes, when it is rendered again after it was gone, and when it is chosen in the all-tabs menu; a new `tabs` array with the same active tab leaves the scroll position alone;
- a tab added while another one stays active is scrolled into view at once, or, while the pointer is over the strip, when the pointer leaves it (tabs do not move under a click); a tab removed before that is not revealed, and the tabs of the first render are not "added".

Drag and drop works while the strip is scrolled and between two bars.

## Markup and class names

A tab contains no control, so the close button is not inside its tab:

```text
.hx-tab-bar-grid                 the columns of the tabs
  .hx-tab-bar-tabs               role="tablist", only tabs
    .hx-tab-bar-tab              role="tab"; its .hx-tab-bar-slot holds the dot of unsaved changes
  .hx-tab-bar-close-cell         one per tab, in the column of its tab, over its slot
    .hx-tab-bar-close            the close button
```

Styles of an app that rely on the earlier nesting need a change:

- `.hx-tab-bar-tab .hx-tab-bar-close` and `.hx-tab-bar-slot .hx-tab-bar-close` match nothing. Use `.hx-tab-bar-close`, and for one state of its tab `.hx-tab-bar-close-cell-active`, `.hx-tab-bar-close-cell-hover` or `.hx-tab-bar-close-cell-shown` (the button is visible).
- `.hx-tab-bar-close` does not inherit the `color` of its tab; set it on the cell too.
- `.hx-tab-bar-tab:hover` does not match while the pointer is on the close button; the class `.hx-tab-bar-tab-hover` does (also set while it is on the tab).
- `.hx-tab-bar-tabs` is a grid (`subgrid` of `.hx-tab-bar-grid`), no longer a flex row.

A `tabContent` template must not render a control (a button, a link, a field) either: it is inside the tab.

## Keyboard and accessibility

- `role="tablist"` (named by `ariaLabel`) with `role="tab"` and `aria-selected`; there are no panels, so no `aria-controls`. A bar without tabs has no `tablist`.
- No tab contains a control: the close buttons follow the tablist in the DOM (see [Markup and class names](#markup-and-class-names)). They are no tab stops; the keyboard closes a tab with Delete or Ctrl+W.
- Roving tabindex: Tab enters the strip at the active tab; Left and Right (wrapping), Home and End move to a tab and select it; Enter and Space select.
- Delete or Ctrl+W close the focused tab and move the focus to its neighbour.
- The Menu key or Shift+F10 open the context menu of the focused tab (the same `hx-menu` as the right click); Escape closes it and returns the focus to the tab.
- The tab name includes the group, and `, needs attention` for a tab with `attention`. The close button is named `Close <group> / <label>`. The scroll buttons are for the pointer and no tab stops.

## From poimen's `app-tab-bar`

| `app-tab-bar`                                                                                                   | `hx-tab-bar`                                        |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `[activeId]`                                                                                                    | `[(value)]` (replaces `(selected)`)                 |
| `(selected)`                                                                                                    | `(valueChange)`                                     |
| `[tabs]`, `(closed)`, `(pinned)`, `(moved)`, `[groupId]`, `(received)`, `[menu]`, `(menuAction)`, `#tabContent` | unchanged                                           |
| `TabBarItem`, `TabBarMenuItem`                                                                                  | `HxTabBarItem`, `HxTabBarMenuItem`                  |
| (none)                                                                                                          | `ariaLabel`, `allTabsButton`, the overflow features |

## Tokens

The look comes from `--h-tabbar-*` (see [Theming](../HELIX-UI.md#theming)), among them `--h-tabbar-tab-active-background` for the active tab and `--h-tabbar-background` for the strip; the scroll buttons read `--h-tabs-nav-button-*`. Override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
