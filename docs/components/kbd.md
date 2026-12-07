# Kbd

`<hx-kbd>` shows a keyboard shortcut as key caps, one `<kbd>` per key. Use it in menus, palettes, buttons and, through
`hxTooltipShortcut`, in tooltips, so every shortcut of an app looks the same.

```ts
import { HxKbd } from '@gravionlabs/helix-ui';
```

```html
<hx-kbd [keys]="['Ctrl', 'Shift', 'P']" />
<hx-kbd [keys]="['⌘', 'K']" size="sm" separator="none" />
```

| Input       | Type            | Default                            | Description                                            |
| ----------- | --------------- | ---------------------------------- | ------------------------------------------------------ |
| `keys`      | `string[]`      | `[]`                               | The labels, one cap each, in order.                    |
| `size`      | `'md' \| 'sm'`  | `'md'`                             | `sm` fits dense rows and menus.                        |
| `separator` | `'+' \| 'none'` | platform: `'none'` on macOS, `'+'` | `'+'` joins the caps, `'none'` puts them side by side. |

The component does not translate or rename keys. The app passes the labels for the platform of the user (`'⌘'` on
macOS, `'Ctrl'` on Windows and Linux) and, if it wants, in the language of the user. `hxShortcut` gives the labels
(see [Platform shortcuts](#platform-shortcuts)).

## Platform shortcuts

`hxShortcut(spec)` writes a shortcut once for every platform. `spec` is the modifiers `Mod`, `Ctrl`, `Alt`, `Shift`
and `Meta` and then one key (a `KeyboardEvent.key` value such as `K`, `,` or `Enter`, or `Space`), joined with `+`.
An unknown modifier or a missing key throws.

```ts
protected readonly search = hxShortcut('Mod+K');

protected onKeydown(event: KeyboardEvent): void {
  if (!this.search.matches(event)) return;
  event.preventDefault();
  this.openSearch();
}
```

```html
<button hx-button hx-tooltip="Search" [hxTooltipShortcut]="search.keys" [attr.aria-keyshortcuts]="search.aria">…</button>
<hx-kbd [keys]="search.keys" />
```

| `HxShortcut`     | On Apple     | Elsewhere       | Use                                              |
| ---------------- | ------------ | --------------- | ------------------------------------------------ |
| `keys`           | `['⌘', 'K']` | `['Ctrl', 'K']` | `hx-kbd` and `hxTooltipShortcut`.                |
| `aria`           | `Meta+K`     | `Control+K`     | `aria-keyshortcuts` of the control that runs it. |
| `matches(event)` | Command+K    | Ctrl+K          | The key handler.                                 |

- `Mod` is Command on Apple and Control elsewhere. Apple means that `data-platform` of `<html>` (set by
  `providePlatform()` of helix-app) is `macos` or `ios`; without it, or with `web`, that the browser names a Mac,
  iPhone or iPad. `hx-kbd` picks its default separator the same way.
- The platform is read when `hxShortcut` is called: call it in a component, not at the top of a module.
- The modifiers are listed as `⌃ ⌥ ⇧ ⌘` on Apple and `Ctrl`, `Alt`, `Shift`, `Meta` elsewhere, then the key.
- `matches` is exact: an extra or a missing modifier is no match. An event of an IME composition never matches.
- Where Option, or Shift on a digit, types another character, the physical key of the letter or digit counts.

### Binding from a key event

Three pure functions for a shortcut editor or a command registry. The platform is that of `isApplePlatform()`, so
`data-platform` decides, not `navigator.platform`.

- `hxBindingFromEvent(event)` is the `hxShortcut` spec of a key event, for example `Mod+Shift+K`, or `null` while only
  modifiers are held or during an IME composition. Command on Apple and Control elsewhere is `Mod`; Control on Apple
  is `Ctrl`, the Meta key elsewhere is `Meta`. The order is `Mod`, `Ctrl`, `Alt`, `Shift`, `Meta`. A letter or digit
  comes from the physical key when Alt or Shift changed `event.key`. `hxShortcut(binding).matches(event)` is true
  for every binding returned.
- `hxCanonicalBinding(spec)` is one spelling of a binding, to compare two: `shift+mod+k` and `Mod+Shift+K` are equal;
  `Ctrl+K` and `Mod+K` are equal only where Control is the main modifier. An empty spec gives `''`.
- `hxIsBindingAllowed(spec)` is true for a binding with Ctrl, Alt or Meta/Command (`Mod` counts) or a function key,
  false for `K` and `Shift+K`: a shortcut that does not eat typed text.

```ts
const binding = hxBindingFromEvent(event);
if (binding && hxIsBindingAllowed(binding)) this.save(hxCanonicalBinding(binding));
```

`+` has no spelling in a spec, so `hxBindingFromEvent` returns `null` for the `+` key.

## In a tooltip

`hxTooltipShortcut` on `[hx-tooltip]` takes the keys as an array and shows them after the text, in small caps.

```html
<button hx-button iconOnly aria-label="Search" hx-tooltip="Search" [hxTooltipShortcut]="['Ctrl', 'K']" aria-keyshortcuts="Control+K">…</button>
```

## Accessibility

The caps are real text, so a screen reader reads the shortcut (in a tooltip it is part of the element that
`aria-describedby` points to). The `+` between caps is decorative and hidden from assistive technology.

`hx-kbd` only displays a shortcut. Announcing it on the control that runs it is the job of the caller: set
`aria-keyshortcuts` (for example `aria-keyshortcuts="Control+Shift+P"`) on that element, with the key names of the
[ARIA specification](https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts).

Contrast: the text of a cap has at least 4.5:1 and its border at least 3:1 against the cap, in the light and the dark
theme and inside a tooltip (checked by a token test).

## Tokens

The look comes from the design tokens `--h-kbd-*` (`--h-kbd-tooltip-*` inside a tooltip; see
[Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
