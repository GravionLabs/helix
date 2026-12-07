# Helix

Helix is the Angular UI ecosystem of Gravion Labs: vanilla, signal-based components in plain CSS on design tokens (`@gravionlabs/helix-ui`), an application shell with a navigation rail and layout store (`helix-shell`), an application frame (`helix-app`), the Tauri bindings (`helix-tauri`), code editing and Git views (`helix-code`), dynamic forms from Zod schemas (`helix-zod`), AG Grid helpers (`helix-ag-grid`) and a lint preset that enforces the rules below (`helix-lint`). The look is quiet and neutral: the grey surfaces of the other Gravion Labs sites, one muted indigo for action, colour reserved for meaning.

Helix began as a fork of PrimeNG. That fork (`helix-core`) is retired (ADR 0002): every component was built anew on the Angular CDK, with no PrimeNG code and no styling engine in the browser. What remains of the origin is in the tokens, whose values started as PrimeNG's Aura preset and Tailwind's palettes (both MIT, see `projects/tokens/NOTICE`), and in the PrimeIcons font the shell still uses.

Source: https://github.com/GravionLabs/helix · docs: https://gravionlabs.github.io/helix/ · live demo: https://gravionlabs.github.io/helix/demo/

This system is generated from the repository (`pnpm design-system:build`, see `docs/CONTRIBUTING-design-system.md`); the tokens are the Helix tokens (`projects/tokens`, ADR 0001); the component renditions are those of `@gravionlabs/helix-ui`. Change them there, not here.

## Content fundamentals

What the demo and the docs show, in the order you meet it:

- **Buttons are short verbs**: Submit, Save, Cancel, Delete, Search. Two words at most; the primary action is last in a group.
- **Labels are nouns** in sentence case ("Username", "Float label"); navigation entries are the component or page name in Title Case ("Form Layout", "Dynamic Form").
- **Messages say what happened**, plainly ("Username is required"), without exclamation marks, apology or blame.
- **Numbers and money are written as data** ("152", "$2.100", "%52+ since last week"): the demo keeps the sample data's own formatting.
- **Code is code**: component and package names in monospace, always with their full import path on first use.

The binding rules for applications (forms, dialogs, colour, platform) are the UX style guide of the docs (`docs/styleguide/STYLEGUIDE.md`); this brand book is its visual summary.

## Visual foundations

**Colour.** Neutrals are one grey scale shared by both themes (`surface-0` … `surface-950`), the surfaces and greys of the stock VitePress theme that the Ariadne docs use, so the sites look alike. The one brand hue is **indigo**, muted: Helix uses Tailwind's scales with their OKLCH chroma reduced to 55 % at unchanged lightness, so contrast ratios are those of the original and the colours are quieter. `primary` is `primary-600` on light, `primary-400` on dark; `primary-contrast` is the text on a primary fill.
Colour means something: `success`, `info`, `warn`, `help` and `danger` (muted green, sky, orange, purple, red) are for status, never for decoration. Hover and pressed states step along the scale (`primary-hover`, `primary-active`).

**Surfaces.** Components do not pick a grey step, they take a role, and each role is a colour token with a value per theme. `surface-frame`, behind the shell, is `surface-50` (`surface-950` in dark); `surface-panel`, which holds the page and the nav rail, is `surface-0` (`surface-900`, a soft charcoal); `surface-card` (cards, table heads) and `surface-overlay` are `surface-0` (`surface-800`), told apart by the hairline `border-panel` (`surface-200`; `surface-700`). `border-divider` (`surface-100`; `surface-700`) separates content inside them. `surface-hover` is the hover (`surface-100`; `surface-700`). Overlays use the `shadow-*` tokens; nothing else casts a shadow at rest. In the library the roles are the variables `--h-surface-*` and `--h-border-*` of the same names (docs: Theming, Surface roles).

