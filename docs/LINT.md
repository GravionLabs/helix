# Helix lint preset (`@gravionlabs/helix-lint`)

The lint preset enforces the part of the [UX rules](styleguide/ux-rules.md) a linter can check: colors and font sizes come from
the tokens, app styles do not select a raw control by its type and do not set the colors of a control, a raw control in a template needs its Helix
directive or component, a form with fields has `hxForm`, and an `hx-button` has the look of its job. It is a Stylelint config and an ESLint flat config, and a command that checks a Tauri config ([ADR 0009](adr/0009-type-scale-spacing-form-field-list-row-and-lint-preset.md)). Helix lints
itself with it.

## Install

```sh
pnpm add -D @gravionlabs/helix-lint stylelint eslint @angular-eslint/template-parser
```

`stylelint` (18), `eslint` (10) and `@angular-eslint/template-parser` (22) are peer dependencies.

The package has no root entry: import one of its subpaths.

| Name                                | What it is                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------- |
| `@gravionlabs/helix-lint/stylelint` | The Stylelint config (default export)                                       |
| `@gravionlabs/helix-lint/eslint`    | The ESLint flat config (default export)                                     |
| `plugin`                            | Named export of `/eslint`: the ESLint plugin with the `helix/*` rules       |
| `helixAllow`                        | Named export of `/stylelint` and of `/eslint`: the allowlist helper of each |
| `helix/no-raw-control`              | Template rule: raw controls                                                 |
| `helix/form-directive`              | Template rule: a form with `hx-field`s has `hxForm`                         |
| `helix/button-look`                 | Template rule: the look of an `hx-button`                                   |
| `helix/one-primary-button`          | Template rule: one filled primary `hx-button` per view or dialog            |
| `@gravionlabs/helix-lint/tauri`     | Named export `checkTauriConfig`: the Tauri config check                     |
| `helix-lint`                        | The bin: `helix-lint tauri` checks a Tauri config                           |
| `@gravionlabs/helix-lint/contrast`  | Named export `measureControlContrast`: the contrast of controls in a page   |

## Commands

```sh
stylelint "**/*.{css,scss}"
eslint "**/*.html"
```

