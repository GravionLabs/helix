# @gravionlabs/helix-ui

Vanilla Angular components on the Helix design tokens: standalone, signal-based, plain CSS, no runtime
styling engine.

## Install and styles

```bash
npm install @gravionlabs/helix-ui
```

```css
/* the components, in the `components` cascade layer */
@import "@gravionlabs/helix-ui/styles.css";
/* the tokens the components read; load them in every app */
@import "@gravionlabs/helix-ui/tokens.css";
```

- `styles.css` states the layer order Tailwind uses (`theme, base, components, utilities`) and puts the
  component CSS in `components`: an app's unlayered CSS and Tailwind's utilities win over it.
- `core.css` is the smaller alternative to `styles.css`, see [Component-only CSS](#component-only-css).
- `tokens.css` is the token data of `projects/tokens` resolved at build time: light on `:root`, dark
  under the `app-dark` class, every token the components read. **Load it in every app.** The tokens
  reference the semantic ones (`--h-primary-color`, …), so a runtime change of the primary colour or the
  dark mode (`provideHxTheme`) reaches every component.
- **Naming:** components are elements (`<hx-select>`), simple controls are attributes on the native element
  (`<button hx-button>`, `<input hx-input>`), always kebab-case with the prefix `hx`; classes use it too. The custom properties keep the prefix `--h-`.

### Component-only CSS

`@gravionlabs/helix-ui/core.css` has the same header (layer order statement) and the same single `components` layer as
`styles.css`, but only 43 stylesheets. Load **either** `styles.css` **or** `core.css`, plus `tokens.css`.

| File in `dist/ui` after `pnpm build:lib` | Raw size |
| ---------------------------------------- | -------- |
| `styles.css` (73 stylesheets)            | 318.4 kB |
| `core.css` (43 stylesheets, 50 %)        | 157.7 kB |
| `tokens.css`                             | 139.9 kB |

For comparison, `@gravionlabs/helix-app/web.css` is about 49 kB and `primeicons.css` about 19 kB, all raw
(1 kB = 1000 bytes).
`tokens.css` stays whole in both cases, so it is the larger share of a component-only setup.

- **In `core.css`:** accordion, avatar, badge, button, button-group, card, checkbox, chip, confirm, dialog, divider,
  drawer, field, fieldset, float-label, icon-field, input, input-group, input-number, kbd, listbox, menu, message, panel,
  password, popover, progress, radio, select, skeleton, split-button, switch, tab-bar, tabs, tag, toast, toolbar, tooltip, the
  `.hx-measure` utility ([line length](THEMING.md#line-length)), and the CDK overlay styles.
- **Only in `styles.css`:** chart; galleria, carousel, image; table, data-table, tree, timeline, paginator;
  date-picker, time-picker, date-time-picker, date-time-range-picker, date-range-quick-select (and time-row, the time
  fields they share); menubar, breadcrumb, stepper, list; auto-complete,
  chips-input, multi-select, file-upload, rating, slider, select-button, toggle-button; page header, stat card, empty state,
  environment badge.

A component outside the list renders unstyled with `core.css`; use `styles.css` then.

## UX style guide

The package ships the [UX style guide](styleguide/STYLEGUIDE.md) of its version, the base guide for apps
([ADR 0008](adr/0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md)), with its deep dives beside it:

```text
node_modules/@gravionlabs/helix-ui/styleguide/STYLEGUIDE.md
```

- An app's own guide (`docs/STYLEGUIDE.md`) names this path as its base and lists only the app's rules and
  deviations ([How app guides extend](styleguide/STYLEGUIDE.md#how-app-guides-extend-this-guide)).
- The files are exported as `@gravionlabs/helix-ui/styleguide/*`.
- `pnpm build:lib:css:ui` copies `docs/styleguide/*.md`. Links inside the folder stay relative; links that leave it
  point to the [docs site](https://gravionlabs.github.io/helix/), and to GitHub for what the site does not publish
  (the ADRs).

## Components

One page per component (usage, inputs and outputs, accessibility, tokens): see the [component reference](components/README.md).

- **Buttons and actions:** [Button](components/button.md), [Button group](components/button-group.md), [Split button](components/split-button.md), [Toggle button](components/toggle-button.md), [Select button](components/select-button.md)
- **Form controls:** [Form controls](components/form-controls.md), [Form field](components/form-field.md), [Float label](components/float-label.md), [Icon field](components/icon-field.md), [Input group](components/input-group.md), [Input number](components/input-number.md), [Password](components/password.md), [Select](components/select.md), [Auto complete](components/auto-complete.md), [Multi select](components/multi-select.md), [Chips input](components/chips-input.md), [Listbox](components/listbox.md), [Quick pick](components/quick-pick.md), [Date picker](components/date-picker.md), [Date time picker](components/date-time-picker.md), [Date time range picker](components/date-time-range-picker.md), [Date range quick select](components/date-range-quick-select.md), [Time picker](components/time-picker.md), [File upload](components/file-upload.md), [Rating](components/rating.md), [Shortcut recorder](components/shortcut-recorder.md), [Slider](components/slider.md)
- **Containers:** [Card](components/card.md), [Panel](components/panel.md), [Fieldset](components/fieldset.md), [Accordion](components/accordion.md), [Toolbar](components/toolbar.md), [Divider](components/divider.md), [Splitter](components/splitter.md)
- **Overlays and messages:** [Dialog](components/dialog.md), [Drawer](components/drawer.md), [Popover](components/popover.md), [Confirm](components/confirm.md), [Toast](components/toast.md), [Message](components/message.md), [Tooltip](components/tooltip.md)
- **Navigation:** [List row](components/list-row.md), [Menu](components/menu.md), [Menubar](components/menubar.md), [Tabs](components/tabs.md), [Tab bar](components/tab-bar.md), [Stepper](components/stepper.md), [Paginator](components/paginator.md), [Breadcrumb](components/breadcrumb.md)
- **Display:** [Avatar](components/avatar.md), [Badge](components/badge.md), [Chip](components/chip.md), [Kbd](components/kbd.md), [Tag](components/tag.md), [Progress](components/progress.md), [Skeleton](components/skeleton.md), [Timeline](components/timeline.md)
- **Page:** [Page header](components/page-header.md), [Stat card](components/stat-card.md), [Empty state](components/empty-state.md), [Environment badge](components/environment-badge.md)
- **Media:** [Carousel](components/carousel.md), [Galleria](components/galleria.md), [Image](components/image.md)
- **Data:** [Table](components/table.md), [Data table](components/data-table.md), [Tree](components/tree.md), [Chart](components/chart.md) (entry point `@gravionlabs/helix-ui/chart`)

## Theming

`tokens.css` gives every `--h-*` token its Helix value, light and dark. The theme service changes the colour
choice while the app runs, with CSS custom properties only: no styling engine, no rebuild.

```ts
// app.config.ts
provideHxTheme({ storageKey: 'my-app-theme' })

// anywhere
readonly theme = inject(HxTheme);
theme.setMode('system');       // or 'light', 'dark'
theme.toggleDark();
theme.setPrimary('emerald');   // one of HX_PRIMARY_COLORS
theme.setSurface('zinc');      // one of HX_SURFACE_NAMES; null is the Helix default
```

| Member                                  | What it does                                                                                                                                                                                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode()`, `setMode(mode)`               | The [color mode](THEMING.md#color-mode): `light`, `dark` or `system` (follows `prefers-color-scheme`); `HX_COLOR_MODES` lists them.                                                                                                                 |
| `dark()`, `setDark(on)`, `toggleDark()` | Dark mode: the class `app-dark` on `<html>` (or an attribute, see `darkSelector`). `setDark` sets the mode `dark` or `light`.                                                                                                                       |
| `primary()`, `setPrimary(name \| null)` | The primary colour: `emerald`, `green`, `lime`, `orange`, `amber`, `yellow`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`, or `noir` (black on light, white on dark). `null` is the colour of the preset. |
| `surface()`, `setSurface(name \| null)` | The grey scale behind backgrounds, borders and text: `slate`, `gray`, `zinc`, `neutral`, `stone`, `soho`, `viva`, `ocean`. `null` is the Helix default.                                                                                             |
| `css()`                                 | The style text of the overrides, for an app that renders it itself (server rendering).                                                                                                                                                              |

Options of `provideHxTheme`:

| Option               | Default       |                                                                                                                                                                                                                            |
| -------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `darkSelector`       | `'.app-dark'` | A class or an attribute (`'[data-theme="dark"]'`); the selector `tokens.css` was built for. The published `tokens.css` keys on `.app-dark` only.                                                                           |
| `manageDark`         | `true`        | `false`: the host app owns the dark class or attribute, `HxTheme` never writes it to `<html>`; `dark()` still follows `setDark()` for the colour overrides. Example: [Theming](THEMING.md#an-app-that-owns-its-dark-mode). |
| `storageKey`         | `null`        | Remembers the choice in `localStorage` under this key; a damaged or blocked storage is ignored.                                                                                                                            |
| `mode`               | `'system'`    | The color mode when nothing is remembered.                                                                                                                                                                                 |
| `dark`               | not set       | Short for `mode: 'dark'` or `'light'`; `mode` wins over it.                                                                                                                                                                |
| `primary`, `surface` | `null`        | The colours when nothing is remembered.                                                                                                                                                                                    |

How it works: the primary scale `--h-primary-50 … 950` is pointed at another colour scale
(`var(--h-emerald-500)`), the roles that depend on it (`--h-primary-color` is step 600 in light and 400 in dark)
stay those of the tokens, so every component follows. A surface replaces `--h-surface-0 … 950` in both colour
schemes. The overrides live in one style sheet of the service (a constructed one where the browser has them,
otherwise a `<style data-hx-theme>`), with a selector that wins over `tokens.css` in light and dark; the service
removes it when it is destroyed. Nothing touches the DOM on the server.

## Menu item model

`HxMenuItem` is the entry of every menu-like component ([breadcrumb](components/breadcrumb.md),
[menu](components/menu.md), [menubar](components/menubar.md) and [split button](components/split-button.md)):

```ts
import type { HxMenuItem } from '@gravionlabs/helix-ui';

const items: HxMenuItem[] = [
  { label: 'Settings', icon: 'pi pi-cog', routerLink: ['/settings'] },
  { separator: true },
  { label: 'Docs', url: 'https://example.com/docs', target: '_blank' },
  { label: 'Sign out', command: ({ item }) => signOut(item) },
];
```

| Field                                             | Type                                                          | Meaning                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `label`, `ariaLabel`                              | `string`                                                      | Text; `ariaLabel` is the accessible name when an icon-only entry has no label.         |
| `icon`                                            | `string`                                                      | CSS classes of an icon font, e.g. `pi pi-home`.                                        |
| `routerLink`, `queryParams`                       | `string \| unknown[]`, `object`                               | Router navigation; wins over `url`.                                                    |
| `url`, `target`                                   | `string`                                                      | External link and its target.                                                          |
| `command`                                         | `(event: { originalEvent: Event; item: HxMenuItem }) => void` | Called when the entry is activated.                                                    |
| `items`                                           | `HxMenuItem[]`                                                | Submenu, or a group when the entry has no action.                                      |
| `disabled`, `visible`, `separator`, `id`, `badge` |                                                               | State, a hidden entry, a divider line, the element id, a short text next to the label. |
| `shortcut`                                        | `string`                                                      | An `hxShortcut` spec shown by [menu](components/menu.md#shortcuts) and menubar.        |

`HxBreadcrumbItem` is the same type.

## Validators

`@gravionlabs/helix-ui/validators` (a secondary entry point) holds the validators that carry their own error
message. The error text is the value of the error object, so a form field can show it directly.

```ts
import { FormControl } from '@angular/forms';
import { Validators } from '@gravionlabs/helix-ui/validators';

const email = new FormControl('', [
  Validators.required('Email is required'),
  Validators.email('Not an email address'),
]);
email.errors; // { Required: 'Email is required' } while the field is empty
```

- Each validator takes the message first, either a `string` or a function of the value (`(value) => string`).
- Validators for optional values take `allowEmpty` (default `true`): an empty value is valid unless you pass
  `false`.
- The error key is the `ValidatorKey` enum member (`Required`, `Email`, `Number`, `Integer`, `Min`, `Max`,
  `MinLength`, `MaxLength`, `Pattern`, `Date`, `OneOf`, `AllOf`), so templates and error resolvers can switch on it.
- `helix-zod` and the shell use this entry point.

## Testing harnesses

`@gravionlabs/helix-ui/testing` (a secondary entry point) holds component test harnesses on the Angular CDK, so that
a test of an app does not depend on the DOM of a component. See [Testing](components/testing.md).

## Icons

Components draw the few icons they need themselves, as CSS masks in the colour of the element, so an app needs no
icon font for helix-ui to look right. The icons live in `projects/ui/styles/_icons.scss` (a partial: it emits no
CSS of its own) on a 24 × 24 grid with round caps and joins:

`chevron-down`, `chevron-up`, `chevron-left`, `chevron-right`, `check`, `close`, `plus`, `minus`, `search`,
`calendar`, `eye`, `eye-off`, `upload`, `spinner`, `info`, `success`, `warn`, `error`, `star`, `star-filled`, `bars`.

```scss
@use 'icons' as *;

.hx-select-chevron {
  @include hx-icon(chevron-down, 1rem, var(--h-select-dropdown-color), 2.4);
}
```

`hx-icon($name, $size: 1em, $color: currentcolor, $stroke: 2)` sets the box, the colour and the mask; an unknown name
stops the build with the list of known icons. To add one, add its path to the `$hx-icons` map (a test compiles every
entry). `hx-icon-spin()` and `hx-icon-spin-keyframes()` turn an icon, with a slower turn for users who prefer
reduced motion.

Apps are free to keep PrimeIcons (`pi pi-*`) for the content of their own pages and for the `icon` field of menu
items; helix-ui components that take an icon (`icon="pi pi-home"`) accept the classes of any icon font.

## Lint preset

`@gravionlabs/helix-lint` is the Stylelint and ESLint preset for apps that use helix-ui: colors and font sizes from
the tokens, no raw controls without a Helix directive. See [Lint preset](LINT.md).

## Rules of the package

- Nothing in `helix-shell`, `helix-zod`, `helix-ag-grid` or the demo app imports `@gravionlabs/helix-core` (`pnpm lint:no-core`).
- Nothing imports `@primeuix/*` or `primeng` (`pnpm lint:no-primeuix`, `pnpm lint:no-primeng`).
- A test fails when a stylesheet reads a `--h-*` token that `tokens.css` does not define, or when a
  directive sets a class its stylesheet does not style.
- The component styles are SCSS (`projects/ui/styles/*.scss`) compiled at build time (`pnpm build:lib:css:ui`) to
  plain CSS: loops and mixins keep repetitive parts, such as the button severities, in one place, and the
  package ships and needs no SCSS. Components still read only `--h-*` tokens.
- Every component has unit tests, a page in [`docs/components`](components/README.md) and a section in the demo app.

## History

`helix-ui` replaced the vendored PrimeNG fork `@gravionlabs/helix-core`, which is no longer part of the workspace
([ADR 0002](adr/0002-retire-helix-core.md)).
