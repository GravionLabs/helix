# @gravionlabs/helix-shell

Angular application shell for [Helix](../../README.md): layout, pages and UI blocks built on
`@gravionlabs/helix-ui`, with [NgRx Signal Store](https://ngrx.io/guide/signals) for state management.

## Features

- 🧩 **Layout** — `HelixAppLayout` with topbar, nav rail, status bar, and footer
- 🔀 **Routing utilities** — `helixRoutesFrom`, `helixMenuLinksFrom`, `helixBreadcrumbsFromRoutes`
- 🗃️ **NgRx Signal Store** — `LayoutStore` for theme, menu, and dark-mode state
- 🔐 **Auth & error pages** — login, error, access-denied, not-found, with lazy route config
- 🚀 **Landing widgets** — hero, features, highlights, pricing, footer sections
- 🧱 **UI blocks** — `HelixPageHeader`, `HelixStatCard`, `HelixEmptyState`, `HelixBadge`, `HelixEnvironmentBadge`
- 📝 **Form infrastructure** — `HelixFormField` (label, hint, touched-gated error); the validators come from `@gravionlabs/helix-ui/validators`
- 🎨 **Helix theming** — dark mode, primary colour and surface through the theme service of helix-ui (`provideHxTheme`), with View Transitions
- 📦 **Standalone components** — no NgModule required

## Installation

```bash
npm install @gravionlabs/helix-shell primeicons
```

### Peer Dependencies

`@angular/common >=22`, `@angular/core >=22`, `@angular/router >=22`, `@ngrx/signals >=21`,
`@gravionlabs/helix-ui >=0.1.0` (and its own peers, such as `@angular/cdk` and `@angular/forms`), `primeicons >=7`.

### PrimeIcons

The shell requires the PrimeIcons stylesheet, `primeicons/primeicons.css`: its templates draw their icons with
`pi pi-*` classes, and the icons you pass to it (menu entries, stat cards, badges) use the same classes. The shell
stylesheet does not include it; without it the icons are missing.

## Setup

```typescript
// app.config.ts
import { provideHxTheme } from '@gravionlabs/helix-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(appRoutes),
    provideHttpClient(),
    provideHxTheme({ storageKey: 'my-app-theme', viewTransition: true })
  ]
};
```

```css
/* styles.css: the shell draws its buttons, fields, breadcrumb and tooltips with helix-ui */
@import "@gravionlabs/helix-ui/styles.css";
@import "@gravionlabs/helix-ui/tokens.css";
/* the icon font of the shell */
@import "primeicons/primeicons.css";
```

```typescript
// app.routes.ts
import { HelixAppLayout } from '@gravionlabs/helix-shell';

export const appRoutes: Routes = [
  {
    path: '',
    component: HelixAppLayout,
    children: [/* your routes */]
  }
];
```

## Styles

Some components use Tailwind utility classes baked into their templates. The
library ships a prebuilt stylesheet covering those classes — add it to your
app's global styles, since Tailwind's content scanning does not look inside
`node_modules` by default:

```json
// angular.json
"styles": [
  "node_modules/@gravionlabs/helix-shell/styles.css",
  "node_modules/@gravionlabs/helix-shell/globals.css",
  "node_modules/primeicons/primeicons.css", // unless your stylesheet imports it, as above
  "src/styles.scss"
]
```

`globals.css` is optional: it holds the `html` and `body` rules (14 px root font size, body font, colour and
background) that `styles.css` no longer contains. Apps that relied on them must add it; others can leave it out.

## Layout Store

```typescript
import { inject } from '@angular/core';
import { LayoutStore } from '@gravionlabs/helix-shell';

layoutStore = inject(LayoutStore);
layoutStore.toggleDarkMode();
layoutStore.setMenuMode('overlay');
```

## Documentation

Full API reference — every component, input, store signal, and form utility —
lives in [docs/HELIX-SHELL.md](../../docs/HELIX-SHELL.md).

## Development

```bash
pnpm start                # Serve the demo app (builds libs first)
ng build shell      # Build the library
pnpm test:lib:stable      # Run the shell unit tests
```

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