**Type.** **Inter** for text and headings (headings 700, tracking −0.02em), self-hosted (Open Font License), and the system monospace (`ui-monospace`, SF Mono, Menlo, Consolas) for code: the same look as the other Gravion Labs sites. One family keeps the page calm; `--helix-font-display` exists so an application can still give headings another face. The application root is **14px**; sizes come from the type scale only, `font-size-xs` … `font-size-3xl` (10.5 → 28px), and headings step 14 → 35px (`h1`) in the Display styles. Body text is `text`, secondary text `text-muted` (≥ 4.5:1 on every surface in both themes).

**Shape and space.** One radius does most of the work: **6px** (`radius-md`) on buttons, fields, cards and badges; 12px (`radius-xl`) on modal dialogs; pills only for `rounded` buttons and badges. Spacing comes from the steps `space-1` … `space-8` (3.5 → 28px, a 3.5px unit at the 14px root). Fields and buttons are padded `field-padding-x` × `field-padding-y` (10.5 × 7px); the shell's cards are `layout-gap` (21px) apart.

**Density.** Two densities, `comfortable` (14px root) and `compact` (13px root). Type and spacing are in `rem`, so compact scales everything with the root and needs no tokens of its own; the pixel values in this system are the comfortable ones.

**Focus and state.** Focus is a 1px solid `primary` ring with a 2px offset (inputs swap their border for `field-border-focus`); disabled controls fade to 60 % opacity; transitions are 0.2s.

**Dark mode.** The same tokens under the `app-dark` class: `surface-950` frame, `surface-900` panel, `surface-800` cards and overlays, each level one step lighter than what it sits on, with a hairline. `primary-400` is for action with `surface-950` text on it, severity fills are one step lighter. Nothing is inverted by hand; a block that would vanish on the ground takes another token.

## Iconography

The components draw their own glyphs (chevrons, check, close, search, calendar, the severity icons, …): stroke icons on a 24px grid, 2 units thick with round caps and joins, rendered as a CSS mask so they take the text colour or a token. No icon font is needed for them.
An application's own icons are passed as CSS classes (`icon="pi pi-home"`); the shell and the demo use the **PrimeIcons** font (MIT) for that, 1rem by default, inheriting the text colour. The Helix mark (`assets/Logos`) is the double strand: two heavy strands of a double helix, white in front of faded, with three cyan rungs on an indigo tile. It is the icon of the demo and the docs site and carries its own ground, so one file serves light and dark surfaces. The shell's navigation rail shows the same shape in one ink (`helix-mark.svg`, in the primary colour) when an application sets no brand icon.

## Using it

- In an Angular app: `@gravionlabs/helix-ui/tokens.css` and `styles.css` (or `core.css` for the everyday components only), `provideHxTheme()`, the `@fontsource-variable/inter` stylesheet and, with the shell, `@gravionlabs/helix-shell/styles.css` (docs: Theming).
- Theme presets: `helix` (the default), `vitepress` and `compact`; a preset is a primary colour, a surface scale and a density, and an application can add its own.
- Lint: `@gravionlabs/helix-lint` reports hex and `rgb()` colours, font sizes outside the type scale and raw `<button>`, `<input>`, `<select>` in templates (docs: Lint preset).
- Outside Angular: `pnpm tokens:export` writes the same tokens as CSS and JSON (`dist/tokens`).
- The component previews here are static renditions of the real markup and CSS; the components themselves are Angular, so there is no runtime bundle.

## Not synced

Twenty-four of the roughly 60 components of `helix-ui` have previews (Button, Input, Textarea, Checkbox, Radio, Switch, Select, SelectButton, ListRow, Tag, Badge, Message, Card, Divider, ProgressBar, Dialog, Popover, Toast, Tooltip, Menu, Menubar, Breadcrumb, Tabs, DataTable with its Paginator), as do the shell's chrome (`helix-shell`) and the desktop frame (`helix-app`); the code views, the plain table (`hx-table`), Drawer and the confirm dialog and popup are not rendered yet. The component glyphs are not a separate asset group (a preview has them only through its stylesheet), and the PrimeIcons font for application icons is not redistributed here.
