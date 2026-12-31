# Theming

Helix components are styled by **design tokens**: values declared once, in three layers, and turned into `--h-*`
CSS custom properties by a build step. A component reads only those variables, so changing a token, or the
primary colour at runtime, changes every component that refers to it, with no styling engine in the browser.

| Layer        | What                                                                                                             | Example                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `primitive`  | Palettes and radii                                                                                               | `{indigo.600}`, `{border.radius.md}`             |
| `semantic`   | The choices shared by every component: `primary`, `surface`, `text`, `formField`, `focusRing`, per colour scheme | `primary.color: '{primary.600}'`                 |
| `components` | Per-component tokens, referencing the layers above                                                               | `button.root.paddingX: '{form.field.padding.x}'` |

A token value is a CSS value or a `{reference}` to another token; a reference becomes `var(--h-…)`.

## Where the tokens live

The tokens are plain data in `projects/tokens`: `primitive.ts`, `semantic.ts`
(with `colorScheme.light` and `colorScheme.dark`) and one file per component under `components/`. The resolver
`scripts/tokens/resolve.mjs` turns that data into CSS and JSON. Nothing needs to
be built first, and nothing runs in the browser.

To change a token, edit its value in the file of its layer (the README of the project says how, and what the naming
rules are), then rebuild what reads the tokens: `pnpm build:lib:css:ui` for helix-ui, `pnpm tokens:site` for the
documentation site.

## The Helix look

The tokens are Aura's, adapted by Helix (decided in [ADR 0001](adr/0001-styling-foundation.md)):

- **Neutrals:** one grey scale for both colour schemes (`surface.0…950`): the surfaces and greys of the stock
  VitePress theme, so the demo, the docs and the other Gravion Labs sites look alike. Components do not read the
  steps but the [surface roles](#surface-roles); text in dark mode is `#dfdfd6`.
- **Primary:** indigo: `primary.600` on light backgrounds, `primary.400` on dark ones.
- **Muted hues:** the primary and severity scales (indigo, red, green, sky, orange, purple, …) are
  Tailwind's with 45 % less chroma in OKLCH, same lightness (`palettes.ts`, generated from `tailwind.ts` by
  `pnpm palettes:generate [factor]`). Contrast ratios are those of Aura; the colours are quieter.
- **Text:** `surface.600` (`#3c3c43`) with the muted step `surface.500` (`#67676c`, 5.6:1 on white); in dark
  mode `#dfdfd6` and the muted step `surface.400` (`#98989f`). See the [theme audit](migrations/theme-audit.md).