Both commands lint every matching file, so leave build output out: `ignoreFiles` in the Stylelint config, an
`ignores` entry in the ESLint config. The template rules check `.html` files; these commands check inline templates in
`.ts` files only with the [processor of angular-eslint](#inline-templates).

## Stylelint

The preset sets five rules, no `extends` and no formatting rules; add it next to your base config. SCSS needs a base
config that parses it, such as `stylelint-config-standard-scss` (install it separately).

```js
// stylelint.config.mjs
export default {
  extends: ["stylelint-config-standard-scss", "@gravionlabs/helix-lint/stylelint"],
  ignoreFiles: ["dist/**"],
};
```

| Rule                                      | Result                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| `color-no-hex`                            | no hex colors                                               |
| `function-disallowed-list`                | no `rgb()`, `rgba()`, `hsl()` or `hsla()`                   |
| `declaration-property-value-allowed-list` | `font-size` only from the type scale, a keyword or a `calc` |
| `selector-disallowed-list`                | no `button`, `input`, `select`, `textarea`, `progress`      |
| `property-disallowed-list`                | no color token of a control                                 |

Allowed as `font-size`: `var(--h-font-size-*)`, `inherit`, `initial`, `unset`, `revert`, `smaller`, `larger`, and
`calc()` or `clamp()` over `--h-font-size-*` tokens and unitless numbers. Everything else is reported: `px`, `rem` and
`em` values, and every other `var()`, component tokens included. [Theming](THEMING.md) lists the type scale.

`selector-disallowed-list` reports a raw control type anywhere in a selector (`button`, `.x button`,
`input[type='text']`), and its message names the Helix primitive to use. `:host`, element selectors such as
`hx-button`, class selectors and attribute values pass. An app that forbids these selectors in its own config can
remove its local rule after the update: a local value of `selector-disallowed-list` replaces the preset's pattern and
message, so an app that disallows other selectors with it loses this check there. A library that styles the controls it
renders turns the rule off for those files with [`helixAllow`](#allowlist).

### Colors of a control

`property-disallowed-list` reports a declaration of a component token of a control that sets a background, a border
color or a text color (also an icon or focus ring color), in every state: `--h-button-secondary-border-color`,
`--h-checkbox-checked-background`. An app that sets one covers the color of Helix, so a later fix, for example of the
contrast, has no effect there. The controls are the buttons (also split, speed dial, toggle and select buttons), the
fields (text, textarea, number, password, one-time code, chips, auto-complete, date, color, their labels, icons and
groups), the selects and the list box, checkboxes, radios, switches, sliders, knobs, ratings and the
`--h-form-field-*` roles.

Sizes, spaces, radii, fonts and shadows of the same controls pass, such as `--h-button-sm-padding-x`, and so do the
roles of a theme: `--h-primary-*`, `--h-surface-*`, `--h-content-*`, `--h-text-*` and `--h-border-control`.

To fix a finding, remove the declaration and leave the color to Helix, or set the role of the theme. An app that has a
reason, such as a theme of its host, names the files in a [`helixAllow`](#allowlist) entry:

```js
helixAllow({
  files: ["src/host-theme.css"],
  rules: ["property-disallowed-list"],
  reason: "The buttons follow the theme of the host window",
});
```

An app that has its own `property-disallowed-list` replaces the one of the preset, and so loses this check there.

## ESLint

```js
// eslint.config.mjs
import helix from "@gravionlabs/helix-lint/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig({ ignores: ["dist/**"] }, helix);
```

The preset parses `**/*.html` with the Angular template parser and reports `helix/no-raw-control`, `helix/form-directive`,
`helix/button-look` and `helix/one-primary-button` as errors. It adds no other rule; keep your angular-eslint template configs next to it.

### Raw controls

| Raw element  | Result                                                     |
| ------------ | ---------------------------------------------------------- |
| `<button>`   | needs `hx-button` or `hx-list-row`                         |
| `<input>`    | needs `hx-input`, `hx-checkbox`, `hx-radio` or `hx-switch` |
| `<textarea>` | needs `hx-input`                                           |
| `<select>`   | always reported, use `hx-select`                           |
| `<progress>` | always reported, use `hx-progress-bar`                     |

`<input type="hidden">`, and `<input type="file">` inside `hx-file-upload`, are not reported.

These are reported even with a Helix directive such as `hx-input`, as the
[replacement table](styleguide/components.md#which-primitive-replaces-which-raw-element) says. Only a static `type` is
read, not `[type]`.

| Raw element             | Use                                                                       |
| ----------------------- | ------------------------------------------------------------------------- |
| `<input type="number">` | `hx-input-number`                                                         |
| `<input type="date">`   | `hx-date-picker`                                                          |
| `<input type="time">`   | `hx-time-picker`                                                          |
| `<input type="range">`  | `hx-slider`                                                               |
| `<fieldset>`            | `hx-fieldset`, or `hx-field` with `group` for the choices of one question |

### Forms

`helix/form-directive` reports a `<form>` that holds an `hx-field` in the same template and has no `hxForm`
([Validation](styleguide/forms.md#validation)), also with control flow or an `ng-template` between them. It does not
see an `hx-field` inside the template of a child component.

### Button hierarchy

Both rules read an `hx-button` (on a `button` or an `a`) and check the
[job table](styleguide/components.md#button-hierarchy) of the style guide.

`helix/button-look` reports a static look that is no job:

- `variant="text"` or `variant="outlined"` without a `severity`, or with `severity="primary"`;
- a `severity` other than `primary`, `secondary` and `danger`.

`helix/one-primary-button` reports every filled primary button after the first one in one scope:

- A template, each `hx-dialog` and each `ng-template` (also the one of a structural directive such as `*appShown`) are
  scopes of their own.
- Of the branches of `@if`, the cases of `@switch` and the states of `@defer`, the one with the most buttons counts.
- A button in `@for` counts once; `@empty` is the alternative to it.

A bound `[variant]` or `[severity]` (or `{{ }}` in one) is not read: `button-look` does not report it, and
`one-primary-button` does not count that button.

### Inline templates

The processor of angular-eslint hands the inline templates of components to the `**/*.html` rules:

```js
// eslint.config.mjs
import helix from "@gravionlabs/helix-lint/eslint";
import angular from "angular-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig({ files: ["**/*.ts"], extends: [...angular.configs.tsRecommended], processor: angular.processInlineTemplates }, helix);
```

Run it with `eslint "**/*.{ts,html}"`. A `helixAllow` entry names an inline template by the path of its `.ts` file,
such as `src/app/legacy.component.ts/*.html`.

### Own setup

To set a rule up in your own config object, for example for other files than the preset's, register `plugin` as
`helix` and set the template parser:

```js
// eslint.config.mjs
import * as templateParser from "@angular-eslint/template-parser";
import { plugin } from "@gravionlabs/helix-lint/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig({
  files: ["src/app/**/*.html"],
  languageOptions: { parser: templateParser },
  plugins: { helix: plugin },
  rules: { "helix/no-raw-control": "warn" },
});
```

## Allowlist

`helixAllow({ files, rules, reason })` writes every exception. `files` names the files the entry covers, `rules` the
rules it turns off there, and `reason` says why. It throws without one of the three, so an entry without a reason
fails the lint run. Each preset exports its own `helixAllow`.

For Stylelint the entry goes into `overrides`:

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

For ESLint it is a config object; put it after the preset:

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

## Tauri config

`helix-lint tauri` checks the Tauri settings that a Helix app needs: the [content security policy](HELIX-APP.md#tauri-content-security-policy)
and the [window size](HELIX-APP.md#window-size). It runs without `eslint` and `stylelint`, which it does not need.

```sh
helix-lint tauri src-tauri/tauri.conf.json
helix-lint tauri src-tauri/tauri.conf.json src-tauri/tauri.release.conf.json
helix-lint tauri --allow tauri/window-min-size="Popup window, smaller than the shell" src-tauri/tauri.conf.json
```

Without a file it reads `src-tauri/tauri.conf.json`. The rules:

| Rule                    | Reads                                                                   | Result                                                     |
| ----------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| `tauri/csp`             | `app.security.csp`, `app.security.devCsp`                               | each one is set (not `null`, not missing)                  |
| `tauri/style-src`       | `app.security.dangerousDisableAssetCspModification`                     | a list that holds `"style-src"`                            |
| `tauri/window-min-size` | `minWidth` and `minHeight` of the main window (`label` `main`, or none) | at least 720 and 480 (`HX_WINDOW_MIN_WIDTH` and `…HEIGHT`) |

Each file after the first is a variant, merged over the base in the order given, as `tauri build --config` merges
it: objects key by key, arrays and scalars replace, `null` removes a key. A finding names the last file that sets its
key, so a variant that removes the policy is named, and a finding of the base stays on the base file.

`--allow <rule>=<reason>` turns off one rule. The reason is required, not empty, and printed on stdout with the rule, so
the exception shows in the log. Repeat the flag for more rules. An unknown rule or a missing reason is a usage error.

| Exit code | Meaning                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| `0`       | no finding                                                                                 |
| `1`       | findings: one line per finding on stderr, `file: rule: key: message`                       |
| `2`       | usage error, a file that is missing or not valid JSON, an unknown command, a bad `--allow` |

The check is a function too, for a test or a script: `checkTauriConfig(config, { allow })` of
`@gravionlabs/helix-lint/tauri` returns the findings as `{ rule, key, message }`. An app adds the command to its `lint`
script, so CI runs it with the other checks.

## Contrast of controls

`measureControlContrast` of `@gravionlabs/helix-lint/contrast` runs in a page and returns the controls that are not seen
well: their border, or their background when they have no border, is below 3:1 against the surface behind it
([WCAG 2.2, 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). It measures what the page
paints, so a control on another surface, an override of the app and a half transparent color count. It needs no peer
dependency. Text contrast is not its job: run the `color-contrast` rule of axe-core beside it.

```ts
interface ControlContrast {
  failed: { selector: string; color: string; surface: string; ratio: number }[];
  notMeasured: { selector: string; reason: string }[];
}
```

`notMeasured` has not passed: a background picture or gradient has no single color, neither has what lies behind a
control and is no ancestor of it (an image, a video, a canvas, an SVG or a positioned element with a background) or is
drawn in a `::before`, an `::after` or the `::backdrop` of a dialog behind it, and the thumb and track of an `input[type="range"]` are pseudo-elements
that a script cannot read. A surface hides a picture only when it and the layers between are fully opaque.

Hit testing finds what lies behind a control, and it passes over what is inert, lies below a modal dialog, or has
`pointer-events: none !important` in a style attribute or a cascade layer, and over the `::backdrop` of a popover. When
something of that kind is painted and can lie behind the control, the control is not measured, unless an opaque ancestor
surely hides it. A script cannot read where a pseudo-element lies, so one of such an element counts as behind the control
unless a scrolling or clipping box cuts it off.

The surface is read at nine points of the control. An ancestor counts only where it lies behind the control, so a
control that reaches over the edge of its card is compared with what is painted there. A control with different surfaces
at these points, or with no point that can be looked at, is not measured.

What it looks at:

- Buttons, inputs, selects, text areas, links, editable content and the roles of these controls, when they are visible
  and not disabled.
- A field without a border and a background is measured at the box around it, when that box is hardly higher than the
  field.
- A link and a button without a border or a background are text and are left out, as are the rows of menus, lists, tab
  bars and grids (`menuitem`, `option`, `tab`, `treeitem`, `row`, `gridcell`).
- Not the content of shadow roots and frames, and not borders drawn by a shadow or an outline.

It measures the state the page is in. Open a dialog, a menu or a select, or hover a control, before the call to measure
that state, and switch off transitions so the colors are the final ones.

### With Playwright

The function has no imports and uses nothing of its module, so `page.evaluate` takes it as it is:

```ts
import { measureControlContrast } from "@gravionlabs/helix-lint/contrast";
import { expect, test } from "@playwright/test";

test("the controls of the start page are seen", async ({ page }) => {
  await page.goto("/");
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important }" });
  const { failed, notMeasured } = await page.evaluate(measureControlContrast);
  expect(failed).toEqual([]);
  expect(notMeasured).toEqual([]);
});
```

### Without Playwright

A tool that runs a script in the page, such as a WebDriver or the DevTools protocol, sends the text of the function and
reads the value of the call:

```js
import { measureControlContrast } from "@gravionlabs/helix-lint/contrast";

const script = `(${measureControlContrast})()`;
```

### Baseline

An app that cannot fix every finding at once keeps a baseline: for each finding the reason why it stays, and how often
it is found on each screen in each theme. A test fails when there are more findings than listed, and also when there
are fewer, so a fixed finding leaves the file and the baseline only shrinks.

```json
{
  "button.toolbar-toggle": {
    "reason": "An icon that identifies the button; its fill only shows the state",
    "found": { "/start": [1, 1] }
  }
}
```

The two numbers are the light and the dark theme. The key is the last step of the selector without positions and
generated numbers, so it survives a change of the page around the control. The demo of Helix does this for every route:
[`contrast.e2e.ts`](https://github.com/GravionLabs/helix/blob/main/apps/helix-demo/e2e/contrast.e2e.ts) scans, and
[`contrast-baseline.ts`](https://github.com/GravionLabs/helix/blob/main/apps/helix-demo/e2e/contrast-baseline.ts)
compares.

## Adopting the preset in an app

An app adopts the preset, and every new or stricter rule of a later release, through an allowlist phase
([ADR 0008](adr/0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md), Consequences), so a Helix release
does not turn its CI red at once:

1. Add the preset and run both commands.
2. Write one `helixAllow` entry, with its reason, for what you do not fix in the same change.
3. Let the lint run block in CI, so new code follows the rules.
4. Migrate the allowed files and remove their entries.

An app that already uses the preset gets new errors from `helix/button-look` and `helix/one-primary-button` with the
update. It takes the same phase: one `helixAllow` entry, with its reason, for the files it does not fix in the update,
removed as they move to the [job table](styleguide/components.md#button-hierarchy).

The same goes for `property-disallowed-list` ([Colors of a control](#colors-of-a-control)): an update can report new
findings in the styles of an app. An entry for it turns the whole rule off for its files.

The same goes for `helix/form-directive`, and for the input types and the `<fieldset>` that `helix/no-raw-control`
[also reports](#raw-controls) now. An entry for `helix/no-raw-control` turns the whole rule off for its files, so name
only those files.
