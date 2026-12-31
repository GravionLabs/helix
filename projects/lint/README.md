# @gravionlabs/helix-lint

The lint preset of Helix: a Stylelint config and an ESLint flat config that enforce the UX style guide. Full docs:
[Lint preset](https://github.com/GravionLabs/helix/blob/main/docs/LINT.md).

- `@gravionlabs/helix-lint/stylelint`: the Stylelint config.
- `@gravionlabs/helix-lint/eslint`: the ESLint flat config.
- `@gravionlabs/helix-lint/tauri`: `checkTauriConfig`, the Tauri config check (no peer dependency).
- `@gravionlabs/helix-lint/contrast`: `measureControlContrast`, which runs in a page and returns the controls below 3:1;
  see [Contrast of controls](https://github.com/GravionLabs/helix/blob/main/docs/LINT.md#contrast-of-controls) (no peer
  dependency).

`stylelint`, `eslint` and `@angular-eslint/template-parser` are peer dependencies.

```sh
pnpm add -D @gravionlabs/helix-lint stylelint eslint @angular-eslint/template-parser
```

## Commands

```sh
stylelint "**/*.{css,scss}"
eslint "**/*.html"
```

`helix-lint tauri [file [variant...]]` checks `src-tauri/tauri.conf.json` (CSP, `style-src` and the window size); see
[Tauri config](https://github.com/GravionLabs/helix/blob/main/docs/LINT.md#tauri-config).

## Stylelint

| Rule                                      | Result                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| `color-no-hex`                            | no hex colors                                               |
| `function-disallowed-list`                | no `rgb()`, `rgba()`, `hsl()` or `hsla()`                   |
| `declaration-property-value-allowed-list` | `font-size` only from the type scale, a keyword or a `calc` |
| `selector-disallowed-list`                | no `button`, `input`, `select`, `textarea`, `progress`      |
| `property-disallowed-list`                | no color token of a control, such as a button's border      |

Allowed as `font-size`: `var(--h-font-size-*)`, `inherit`, `initial`, `unset`, `revert`, `smaller`, `larger`, and
`calc()` or `clamp()` over `--h-font-size-*` tokens and unitless numbers. Every other `var()`, component tokens
included, is reported.

A raw control type selector (`button`, `.x button`) is reported; the message names the Helix primitive to use. An app
can remove its local rule for these selectors; a local `selector-disallowed-list` would replace the preset's.

A declaration of a background, border color or text color token of a control (`--h-button-*`, `--h-form-field-*`, …)
is reported: see
[Colors of a control](https://github.com/GravionLabs/helix/blob/main/docs/LINT.md#colors-of-a-control). A local
`property-disallowed-list` would replace the preset's.

The preset sets no `extends` and no formatting rules; add it next to your base config. `helixAllow` writes an
exception as an `overrides` entry. It throws without `files`, `rules` or a `reason`.

```js
// stylelint.config.mjs
import { helixAllow } from "@gravionlabs/helix-lint/stylelint";

export default {
  extends: ["stylelint-config-standard-scss", "@gravionlabs/helix-lint/stylelint"],
  overrides: [
    helixAllow({
      files: ["src/app/legacy/**"],
      rules: ["declaration-property-value-allowed-list"],
      reason: "Off-scale sizes until the legacy screens move to the type scale",
    }),
  ],
};
```

## ESLint

The preset checks the templates (`**/*.html`) with `helix/no-raw-control`, `helix/form-directive`,
`helix/button-look` and `helix/one-primary-button`. `helix/form-directive` reports a `<form>` that holds an `hx-field`
and has no `hxForm`. The two button rules check the button hierarchy of the style guide: see
[Button hierarchy](https://github.com/GravionLabs/helix/blob/main/docs/LINT.md#button-hierarchy). `helix/no-raw-control`:

| Raw element  | Result                                                     |
| ------------ | ---------------------------------------------------------- |
| `<button>`   | needs `hx-button` or `hx-list-row`                         |
| `<input>`    | needs `hx-input`, `hx-checkbox`, `hx-radio` or `hx-switch` |
| `<textarea>` | needs `hx-input`                                           |
| `<select>`   | always reported, use `hx-select`                           |
| `<progress>` | always reported, use `hx-progress-bar`                     |

`<input type="hidden">`, and `<input type="file">` inside `hx-file-upload`, are not reported.

Reported even with a Helix directive: `<input type="number">` (use `hx-input-number`), `date` (`hx-date-picker`), `time`
(`hx-time-picker`) and `range` (`hx-slider`). A `<fieldset>` is reported: use `hx-fieldset`, or `hx-field` with `group`.

`helixAllow` writes an exception. It throws without `files`, `rules` or a `reason`. Put its entries after the preset.

```js
// eslint.config.mjs
import helix, { helixAllow } from "@gravionlabs/helix-lint/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
  helix,
  helixAllow({
    files: ["src/app/legacy/**"],
    rules: ["helix/no-raw-control"],
    reason: "Native file input until the upload screen moves to hx-file-upload",
  }),
);
```

## Adopting the preset in an app

Start with an allowlist phase (ADR 0008, Consequences): add the preset, write one `helixAllow` entry with its reason
for what you do not fix in the same change, let the lint run block in CI, then migrate the files and remove the
entries. A new or stricter rule of a later release is adopted the same way.
