# ADR 0015: Color mode in HxTheme

- Status: proposed
- Date: 2026-11-29
- Issues: #1277, #1275
- Builds on: [ADR 0004](0004-surface-roles-dark-elevation-density-and-named-theme-presets.md)

## Context

`HxTheme` knew only dark on or off. It read `prefers-color-scheme` once, at start-up. Apps that follow the system
wrote their own watchers, and some keep their own `system` value. The Appearance page of the settings view
(ADR 0014) offers Light, Dark and System.

## Options

- A color mode `light | dark | system` in `HxTheme`, with `dark()` derived from it.
- A separate `followSystem` flag next to `dark`. Two values that can contradict each other.
- A watcher in each app, as today.

## Decision

- `HxTheme` holds `mode` (`HxColorMode`); `dark()` is derived from it and, in `system`, from the media query and its
  change event.
- `system` is the default when neither the remembered state nor the options say otherwise.
- `setDark()` and `toggleDark()` set a fixed mode.
- The remembered state stores `mode` instead of `dark`. A state with `dark` only is read as `dark` or `light`.

## Consequences

- Apps can drop their `prefers-color-scheme` watchers.
- An app without a stored choice and without the `dark` option now follows a later change of the system setting.
- An app that reads `dark` from the remembered state itself, or an older helix-ui reading a newer state, no longer
  finds it.
- A state remembered earlier always has `dark`, so those users stay on a fixed mode until they choose `system`.
