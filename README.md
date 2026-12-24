# Helix

Angular UI component ecosystem by Gravion Labs: vanilla, signal-based components on design tokens with
plain CSS (`@gravionlabs/helix-ui`), an application shell, a desktop frame, code editing, dynamic forms from Zod
schemas, AG Grid helpers and a lint preset. Helix began as a PrimeNG fork and is rebuilt without it (see
[ADR 0002](docs/adr/0002-retire-helix-core.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/inset-shell-dark.png">
  <img
    src="docs/public/screenshots/inset-shell-light.png"
    alt="The demo app on the Helix shell: nav rail, page header, dashboard and status bar"
  >
</picture>

## Packages

| Package                                          | Description                                                                                                                                           |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@gravionlabs/helix-ui`](projects/ui)           | Vanilla Angular components on the Helix tokens (plain CSS, no PrimeNG): form controls, date pickers, data table, tree, dialogs, menus, tabs and more. |
| [`@gravionlabs/helix-shell`](projects/shell)     | Obsolete: forwards to `helix-app/web` and `helix-ui` under its old names ([migration](docs/MIGRATION-helix-shell.md)).                                |
| [`@gravionlabs/helix-app`](projects/app)         | The frame of an app: settings, commands, status bar, the workbench for desktop and phone, and the layout of web apps.                                 |
| [`@gravionlabs/helix-tauri`](projects/tauri)     | Tauri bindings: platform, app version and updater for helix-app; the Rust crate `tauri-plugin-helix` in `projects/tauri/crate`.                       |
| [`@gravionlabs/helix-code`](projects/code)       | Code editing: CodeMirror editor, diff view with comments and conflict merge; changed files and commit graph in the `/git` entry.                      |
| [`@gravionlabs/helix-flow`](projects/flow)       | Flow: a read-only graph of steps with automatic layout and the state of each step. Not on npm until the first release with it.                        |
| [`@gravionlabs/helix-zod`](projects/zod)         | Zod v4 adapter: reactive-forms validator bridge and dynamic forms from annotated Zod schemas.                                                         |
| [`@gravionlabs/helix-ag-grid`](projects/ag-grid) | AG Grid helpers: the Helix grid theme, value formatters, number parsers, and cell styles.                                                             |
| [`@gravionlabs/helix-lint`](projects/lint)       | Lint preset: a Stylelint config and an ESLint flat config that enforce the [UX style guide](docs/styleguide/STYLEGUIDE.md).                           |

The documentation is published at
[gravionlabs.github.io/helix](https://gravionlabs.github.io/helix/) (built from [`docs/`](docs) by
[`apps/site`](apps/site), Astro Starlight). The workspace also contains [`apps/helix-demo`](apps/helix-demo), the
showcase application used for development — live at
[gravionlabs.github.io/helix/demo/](https://gravionlabs.github.io/helix/demo/).

## Quick Start

The whole setup, from a fresh `ng new` app to the shell with its icons: [Getting started](docs/GETTING-STARTED.md).

```bash
npm install @gravionlabs/helix-ui
```

```css
/* styles.css: the components and the tokens they read */
@import "@gravionlabs/helix-ui/styles.css";
@import "@gravionlabs/helix-ui/tokens.css";
```

```ts
import { HxButton } from "@gravionlabs/helix-ui";
```

```html
<button hx-button type="button">Save</button>
```

Theming runs on CSS custom properties (`--h-*`): `tokens.css` is Helix's own look (the neutral greys of the
sibling sites, indigo primary, Inter; see [ADR 0001](docs/adr/0001-styling-foundation.md)), dark mode and the
primary colour are switched with `provideHxTheme`:

```ts
// app.config.ts
import { provideHxTheme } from "@gravionlabs/helix-ui";

export const appConfig: ApplicationConfig = {
  providers: [provideHxTheme({ storageKey: "my-app-theme" })],
};
```

## Agent skills

The Angular agent skills are installed with [`npx skills`](https://github.com/GravionLabs/skills) (`/skills-manage` in an agent) and committed: `skills-lock.json`, `.agents/skills/` and `.claude/skills/`. Update them with `npx skills update`.

## Documentation

Browse it as a website at [gravionlabs.github.io/helix](https://gravionlabs.github.io/helix/), or read the Markdown here:

- [Getting started](docs/GETTING-STARTED.md) — install, styles, theme, font, icons, web layout and lint preset
- [Component docs](docs/components/README.md) — one page per `@gravionlabs/helix-ui` component
- [Migrating from helix-shell](docs/MIGRATION-helix-shell.md) — names, stylesheets, peers and the status bar
- [Helix UI](docs/HELIX-UI.md) — the component library: install, theming, validators, rules
- [Helix App](docs/HELIX-APP.md) — `@gravionlabs/helix-app`: the desktop frame, settings and the update service
- [Helix Tauri](docs/HELIX-TAURI.md) — `@gravionlabs/helix-tauri` and the crate `tauri-plugin-helix`
- [Helix Code](docs/HELIX-CODE.md) — `@gravionlabs/helix-code`: editor, diff, merge and Git views
- [Helix Flow](docs/HELIX-FLOW.md) — `@gravionlabs/helix-flow`: a graph of steps with their states (not on npm until the first release with it)
- [Helix Zod](docs/HELIX-ZOD.md) — `@gravionlabs/helix-zod`: dynamic forms and the validator bridge
- [Helix AG Grid](docs/HELIX-AG-GRID.md) — `@gravionlabs/helix-ag-grid`: theme, formatters and parsers
- [Lint preset](docs/LINT.md) — `@gravionlabs/helix-lint`: the Stylelint and ESLint configs
- [Helix Starlight](docs/HELIX-STARLIGHT.md) — `@gravionlabs/helix-starlight`: the VitePress look for Starlight sites
- [Theming](docs/THEMING.md) — the Helix tokens, dark mode, overriding tokens, static token export
- [UX style guide](docs/styleguide/STYLEGUIDE.md) — the base guide for apps: tokens, color, type and spacing, components, UX rules, platform, lint
- [Design System](docs/DESIGN-SYSTEM.md) — the generated brand book, tokens and component previews, and how to get access
- [Roadmap](docs/ROADMAP.md)
- [Architecture decision records](docs/adr/README.md)
- [File structure conventions](docs/CONTRIBUTING-file-structure.md)
- [Releasing](docs/RELEASING.md) — publishing the packages to npm, the versioning policy
- [Contributing](CONTRIBUTING.md) — setup, branches and commits
- [Security policy](SECURITY.md) — how to report a vulnerability
- [Changelog](CHANGELOG.md)

## Development

Requires Node ≥ 24 and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm start          # Build libs + serve the demo app
pnpm build:lib      # Build all libraries (ui, code, shell, zod, ag-grid, desktop, lint) and the tokens (dist/tokens/)
pnpm test:lib       # Run library unit tests
pnpm test:ci        # The CI test run: shell, zod, ag-grid, ui, app, code, tauri, demo, site, Starlight fixture and script tests
pnpm test:e2e       # Playwright tests of the demo in Chromium and WebKit (see below)
pnpm lint           # Stylelint (CSS/SCSS) + oxlint (TypeScript, type-aware) + ESLint (templates) + import guards
pnpm format         # format with oxfmt (pnpm format:check only checks)
pnpm screenshots    # Re-create docs/public/screenshots from the demo app: [name...] [--out <dir>]
pnpm docs:dev       # Serve the documentation site for development
pnpm build:site     # Build the documentation site
pnpm design-system:build  # Write the Design System folder to dist/design-system/ (after pnpm tokens:export)
```

`pnpm test:e2e` runs the tests of [`apps/helix-demo/e2e`](apps/helix-demo/e2e): real pointer clicks, and a smoke
test that opens every route of the demo menu and fails on an uncaught error or a console error. Install the
browsers once with `pnpm exec playwright install chromium webkit`. A running `pnpm start` is reused, otherwise the
tests start it. To test a build as CI does on pull requests, set `DEMO_DIST`:

```bash
pnpm build:lib && pnpm build:demo
DEMO_DIST=dist/helix-demo/browser pnpm test:e2e   # port 4200 must be free
```

## Attribution & License

MIT OR Apache-2.0, see [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE). The design token values derive from the Aura preset of PrimeNG / PrimeUIX (PrimeTek, MIT) and from Tailwind CSS (MIT); see [projects/tokens/NOTICE](projects/tokens/NOTICE).
