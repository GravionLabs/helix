# `@gravionlabs/helix-shell` is obsolete

The layout of a web app is now the entry `@gravionlabs/helix-app/web`, and the page blocks are in `@gravionlabs/helix-ui`
([ADR 0041](adr/0041-helix-app-takes-over-helix-shell.md)). `helix-shell` only forwards to them under its old names. It
goes after release v23.22.0, five minor or major releases after v23.17.0.

| Looking for                                                                | Now in                                                        |
| -------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Layout, top bar, nav rail, footer, route menu and breadcrumbs              | [Web apps](HELIX-APP.md#web-apps) of helix-app                |
| Login, access, error, not-found, empty and landing pages; the configurator | [Pages and configurator](HELIX-APP.md#pages-and-configurator) |
| Status bar                                                                 | [`hx-status-bar`](HELIX-APP.md#hxstatusbar) of helix-app      |
| Page header, stat card, empty state, environment badge, field, select, tag | [helix-ui](HELIX-UI.md)                                       |
| `LayoutStore`                                                              | `HxNavigationState`, `HxLayoutState` and `HxTheme`            |

The way over, name by name, is in [MIGRATION-helix-shell.md](MIGRATION-helix-shell.md).
