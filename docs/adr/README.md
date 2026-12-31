# Architecture decision records

One file per decision, numbered in the order they were taken, in the style of
[GravionLabs/ariadne](https://github.com/GravionLabs/ariadne/tree/main/docs/adr). A record is
`accepted`, `superseded by ADR NNNN` or `deprecated`; it is not edited after acceptance except for
that status line and links to later records.

| ADR                                                                                 | Title                                                                                    | Status   |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------- |
| [0001](0001-styling-foundation.md)                                                  | Styling foundation: Helix tokens on the vendored fork now, a vanilla library replaces it | accepted |
| [0002](0002-retire-helix-core.md)                                                   | Retire helix-core: helix-ui is the only component library                                | accepted |
| [0003](0003-configurable-topbar-actions.md)                                         | Configurable topbar actions                                                              | accepted |
| [0004](0004-surface-roles-dark-elevation-density-and-named-theme-presets.md)        | Surface roles, dark elevation, density and named theme presets                           | accepted |
| [0005](0005-helix-desktop-package.md)                                               | helix-desktop package, entry points and view contract                                    | proposed |
| [0006](0006-key-cap-component-and-tooltip-shortcut.md)                              | Key-cap component and a shortcut in the tooltip                                          | proposed |
| [0007](0007-helix-code-package.md)                                                  | helix-code package, entry points and CodeMirror dependency                               | proposed |
| [0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md)            | UX style guide: a Helix base guide that app guides extend                                | accepted |
| [0009](0009-type-scale-spacing-form-field-list-row-and-lint-preset.md)              | Type scale, spacing, form field, list row and lint preset                                | accepted |
| [0010](0010-component-tokens-reference-the-type-and-spacing-steps.md)               | Component tokens reference the type and spacing steps                                    | proposed |
| [0011](0011-hx-field-wiring-context-and-error-visibility.md)                        | How `hx-field` wires a control and when it shows the error                               | proposed |
| [0012](0012-list-row-roles-tab-stop-and-selected-state.md)                          | Roles, tab stop and selected state of `hx-list`                                          | proposed |
| [0013](0013-size-classes-for-hx-dialog.md)                                          | Size classes for `hx-dialog`                                                             | accepted |
| [0014](0014-settings-view-in-helix-desktop.md)                                      | Settings view in helix-desktop                                                           | proposed |
| [0015](0015-color-mode-in-hxtheme.md)                                               | Color mode in HxTheme                                                                    | proposed |
| [0016](0016-svg-icons-in-toggle-and-select-buttons.md)                              | SVG icons in toggle and select buttons                                                   | proposed |
| [0017](0017-platform-shortcuts-in-helix-ui.md)                                      | Platform shortcuts in helix-ui                                                           | proposed |
| [0018](0018-font-family-tokens.md)                                                  | Font family tokens in helix-ui                                                           | proposed |
| [0019](0019-hx-field-single-input-composite-controls.md)                            | Single-input composite controls in `hx-field`                                            | proposed |
| [0020](0020-second-action-on-a-list-row.md)                                         | A second action on a list row                                                            | proposed |
| [0021](0021-shortcut-on-a-menu-item.md)                                             | A shortcut on a menu item                                                                | proposed |
| [0022](0022-close-guard-of-hx-dialog.md)                                            | Close guard of `hx-dialog`                                                               | proposed |
| [0023](0023-minimum-window-size-of-a-desktop-app.md)                                | Minimum window size of a desktop app                                                     | proposed |
| [0024](0024-component-test-harnesses-in-helix-ui-testing.md)                        | Component test harnesses in `@gravionlabs/helix-ui/testing`                              | proposed |
| [0025](0025-measure-token-for-running-text.md)                                      | A measure token for the line length of running text                                      | proposed |
| [0026](0026-minimum-target-size-token.md)                                           | A token for the minimum interactive target size                                          | proposed |
| [0027](0027-footer-and-size-for-service-dialogs.md)                                 | Footer and size for dialogs of `HxDialogService`                                         | proposed |
| [0028](0028-scrollbar-tokens-for-desktop-apps.md)                                   | Scrollbar tokens for desktop apps                                                        | proposed |
| [0029](0029-start-group-in-the-dialog-footer.md)                                    | Start group in the dialog footer                                                         | proposed |
| [0030](0030-hx-field-popup-list-composite-controls.md)                              | Popup-list composite controls in `hx-field`                                              | proposed |
| [0031](0031-hx-field-group-mode.md)                                                 | Group mode of `hx-field`                                                                 | proposed |
| [0032](0032-hx-field-input-group.md)                                                | `hx-field` wires the input of an input group                                             | proposed |
| [0033](0033-hx-form-errors-after-the-first-submit.md)                               | Errors after the first submit with `form[hxForm]`                                        | proposed |
| [0038](0038-grouped-list-for-the-phone-in-helix-app.md)                             | Grouped list for the phone in helix-app                                                  | accepted |
| [0039](0039-palette-button-in-helix-app.md)                                         | Palette button in helix-app                                                              | proposed |
| [0040](0040-locale-and-time-zone-of-the-ag-grid-formatters.md)                      | Locale and time zone of the helix-ag-grid formatters                                     | proposed |
| [0041](0041-helix-app-takes-over-helix-shell.md)                                    | helix-app takes over helix-shell                                                         | accepted |
| [0042](0042-helix-flow-package.md)                                                  | helix-flow package and its graph dependencies                                            | proposed |
| [0043](0043-page-header-stat-card-empty-state-and-environment-badge-in-helix-ui.md) | page header, stat card, empty state and environment badge in helix-ui                    | proposed |
| [0044](0044-what-the-web-layout-remembers-and-what-it-takes-over.md)                | What the web layout remembers and what it takes over                                     | proposed |
| [0045](0045-how-helix-shell-forwards.md)                                            | How helix-shell forwards to its successors                                               | proposed |
| [0046](0046-helix-flow-chooses-lines.md)                                            | What helix-flow tells about lines and what is chosen                                     | proposed |
| [0047](0047-hx-chips-input.md)                                                      | `hx-chips-input`, a field for a list of short texts                                      | proposed |
| [0048](0048-contrast-of-the-outlined-button-border.md)                              | Contrast of the outlined button border                                                   | proposed |
| [0049](0049-hx-field-inherited-value.md)                                            | Inherited value of `hx-field`                                                            | proposed |
| [0050](0050-helix-flow-kinds-and-main-way.md)                                       | helix-flow tells the kind of a node and the main way                                     | proposed |
| [0051](0051-release-notes-in-helix-app.md)                                          | Release notes in helix-app                                                               | proposed |
| [0052](0052-release-notes-command-in-tauri-plugin-helix.md)                         | Release notes command in tauri-plugin-helix                                              | proposed |
| [0053](0053-contrast-of-the-borders-of-controls.md)                                 | Contrast of the borders of controls                                                      | proposed |
| [0054](0054-chosen-disabled-and-outlined-controls.md)                               | The look of chosen, disabled and outlined controls                                       | proposed |

Template:

```markdown
# ADR NNNN: <title>

- Status: proposed | accepted | superseded by ADR NNNN
- Date: YYYY-MM-DD
- Issues: #NNN

## Context
## Options
## Decision
## Consequences
```

## Rule

A pull request that changes `projects/*/src/**` or `apps/*/src/**`, or that closes an issue labelled
`needs-decision`, must add or change a record in `docs/adr/`. A new record needs a `Status:` line and an unused
number. The `PR checks` job (GravionLabs/ci `pr-checks.yml`) enforces it from `governance` in
`.agents/config.json`; the label `skip-adr` skips the check.
