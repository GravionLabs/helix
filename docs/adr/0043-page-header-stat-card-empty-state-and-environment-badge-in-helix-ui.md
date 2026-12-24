# ADR 0043: page header, stat card, empty state and environment badge in helix-ui

- Status: Proposed
- Date: 2026-12-24
- Issues: #1734

## Context

[ADR 0041](0041-helix-app-takes-over-helix-shell.md) moves the page header, the stat card, the empty state and the
environment badge from `helix-shell` to `helix-ui`, with the prefix `Hx`, the old selectors until `helix-shell` is gone,
and no need for Tailwind or PrimeIcons. It leaves open how they are styled and where they differ from the shell, whose
parts use Tailwind classes and fixed colours.

## Decision

- `helix-ui` exports `HxPageHeader`, `HxStatCard`, `HxEmptyState` and `HxEnvironmentBadge` with the inputs, content
  slots and heading levels of the shell. `helixPageActions` works as a slot beside `hxPageActions`.
- Their styles are plain CSS on tokens in `styles.css`. None of them is in `core.css`.
- The environment badge is an `hx-tag`, so it follows the theme's colours, also in dark. Its `warn` text mixes in the
  text colour to reach 4.5:1; `hx-tag` itself does not change.
- The rising and falling trend of the stat card use the success and danger tag colours.
- The page header reads `--helix-layout-gap`, which `HxTheme` sets per density. It is the only `--helix-*` variable a
  stylesheet of `helix-ui` reads.

## Consequences

- An app gets the four parts without the web layout.
- The badge and the trend can look different from the shell, which keeps its own parts unchanged for now.
- A component that imports the class of the shell and the `Hx` class and uses the `helix-` tag does not compile
  (NG8023). It imports one of the two.

## Alternatives

- **Keep the fixed light pills of the shell badge.** Closer to the old look. Rejected: they ignore the theme in dark.
- **Change the `warn` colours of `hx-tag`.** It would fix the contrast everywhere. Rejected here: it changes a
  component that is not part of this issue.