- **Radius:** Aura's 6 px (`border.radius.md`), for panels and cards alike.
- **Type:** Inter for text and headings (one family; headings are weight 700 with −0.02em tracking) and the
  system monospace for code: the [font family tokens](#font-families). The font file is the application's: the
  demo loads it from `@fontsource-variable/inter` (self-hosted, no font CDN).

## Surface roles

Nine roles per colour scheme in `projects/tokens/src/semantic.ts` are the only source of the surfaces
([ADR 0004](adr/0004-surface-roles-dark-elevation-density-and-named-theme-presets.md),
[ADR 0053](adr/0053-contrast-of-the-borders-of-controls.md)). Components and the shell
read the roles, not the scale steps:

| Role (`--h-*`)            | Used for                                                     | Light                               | Dark                                |
| ------------------------- | ------------------------------------------------------------ | ----------------------------------- | ----------------------------------- |
| `surface-frame`           | ground behind the shell, sidebar of the docs site            | `surface.50`                        | `surface.950`                       |
| `surface-panel`           | content panel, nav rail, page                                | `surface.0`                         | `surface.900`                       |
| `surface-card`            | cards, table head, code                                      | `surface.0`                         | `surface.800`                       |
| `surface-overlay`         | dialog, popover, menu                                        | `surface.0`                         | `surface.800`                       |
| `surface-hover`           | hovered row, menu item, rail link                            | `surface.100`                       | `surface.700`                       |
| `border-panel`            | hairline around panels and cards, `--h-content-border-color` | `surface.200`                       | `surface.700`                       |
| `border-divider`          | lines inside a panel (table rows, dividers)                  | `surface.100`                       | `surface.700`                       |
| `border-control`          | border and track of a control                                | `surface.400` 30 % in `surface.500` | `surface.400` 60 % in `surface.500` |
| `border-control-hover`    | the same, hovered                                            | `surface.500`                       | `surface.400`                       |
| `border-control-disabled` | border of a disabled control                                 | `surface.300`                       | `surface.600`                       |

In dark mode `surface-hover` is `surface.700`: one step lighter than a card or an overlay (`surface.800`) and two
steps lighter than the panel (`surface.900`), so a hovered row, menu item or option shows a step on every host. It
is the same colour as the hairline, the dividers and the other `surface.700` parts (progress bars, ...), so a divider
or such a part inside a hovered row merges with it (a known trade-off, a
possible follow-up). The hard-coded 800 hovers not yet routed through `surface.hover` (text and outlined buttons,
input number button, filled form field, toast and message close buttons) are the same follow-up. Text keeps
4.5:1 on it. In light mode it is `surface.100` on the white panel, card and overlay.

In dark mode each level is one scale step lighter than what it sits on, with a hairline; an overlay is told apart
from a card by its hairline and a 40 % black shadow, not by a fourth step. Cards have a 1 px `border-panel`
hairline, the panel radius (`border.radius.md`, 6 px) and no shadow in light mode. Text and muted text keep at
least 4.5:1 on every surface (`scripts/tests/surface-roles.spec.ts`). The shell variables `--helix-surface-chrome`
(frame), `--helix-surface-ground` (panel), `--helix-surface-card`, `--helix-surface-overlay`,
`--helix-surface-hover`, `--helix-border` and the old `--surface-*` names are aliases of the roles, so an app that
overrides them keeps working. The documentation site binds its `--vp-c-bg*`, `--vp-c-divider` and `--vp-c-gutter`
to the same roles.

`border-control` is what makes a control recognizable: the border of the form fields
(`--h-form-field-border-color`, hovered `--h-form-field-hover-border-color`), the track of a switch that is off, the
empty track and the handle of a slider, the group of toggle and select buttons and the border of a filled `secondary`
button. It follows the surface scale and has at least 3:1 on `panel`, `card` and `overlay` in both schemes
(`scripts/tests/control-contrast.spec.ts`). A disabled control is exempt and has the quiet `border-control-disabled`.
The chosen option of a toggle or select button is filled with `--h-primary-color`. The invalid border of a field is `red.600` in light and `red.300` in
dark. The filled buttons of a severity carry white text at 4.5:1 in light: `info`, `success` and `warn` start at
step `700`, `help` and `danger` at step `600`; hovered and pressed are one and two steps darker.

## Type scale and spacing

Two scales in the semantic layer (`projects/tokens/src/semantic.ts`), decided in
[ADR 0009](adr/0009-type-scale-spacing-form-field-list-row-and-lint-preset.md). They are the same in light and dark.

**Use a token, never a px size**: `font-size: var(--h-font-size-sm)`, `gap: var(--h-space-2)`.

| Type token (`--h-*`) | Value    | Comfortable (14 px root) | Compact (13 px root) |
| -------------------- | -------- | ------------------------ | -------------------- |
| `font-size-xs`       | 0.75rem  | 10.5 px                  | 9.75 px              |
| `font-size-sm`       | 0.875rem | 12.25 px                 | 11.375 px            |
| `font-size-md`       | 1rem     | 14 px                    | 13 px                |
| `font-size-lg`       | 1.125rem | 15.75 px                 | 14.625 px            |
| `font-size-xl`       | 1.25rem  | 17.5 px                  | 16.25 px             |
| `font-size-2xl`      | 1.5rem   | 21 px                    | 19.5 px              |
| `font-size-3xl`      | 2rem     | 28 px                    | 26 px                |

| Spacing token (`--h-*`) | Value   | Comfortable (14 px root) | Compact (13 px root) |
| ----------------------- | ------- | ------------------------ | -------------------- |
| `space-1`               | 0.25rem | 3.5 px                   | 3.25 px              |
| `space-2`               | 0.5rem  | 7 px                     | 6.5 px               |
| `space-3`               | 0.75rem | 10.5 px                  | 9.75 px              |
| `space-4`               | 1rem    | 14 px                    | 13 px                |
| `space-5`               | 1.25rem | 17.5 px                  | 16.25 px             |
| `space-6`               | 1.5rem  | 21 px                    | 19.5 px              |
| `space-7`               | 1.75rem | 24.5 px                  | 22.75 px             |
| `space-8`               | 2rem    | 28 px                    | 26 px                |

[Density](#density) needs no token of its own: both scales are in `rem`, so `compact` scales them with the 13 px
root. The px columns assume the root sizes of `globals.css` and the density; with another root they follow it.

A component token whose font size, padding, gap or indent equals a step references it (`'{fontSize.sm}'`,
`'{space.2}'`), so overriding a step changes those components too. Values between the steps and shorthands of
several lengths are written out, as are widths, heights and icon sizes, which are dimensions rather than spacing.

## Line length

One token in the semantic layer, decided in [ADR 0025](adr/0025-measure-token-for-running-text.md). `tokens.css` of
helix-ui declares it; it is the same in light and dark.

| Token (`--h-*`) | Used for     | Value |
| --------------- | ------------ | ----- |
| `measure-text`  | running text | 80ch  |

Running text (a paragraph, a description) takes the class `.hx-measure` of `styles.css` and `core.css`, or
`max-inline-size: var(--h-measure-text)`. `ch` follows the font of the element, so the limit stays 80 characters at
every font size and density. The text of `hx-message` and the section description of `hx-settings-view` use it.
Tables, code views and data grids are not limited.

## Target size

One token in the semantic layer, decided in [ADR 0026](adr/0026-minimum-target-size-token.md). `tokens.css` of
helix-ui declares it; it is the same in light and dark.

| Token (`--h-*`)   | Used for                                           | Value |
| ----------------- | -------------------------------------------------- | ----- |
| `target-size-min` | smallest height and width of an interactive target | 24px  |

`hx-button` is at least that high in every size, and that wide with `iconOnly`; `[hx-list-row]` is at least that high.
The value is in px, so the [density](#density) does not shrink it. `workbench.css` of helix-app sets it to 44px
inside `hx-mobile-shell`, its drawer and `hx-bottom-bar`. An element the app draws as a target takes
`min-block-size: var(--h-target-size-min)` and `min-inline-size: var(--h-target-size-min)`.

## Scrollbars

Three tokens in the semantic layer, decided in [ADR 0028](adr/0028-scrollbar-tokens-for-desktop-apps.md). `tokens.css`
of helix-ui declares them; `workbench.css` of helix-app applies them. A web app on helix-ui alone keeps the
scrollbars of the browser.

| Token (`--h-*`)         | Used for                    | Light         | Dark          |
| ----------------------- | --------------------------- | ------------- | ------------- |
| `scrollbar-width`       | `scrollbar-width` (keyword) | `thin`        | `thin`        |
| `scrollbar-thumb-color` | the thumb                   | `surface.400` | `surface.500` |
| `scrollbar-track-color` | the track                   | `surface.50`  | `surface.900` |

Where the web view supports `scrollbar-color` (WebView2), the stylesheet sets `scrollbar-width` and `scrollbar-color`.
WebKitGTK and WKWebView without it get `::-webkit-scrollbar` rules: the colors are the same tokens, the width is
`--h-space-2`, so `scrollbar-width` changes nothing there. Override the tokens on `:root`.

## Font families

Two tokens in the semantic layer, decided in [ADR 0018](adr/0018-font-family-tokens.md). `tokens.css` of helix-ui
declares them, so an app without `helix-app/web` has them too. They are the same in light and dark.

| Token (`--h-*`)    | Used for | Value                                                             |
| ------------------ | -------- | ----------------------------------------------------------------- |
| `font-family-sans` | UI text  | `"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif` |
| `font-family-mono` | code     | `ui-monospace, "SF Mono", menlo, monaco, consolas, monospace`     |

No Helix package brings the font file of Inter (`@fontsource-variable/inter`); without it the stack falls back to the system font.

- The `web-globals.css` and the `styles.css` of helix-app give the `body` the sans family. In
  helix-app the font chosen in the settings (`--hx-font-family`) wins over it.
- `web.css` keeps `--helix-font-sans`, `--helix-font-display` (an alias of `--helix-font-sans`, so an application
  can give headings another face) and `--helix-font-mono` as aliases of the tokens.

## In an application

Load the tokens and the component styles of helix-ui, and the font:

```json
// angular.json → projects.<app>.architect.build.options.styles
[
  "node_modules/@fontsource-variable/inter/index.css",
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/styles.css",
  "node_modules/@gravionlabs/helix-app/styles.css",
  "node_modules/@gravionlabs/helix-app/web.css",
  "node_modules/@gravionlabs/helix-app/web-globals.css"
]
```

`web-globals.css` is opt-in (the Helix page look, see below); leave it out to keep your own `html` and `body`. With
`core.css` instead of `styles.css` (see "Component styles only"), the list is:
`tokens.css`, `core.css`, then the styles of the web layout.

`tokens.css` defines every token the helix-ui components read, light on `:root,:host` and dark under `.app-dark`.
`styles.css` is the component CSS, in the cascade layer `components`, so your own CSS and Tailwind's utilities
win over it without specificity fights.

`web.css` sets no rules on `html` and `body`. They are in the opt-in `@gravionlabs/helix-app/web-globals.css` (14 px
root font size, body font, colour and background); add it after `web.css` for the Helix page look, leave it out to keep
the `rem` and the `body` of your own application.

### Component styles only

An app that does not use `helix-app/web` and only needs everyday components can load `core.css` instead of
`styles.css`. Raw sizes (1 kB = 1000 bytes), measured after `pnpm build:lib`:

| File                               | Raw size |                                                         |
| ---------------------------------- | -------- | ------------------------------------------------------- |
| `@gravionlabs/helix-ui/styles.css` | 300.0 kB | all 66 stylesheets                                      |
| `@gravionlabs/helix-ui/core.css`   | 145.2 kB | 40 stylesheets, same `components` layer and layer order |
| `@gravionlabs/helix-ui/tokens.css` | 139.1 kB | tokens of all components; load it with either           |
| `@gravionlabs/helix-app/web.css`   | 49 kB    | web layout and Tailwind utilities                       |
| `primeicons/primeicons.css`        | 19.0 kB  | icon font classes (`pi pi-*`)                           |

```json
[
  "node_modules/@fontsource-variable/inter/index.css",
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/core.css"
]
```

Which components are in `core.css` and which are not: [HELIX-UI](HELIX-UI.md#component-only-css).

Provide the theme service to switch colours while the app runs ([details](HELIX-UI.md#theming)):

```ts
// app.config.ts
import { provideHxTheme } from '@gravionlabs/helix-ui';

export const appConfig: ApplicationConfig = {
  providers: [provideHxTheme({ storageKey: 'my-app-theme' })],
};
```

## Dark mode

Tokens of `colorScheme.dark` are emitted under the dark selector: the class `app-dark` on `<html>`. `HxTheme`
sets it from its [color mode](#color-mode); the top-bar button of `helix-app/web` goes through it,
with a view transition when `viewTransition` is on.
An attribute (`[data-theme="dark"]`) works too: pass it as `darkSelector` to `provideHxTheme`, and build the tokens
with it (`pnpm tokens:export --dark='[data-theme="dark"]'`).

Who matches what:

| Piece                                                                      | Dark when                                                                             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `helix-ui` `tokens.css`                                                    | `.app-dark`, fixed when the file is built (the published file keys on the class only) |
| `helix-app` `web.css` (the `dark:` variant and the dark surface overrides) | `[class*="app-dark"]` or `[data-theme="dark"]`                                        |
| `HxTheme`                                                                  | writes `darkSelector` (class or attribute) to `<html>` unless `manageDark` is `false` |

So the web layout follows either marker, but the published helix-ui tokens follow the class only: an app that marks dark
mode with `data-theme` alone needs `tokens.css` built with `--dark='[data-theme="dark"]'`, or must set the class too.

### Color mode

`HxTheme.mode()` is `light`, `dark` or `system` (`HxColorMode`), set with `setMode()`; `HX_COLOR_MODES` lists the
three, for the options of a select. In `system`, `dark()` follows `matchMedia('(prefers-color-scheme: dark)')` and
changes with it while the app runs, so an app needs no media query watcher of its own. `setDark(on)` sets the mode
`dark` or `light`, and `toggleDark()` the opposite of what is shown: both leave `system`.

```ts
provideHxTheme({ mode: 'system', storageKey: 'my-app-theme' });

const theme = inject(HxTheme);
theme.setMode('system');
theme.mode(); // 'system'
theme.dark(); // what the system asks for
```

When nothing is remembered, the mode is the `mode` option, else `dark` or `light` from the `dark` option, else
`system`. The remembered state (`storageKey`) stores the mode, not what `system` showed; a state remembered before
there was a mode, with `dark` only, loads as `dark` or `light`. On the server `system` is light.

`HxTheme` merges its state into what is under `storageKey`, so other values kept there stay (the font settings of
`helix-app`). `stopRemembering()` stops all writes, for an app that keeps the choices in a settings file of its own
(`provideHxSettings` calls it when it gets a `store`).

### An app that owns its dark mode

With `manageDark: false`, `HxTheme` never writes to `<html>`. `dark()` and `setDark()` still drive the colour
overrides, so an app with its own source for the choice (here `data-theme`) sets the marker itself and tells the
service (`setDark` makes the mode `dark` or `light`):

Leave `storageKey` out here: `HxTheme` would remember that fixed mode, while the choice belongs to the app. An app
that only follows the system needs none of this: use the [color mode](#color-mode) `system`.

```ts
// app.config.ts
import { provideHxTheme } from '@gravionlabs/helix-ui';

export const appConfig: ApplicationConfig = {
  providers: [provideHxTheme({ manageDark: false, darkSelector: '.app-dark' })],
};
```

```ts
// app.component.ts: system setting first, an explicit choice (data-theme) wins
const theme = inject(HxTheme);
const media = matchMedia('(prefers-color-scheme: dark)');

const apply = () => {
  const choice = document.documentElement.dataset['theme']; // 'dark' | 'light' | undefined
  const dark = choice ? choice === 'dark' : media.matches;
  document.documentElement.classList.toggle('app-dark', dark); // what tokens.css reads
  theme.setDark(dark); // keep the colour overrides in step
};
apply();
media.addEventListener('change', apply);
```

```css
/* the app's own rules follow the same decision */
:root { color-scheme: light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; } }
:root[data-theme="dark"] { color-scheme: dark; }
```

## Colours at runtime

`HxTheme` changes the primary colour (17 choices, including black and white) and the surface scale (8) with CSS
custom properties only, in one style sheet of its own that wins over `tokens.css` in light and dark. The roles
that depend on the colour (`--h-primary-color` is step 600 in light and 400 in dark) stay the tokens' own, so every
component follows.

## Presets

A preset is a name for the three knobs of the theme that belong together: a primary colour, a surface scale and a
density ([ADR 0004](adr/0004-surface-roles-dark-elevation-density-and-named-theme-presets.md), decision 5). Three are
bundled (`HX_THEME_PRESETS`):

| Preset      | Primary                                      | Surface            | Density       |
| ----------- | -------------------------------------------- | ------------------ | ------------- |
| `helix`     | indigo (the default, writes no CSS)          | the Helix neutrals | `comfortable` |
| `vitepress` | VitePress's indigo, an 11-step scale (below) | the Helix neutrals | `comfortable` |
| `compact`   | indigo                                       | the Helix neutrals | `compact`     |

The Helix neutrals are VitePress's (`surface: null`: the scale of `tokens.css`). `compact` is `helix` plus the compact
[density](#density); poimen runs on it, there is no `poimen` preset.

```ts
provideHxTheme({ preset: 'vitepress', storageKey: 'my-app-theme' });
inject(HxTheme).setPreset('compact');
```

**The user's own choices win.** `primary`, `surface` and `density` in the options, a choice remembered in
`storageKey`, and `setPrimary()`, `setSurface()`, `setDensity()` all beat the preset. `setPreset()` starts over from the
preset: it drops the choices made so far, so that the preset is seen. The configurator has a Preset chooser above
Primary; its swatches, Surface and Density change the single value on top of the preset. `primary()`, `surface()` stay
the user's own choice (`null` when there is none); `activePrimary()`, `activeSurface()` and `density()` are what is in
use.

**An app defines its own preset** with options only, no fork of the tokens; it is listed next to the bundled ones
(`presetNames`, the configurator) and can carry a primary scale written out:

```ts
provideHxTheme({
  presets: { forest: { primary: 'emerald', surface: 'stone', density: 'compact' } },
  preset: 'forest',
});
```

`HX_THEME_OPTIONS` is the injection token that holds these options (type `HxThemeOptions`, default `{}`).
`provideHxTheme(options)` provides it; inject it to read what the app configured, for example the `storageKey`.

**The `vitepress` scale** is hand-written (`VITEPRESS_PRIMARY` in `presets.ts`), not derived from Tailwind: step 600
`#3451b2` and step 400 `#a8b1ff` are VitePress's brand colours, with 7.08:1 on white and 8.5:1 on the dark panel
(`#1b1b1f`) against 5.9:1 and 5.9:1 for Helix indigo.

Contrast, checked per preset in `presets.spec.ts` with the ratios of the [audit](migrations/theme-audit.md) as expected
values (AA is 4.5:1):

| Check                                                        | helix | vitepress | compact |
| ------------------------------------------------------------ | ----- | --------- | ------- |
| Primary text on the light panel (step 600 on white)          | 5.91  | 7.08      | 5.91    |
| Primary text on the dark panel (step 400 on `#1b1b1f`)       | 5.89  | 8.50      | 5.89    |
| Filled button, light (white on step 600)                     | 5.91  | 7.08      | 5.91    |
| Filled button, dark (`surface.950` on step 400)              | 6.20  | 8.95      | 6.20    |
| Dark filled button on step 500 with white text (the audit's) | 4.30  | 4.90      | 4.30    |

The last row is the finding of the audit: with white text on `primary.500` the Helix preset fails AA (4.30:1). The
components do not paint that combination (a dark filled button is `surface.950` on step 400), so nothing was changed;
a site that does paint it, as the docs site did, fails for `helix` and `compact`. The VitePress step 500 was chosen
to pass. The `*.500` severity steps as text on white (green 2.36, orange 2.71, sky 2.80, red 3.59) are not preset
dependent and are pinned in the spec as found; they are not changed here.

**Severity text** of `hx-message`, the inline message and the toast is at least 4.5:1 in every preset and both schemes
(`presets.spec.ts`): the filled text and the toast detail on their own background, the `outlined` and `simple` message on
the panel, card and overlay. So the tokens use the 700 step for `success`, `warn` and `error` in light mode and the 400
step for `info` and `error` in dark mode. One case stays below: a light `outlined` or `simple` warning directly on the
frame surface (`surface.50`) is 4.49:1.

## Density

`HxTheme` has `density: 'comfortable' | 'compact'` ([ADR 0004](adr/0004-surface-roles-dark-elevation-density-and-named-theme-presets.md),
decision 4), set with `setDensity()`, the `density` option or the configurator (next to the primary colour), and saved
with the other choices. `comfortable` is the default and writes nothing: today's look. `compact` is poimen's
proportions (13 px base, 4 px gaps; [audit](migrations/theme-audit.md)): it sets the root to 13 px, which scales every
`rem` token, and overrides three shell sizes in the same style sheet. No new token layer.

| Size                                      | Comfortable (14 px root) | Compact (13 px root)  |
| ----------------------------------------- | ------------------------ | --------------------- |
| Root font size                            | 14 px                    | 13 px                 |
| Button and form field                     | 32.8 px                  | about 30.5 px (`rem`) |
| Chrome control (`--helix-control-height`) | 32 px                    | 28 px                 |
| Table row (with a 48 px thumbnail)        | 55 px                    | follows the root      |
| Page header (`--helix-topbar-height`)     | 3rem, 42 px              | 3rem, 39 px (`rem`)   |
| Content padding (`--helix-layout-gap`)    | 1.5rem, 21 px            | 1rem, 13 px           |
| Panel gap (`--helix-panel-gap`)           | 4 px                     | 4 px                  |
| Status bar (`--helix-status-bar-height`)  | 28 px                    | 24 px                 |

The comfortable column is measured ([audit](migrations/theme-audit.md)). The compact heights are computed from the
`rem` scaling (13/14) and were not measured in a browser. The table row is made of `rem` paddings and a fixed 48 px
thumbnail that does not scale, so it shrinks by less than 13/14 and follows the root; no number is claimed. ag-grid
rows use `--ag-row-height: 2rem` (`projects/ag-grid/styles-src.css`) and go from 28 px to 26 px.

Where the compact values come from:

- From the audit (poimen): the 13 px root and the 4 px gap.
- Choices of this PBI, with no audit source: the 28 px chrome control and the 24 px status bar. poimen's 18 px toolbar
  buttons are not adopted for every button: they suit a dense toolbar, but Helix buttons also carry labels and
  form fields, which need a larger target; so the chrome controls are 28 px.
- Deliberate deviation: compact does not scale the panel gap, because it is already poimen's 4 px in comfortable
  (an override would be a no-op). It scales the layout gap (content padding, 1.5rem to 1rem) instead.

The nav rail, page header and components follow through the `rem` tokens and the three shell variables.

`HX_DENSITIES` is the exported list of the densities (`['comfortable', 'compact']`), for a chooser of your own;
`HxDensity` is the type of its entries.

## Overriding tokens in an application

Override a token with a custom property, after `tokens.css` or with a selector that is stronger. The override
reaches every component that refers to the token:

```css
/* styles.css of the app, loaded after tokens.css */
:root:root {
  --h-button-border-radius: 999px;
  --h-border-control: var(--h-surface-500);
}

/* only in dark mode */
:root:root.app-dark {
  --h-border-control: var(--h-surface-400);
}
```

Do not set the color tokens of a control, such as `--h-button-secondary-border-color`: a later fix of Helix does not
reach them, and [the lint preset reports them](LINT.md#colors-of-a-control).

### Mapping the roles to the app's own tokens

An app with its own design tokens can point the Helix roles at them instead of overriding component tokens one by
one. Load a stylesheet after `tokens.css` (or `core.css`) that sets the semantic roles; the components follow:

```css
/* helix-roles.css, loaded after @gravionlabs/helix-ui/tokens.css */
:root:root {
  --h-primary-color: var(--brand-600);
  --h-primary-contrast-color: var(--brand-on-600);
  --h-primary-hover-color: var(--brand-700);
  --h-text-color: var(--ink);
  --h-text-muted-color: var(--ink-soft);
  --h-content-background: var(--paper);
  --h-content-border-color: var(--line);
  --h-border-control: var(--line-strong);
}

/* the app's own dark rule */
:root:root.app-dark {
  --h-primary-color: var(--brand-400);
  --h-text-color: var(--ink-on-dark);
  --h-content-background: var(--paper-dark);
}
```

`:root:root` is stronger than the `:root` of `tokens.css`, so the file wins whatever the load order. Names are
those of the generated `tokens.css`; look them up there (`grep -- '--h-primary' node_modules/@gravionlabs/helix-ui/tokens.css`).

To make the change for everyone, edit the token itself in `projects/tokens` instead.

## Static tokens, outside Angular

`pnpm tokens:export` resolves the data and writes `dist/tokens/helix.css` (all `--h-*` variables, light and dark)
and `helix.json` (the same by colour scheme). With `--base` only the primitive, semantic and global layers are written
(~16 kB), enough for a page that is not built from Helix components, and `--dark=<selector>` picks the dark-scheme
selector. Helix is the only token data; the presets of `HxTheme` are bundles of options, not token sets. The documentation site is themed this way: `pnpm tokens:site`
writes `apps/site/src/generated/helix.base.css` with `[data-theme=dark]` as selector, and
[`apps/site/src/styles/helix.css`](../apps/site/src/styles/helix.css) binds the brand variables (`--vp-c-brand-*`)
of the [site theme](HELIX-STARLIGHT.md) to the `--h-*` ones, so site and components share one palette.

## The Design System

The tokens, the brand book and static previews of the components are generated as a Design System
(`pnpm design-system:build`). What it holds and how to get access: [Design System](DESIGN-SYSTEM.md); how it is
generated and published: [CONTRIBUTING-design-system](CONTRIBUTING-design-system.md).

## Where things are

|                                                                             |                                                                                                                        |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Token data                                                                  | `projects/tokens`                                                                                                      |
| Resolver                                                                    | `scripts/tokens/resolve.mjs`; users: `scripts/export-tokens.mjs`, `scripts/build-ui-css.mjs`, `scripts/design-system/` |
| Runtime colour switching                                                    | `HxTheme` and `provideHxTheme` in `@gravionlabs/helix-ui` ([Theming](HELIX-UI.md#theming))                             |
| Shell layer (`--helix-surface-*`, layout sizes, fonts, Tailwind colour map) | `projects/app/styles/web.css`, `projects/shell/styles/helix-tailwind`                                                  |
| Configurator (primary / surface / density / menu mode)                      | `HxConfigurator` in `@gravionlabs/helix-app/web`                                                                       |

## Before helix-ui

Components of the former `helix-core` were themed by a runtime engine: `provideHelix({ theme: { preset } })`,
`definePreset`, `updatePreset`, `updatePrimaryPalette`, `updateSurfacePalette`, `$t` and `$dt`. That API went
away with the package ([ADR 0002](adr/0002-retire-helix-core.md)). The look is the same: the Helix preset is the
data of `projects/tokens`, the variables have the same names (`--h-*`), and `HxTheme` overrides them at runtime
(`provideHxTheme`, `setPrimary`, `setSurface`, `toggleDark`).
