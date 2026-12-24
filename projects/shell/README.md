# @gravionlabs/helix-shell

> **Obsolete.** Use `@gravionlabs/helix-app/web` for the layout of a web app and `@gravionlabs/helix-ui` for the page
> blocks. The package goes after release **v23.22.0**, five minor or major releases after v23.17.0.
> How to move: [MIGRATION-helix-shell.md](../../docs/MIGRATION-helix-shell.md).

Since v23.17.0 the package only forwards ([ADR 0041](../../docs/adr/0041-helix-app-takes-over-helix-shell.md)):

- What has a successor with the same inputs is an alias of it, under the old name. Old selectors keep working.
- `HelixStatusBar`, `HelixFormField`, `HelixSelect` and `HelixBadge` keep their old version.
- `LayoutStore` is a cover over the state of `/web` and `HxTheme`, so old and new parts on one page agree.
- `styles.css` and `globals.css` hold what `web.css` and `web-globals.css` of helix-app do, and `styles.css` also what
  `styles.css` of helix-app does.

An app that uses it compiles without a change. It needs these peers: `@angular/common`, `@angular/core`,
`@angular/router` (>=22), `@gravionlabs/helix-app`, `@gravionlabs/helix-ui` and, for `HelixSelect` and the icon classes
the app passes, `primeicons`. `@ngrx/signals` is no longer needed.

```bash
npm install @gravionlabs/helix-shell @gravionlabs/helix-app @gravionlabs/helix-ui primeicons
```

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
