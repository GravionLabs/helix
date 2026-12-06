# Helix – Roadmap

Angular 22 UI ecosystem: vanilla components (`@gravionlabs/helix-ui`), an application shell for web and desktop
apps, code and Git views, Zod forms, AG Grid helpers and a lint preset, all on the Helix design tokens. Every package
is released together with one version that follows Angular's major (`22.x`); the current version and what changed
per release are in the notes of the [GitHub Releases](https://github.com/GravionLabs/helix/releases). The decisions
behind each package are in the [ADR index](adr/README.md).

## Released

What the published packages contain:

| Package                      | Source             | What it is                                                                                       | Docs                                                                                        | Issues and ADRs                                                 |
| ---------------------------- | ------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `@gravionlabs/helix-ui`      | `projects/ui`      | Vanilla components on the Helix tokens, `tokens.css`, `provideHxTheme`, the UX style guide       | [HELIX-UI](HELIX-UI.md)                                                                     | #523, #872, #1205; ADRs 0001, 0002, 0004, 0006, 0008–0013, 0015 |
| `@gravionlabs/helix-shell`   | `projects/shell`   | App shell (inset layout, nav rail, topbar, status bar), auth and landing pages, layout store     | [HELIX-SHELL](HELIX-SHELL.md)                                                               | #1030; ADR 0003                                                 |
| `@gravionlabs/helix-app`     | `projects/app`     | Application shell for Tauri apps on desktop and mobile, update flow, settings view               | [HELIX-APP](HELIX-APP.md)                                                                   | #1072, #1111, #1165, #1275; ADRs 0005, 0014                     |
| `@gravionlabs/helix-tauri`   | `projects/tauri`   | Tauri bindings for helix-app (platform, app version, updater) and the crate `tauri-plugin-helix` | [HELIX-TAURI](HELIX-TAURI.md)                                                               |
| `@gravionlabs/helix-code`    | `projects/code`    | CodeMirror 6 editor host with the Helix theme, diff view, review, conflicts, commit graph        | [HELIX-CODE](HELIX-CODE.md)                                                                 | #1133–#1137; ADR 0007                                           |
| `@gravionlabs/helix-zod`     | `projects/zod`     | Zod v4 validator bridge for reactive forms and dynamic forms from Zod schemas                    | [package README](https://github.com/GravionLabs/helix/blob/main/projects/zod/README.md)     | #199                                                            |
| `@gravionlabs/helix-ag-grid` | `projects/ag-grid` | AG Grid theme on the Helix tokens, formatters and cell helpers, the choice for large grids       | [package README](https://github.com/GravionLabs/helix/blob/main/projects/ag-grid/README.md) | #170                                                            |
| `@gravionlabs/helix-lint`    | `projects/lint`    | ESLint and Stylelint preset that keeps apps on the Helix tokens and components                   | [LINT](LINT.md)                                                                             | #1206; ADR 0009                                                 |

Not published, part of the workspace:

| Part            | Source                  | What it is                                                                                           | Issues |
| --------------- | ----------------------- | ---------------------------------------------------------------------------------------------------- | ------ |
| `@helix/tokens` | `projects/tokens`       | Token data (private), resolved to `tokens.css` of helix-ui                                           | #583   |
| UX style guide  | `docs/styleguide`       | The base guide that app guides extend, shipped in helix-ui as `styleguide/`                          | #1205  |
| Demo app        | `apps/helix-demo`       | Showcase of the component packages, grouped by sub-module                                            | #951   |
| Docs site       | `apps/site`             | This site (VitePress on the Helix tokens), deployed to GitHub Pages                                  | #451   |
| Design System   | `scripts/design-system` | Tokens, brand book and component previews for Claude Design ([guide](CONTRIBUTING-design-system.md)) | #522   |

Publishing runs in [`.github/workflows/ci.yml`](https://github.com/GravionLabs/helix/blob/main/.github/workflows/ci.yml)
on every push to `main` (a release), to the public npm registry under the `@gravionlabs` scope; see
[RELEASING](RELEASING.md).

## Merged, ships with the next release

Merged into `release/next`, not in a published package yet:

- #1242 – Carriers for the base rules the UX style guide cannot state yet (helix-ui, helix-app): platform
  shortcuts, font family, measure, target size and scrollbar tokens, more `hx-field` controls, dialog footers and the
  close guard, errors after the first submit, the minimum window width; ADRs 0017–0023 and 0025–0033.
- #1304 – SVG icons in ToggleButton and SelectButton; ADR 0016.

## In work

- #1352 – Documentation and Design System match the rebuilt Helix: docs that say what Helix is today (#1353), guides
  for adopting Helix (#1361), a complete component reference (#1367), a Design System that covers the whole look
  (#1370).
- #1311 – Apps build icon controls and component tests from Helix alone. The icon controls are merged (#1304); #1226,
  component test harnesses in `@gravionlabs/helix-ui/testing` ([ADR 0024](adr/0024-component-test-harnesses-in-helix-ui-testing.md)),
  is in work: the harnesses exist; #1320 publishes the entry point, #1319 moves the demo spec and the app guide onto it.
- #1312 – Every rule of the UX style guide has a Helix carrier: the carriers of #1242 are merged and ship with the next
  release.
- #1274 – Settings look and work the same in every GravionLabs desktop app: the settings view of helix-app is
  released (#1275); the adoption in the desktop apps follows in their repositories.
- #1132 – helix-code: the package is released; the adoption in nixe and poimen follows in those repositories.
- #1290 – Delivery: CI, releases and dependencies; the workflows follow GravionLabs/ci at `@v1` (#1291).

## Planned

- #895 – Future extensions: requests that do not belong to a topic epic yet land here.

## History

- **PrimeNG fork (2026-07 to 2026-10).** The components started as a vendored fork of
  [PrimeNG](https://github.com/primefaces/primeng) 21.1.9 (`@gravionlabs/helix-core`, epics #201, #421), the shell
  was scaffolded from [sakai-ng](https://github.com/primefaces/sakai-ng). The workspace moved to Angular 22 with
  signals first (#233, #297) and the fork was cleaned up and renamed into the `@gravionlabs/helix-*` packages (#358).
- **Visual identity (2026-10).** [ADR 0001](adr/0001-styling-foundation.md) chose Helix's own tokens and a vanilla
  library as the target (#519).
- **helix-ui and the end of helix-core (2026-10).** `@gravionlabs/helix-ui` replaced the fork (#523), every consumer
  moved to it (#583, #584) and helix-core left the workspace (#585,
  [ADR 0002](adr/0002-retire-helix-core.md)).
- **Inset shell (2026-11).** The shell got the inset layout and refined themes (#1030, migration notes in
  [MIGRATION-inset-shell](MIGRATION-inset-shell.md)).
- **Desktop, code and lint (2026-11).** helix-app (#1072), helix-code (#1133–#1137) and the lint preset (#1206) joined
  the release, together with the base UX style guide (#1205).

## Architecture

```
helix/
├── projects/
│   ├── ui/                    # @gravionlabs/helix-ui — vanilla components on the Helix tokens
│   ├── tokens/                # token data (private; resolved to tokens.css)
│   ├── shell/                 # @gravionlabs/helix-shell — app shell, auth/landing pages, layout store
│   ├── app/                   # @gravionlabs/helix-app — shell for Tauri desktop and mobile apps
│   ├── code/                  # @gravionlabs/helix-code — CodeMirror 6 editor, diff and Git views
│   ├── zod/                   # @gravionlabs/helix-zod — Zod v4 dynamic forms
│   ├── ag-grid/               # @gravionlabs/helix-ag-grid — AG Grid helpers
│   └── lint/                  # @gravionlabs/helix-lint — ESLint and Stylelint preset
├── apps/
│   ├── helix-demo/            # Showcase app
│   └── site/                  # Docs site (VitePress)
├── scripts/                   # Build, token export, Design System and publish scripts
└── docs/
    ├── adr/                   # Architecture decision records
    ├── components/            # One page per component
    ├── styleguide/            # UX style guide, shipped in helix-ui
    └── migrations/            # Migration notes
```
