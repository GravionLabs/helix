# Component File-Structure Convention

Decided in epic #233 (feature #241); analysis in
[migrations/file-separation-analysis.md](migrations/file-separation-analysis.md).

## Components

These rules hold for every component under `projects/` and in the demo (`apps/helix-demo`).

- **Templates**: always a separate `.html` file via `templateUrl`, also for
  trivial ones (#1116). oxlint fails an inline `template:` outside spec files
  (`@angular-eslint/component-max-inline-declarations`), because ESLint lints
  `**/*.html` only. A file with one component uses `component-name.html`; a
  file with several uses the kebab-case class name without the `Hx`/`Helix`
  prefix (`tabs.ts`: `tab-list.html`, `tab-panel.html`, …). Test hosts in spec
  files keep inline templates.
- **Styles**: a component's own styles go into a file next to it
  (`component-name.scss`, in `helix-app` `.css`) via `styleUrl`
  (Tailwind-utility-only components usually don't need one); short inline
  `styles` are fine. `helix-ui` is the exception, see below.
- **Directories**: one directory per component or component family; the files of
  a component share its kebab-case name (see
  `projects/app/web/` for the reference layout).

## Projects

| Project            | Package                      | Layout and styles                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projects/ui`      | `@gravionlabs/helix-ui`      | `src/lib/<family>/`, shared parts in `src/lib/internal/`; further entry points `chart/`, `testing/`, `validators/`. Styles in `styles/` (see below).                                                                                                                                                                                              |
| `projects/shell`   | `@gravionlabs/helix-shell`   | Obsolete (ADR 0041): aliases, and the old version of the merged parts under `src/lib/`. Library stylesheets: `styles-src.css`, `globals-src.css`; `styles/` holds the utilities `web.css` imports.                                                                                                                                                |
| `projects/zod`     | `@gravionlabs/helix-zod`     | `src/lib/dynamic-form/components/` and `widgets/`, one directory per component or widget, `.scss` next to it.                                                                                                                                                                                                                                     |
| `projects/ag-grid` | `@gravionlabs/helix-ag-grid` | No components: one directory per topic under `src/lib/` (theme, cell styles, formatters, parsers). Library stylesheet: `styles-src.css`.                                                                                                                                                                                                          |
| `projects/app`     | `@gravionlabs/helix-app`     | `src/lib/<topic>/`, never imports `workbench/` (ADR 0036) or `web/` (ADR 0041), lint rule in `.oxlintrc.json`; further entries `workbench/` and `web/`. Stylesheets: `styles/styles.css`, `styles/workbench.css`, `styles/web.css`, `styles/web-globals.css`. The rules of the `/web` components are in the last two, not next to each component. |
| `projects/tauri`   | `@gravionlabs/helix-tauri`   | `src/lib/`, the only library that imports `@tauri-apps/*` (`pnpm lint:no-tauri`); the Rust crate `tauri-plugin-helix` in `projects/tauri/crate` ([HELIX-TAURI.md](HELIX-TAURI.md)).                                                                                                                                                               |
| `projects/code`    | `@gravionlabs/helix-code`    | `src/lib/<topic>/`, `.scss` next to the component; further entry point `git/src/`.                                                                                                                                                                                                                                                                |
| `projects/flow`    | `@gravionlabs/helix-flow`    | `src/lib/flow/` (the component, `.scss` next to it) and `src/lib/layout/` (dagre layout and line routes); the only library that imports `@foblex/flow` ([HELIX-FLOW.md](HELIX-FLOW.md)).                                                                                                                                                          |
| `projects/tokens`  | `@helix/tokens` (private)    | No components: the token data in `src/`, one file per component in `src/components/`.                                                                                                                                                                                                                                                             |
| `projects/lint`    | `@gravionlabs/helix-lint`    | No components and no Angular build: plain `.mjs` files, rules in `rules/`, copied to `dist/lint`; tests in `scripts/tests/` ([LINT.md](LINT.md)).                                                                                                                                                                                                 |

### `helix-ui` styles

Components of `helix-ui` have no `styleUrl`. Each stylesheet is
`projects/ui/styles/<component>.scss`; `scripts/build-ui-css.mjs` compiles them
to `dist/ui/styles.css`. A new stylesheet needs an entry in `TOKEN_COMPONENTS`
of that script (the build fails without it), and an entry in `CORE_COMPONENTS`
when it belongs in `core.css`.

## Live examples

An example that a page of `docs` shows is a standalone component with its own files in
`apps/helix-demo/src/app/embed/examples/<component>/<example>/`, listed in `embed/examples.ts`. A line
`<!-- example: <component>/<example> -->` in the page (invisible on GitHub) becomes, on the docs site, a
frame that runs it (the demo's `embed/?example=` route), followed by its `.ts`, `.html` and `.scss` files.
The frame cuts off what reaches beyond it: an example that opens an overlay gives its height behind the name
(`<!-- example: select/basic 17rem -->`), and `apps/helix-demo/e2e/embed.e2e.ts` checks that it fits.
The site is built with `astro build --force`, so a changed example reaches its page; `pnpm docs:dev`
reads it again when the page itself changes or after a restart with `--force`.

## Control flow

All templates use built-in control flow
(`@if`/`@for`/`@switch`). `*ngIf`/`*ngFor`/`*ngSwitch` are forbidden and
enforced by `@angular-eslint/template/prefer-control-flow` (see
`eslint.config.mjs`).

## Lint and format

- `pnpm lint`: oxlint lints every `.ts` file, type-aware, with the Angular
  class rules (`@angular-eslint/eslint-plugin` as an oxlint JS plugin) and
  helix's own rules (`scripts/lint/oxlint-plugin-helix.mjs`, for example
  `helix/no-decorator-api` against `@Input()`/`@Output()`/… in `helix-ui`,
  `helix-shell`, `helix-zod` and `helix-ag-grid`, #373); ESLint lints the
  templates (`**/*.html`, template and accessibility rules). Config:
  `.oxlintrc.json`, `eslint.config.mjs`. `pnpm lint` builds `dist/ui` first when
  it is missing: the other projects import `@gravionlabs/helix-ui` from there,
  and the type-aware rules need its types. It also type-checks
  `projects/tokens` (`pnpm lint:tokens`).
- `pnpm lint:styles` (part of `pnpm lint`; `pnpm lint:fix` fixes): Stylelint
  lints every `.css` and `.scss` file (`stylelint.config.mjs`,
  `stylelint-config-standard-scss`). The token rule: no hex colors and no
  `rgb()`/`rgba()`/`hsl()`/`hsla()` in component styles, and `font-size` is a
  `var(--…)` or a step of the type scale; use a token (`var(--h-…)`). Only
  files that define tokens or are generated may use raw values, through an
  `overrides` entry that names its reason. Formatting stays with oxfmt.
- `pnpm format` / `pnpm format:check`: oxfmt (`.oxfmtrc.json`).
- oxlint and oxfmt skip plain JavaScript (`.js`, `.mjs`, `.cjs`), so also the
  sources of `projects/lint`.
- A disabled rule, in the config or in an `oxlint-disable-next-line` /
  `eslint-disable-next-line` comment, names its reason.
- `scripts/lint/probe/` holds deliberate violations; `scripts/tests/lint-probe.spec.ts`
  fails when oxlint or ESLint stops reporting one of them (for example after a
  tool update).
