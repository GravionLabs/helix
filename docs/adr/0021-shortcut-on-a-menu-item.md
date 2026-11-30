# ADR 0021: A shortcut on a menu item

- Status: Proposed
- Date: 2026-11-30
- Issues: #1259, #1242
- Builds on: [ADR 0017](0017-platform-shortcuts-in-helix-ui.md)

## Context

`HxMenuItem` had no shortcut field and the item templates of `hx-menu` and `hx-menubar` rendered icon, label, badge
and submenu icon only, so a shortcut in a menu had no carrier.

## Options

- How the item takes it: a spec string resolved through `hxShortcut`, a resolved `HxShortcut` object, or ready-made
  key labels.
- Who runs it: the menu, or the app's key handler.

## Decision

- `HxMenuItem.shortcut` is a spec string, resolved through `hxShortcut`, so one string serves the label,
  `aria-keyshortcuts` and the handler. The field is additive.
- The menu only shows it. The app's key handler uses `hxShortcut(spec).matches` and calls the same `command`.
- The top-level items of an expanded menubar show no shortcut; the items of submenus do.

## Consequences

- `shortcut` is public API.
- A shortcut shown without a handler in the app does nothing; the style guide asks for the handler.
- A spec that `hxShortcut` rejects throws when the item is rendered.
- A collapsed menubar is an `hx-menu` popup, so there a top-level item shows its shortcut.
