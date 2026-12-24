# Getting started

From a fresh Angular app to a themed Helix component and, if you want it, the application shell. Helix needs
Angular 22 or newer.
An app that still runs on `helix-core` or PrimeNG also needs the [migration guide](MIGRATION-HELIX-CORE.md).

```bash
ng new my-app
cd my-app
```

## Install

```bash
npm install @gravionlabs/helix-ui @angular/cdk @fontsource-variable/inter
```

`@angular/cdk` is a peer dependency of `helix-ui`, as are `@angular/forms` and `@angular/router`, which `ng new`
already installs. `@fontsource-variable/inter` is the font of the Helix look.

## Styles

List the stylesheets in `angular.json`, under `projects.<app>.architect.build.options.styles`, before your own:

```json
"styles": [
  "node_modules/@fontsource-variable/inter/index.css",
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/styles.css",
  "src/styles.css"
]
```

- `tokens.css` defines the `--h-*` custom properties the components read. Load it in every app.
- `styles.css` is the component CSS. [`core.css`](HELIX-UI.md#component-only-css) is the smaller alternative for
  apps that use only the everyday components.
- `index.css` of Inter loads the font file, self-hosted. Without it the text falls back to the system font.

The components do not style the page. Give it the font and the colors of the tokens in `src/styles.css`:

```css
body {
  margin: 0;
  font-family: var(--h-font-family-sans);
  color: var(--h-text-color);
  background: var(--h-surface-panel);
}
```

## Theme

Provide the theme service once. It switches dark mode, the primary color, the surface and the density while the app
runs, and remembers the choice under `storageKey`:

```ts
// src/app/app.config.ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHxTheme } from '@gravionlabs/helix-ui';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHxTheme({ storageKey: 'my-app-theme' }),
  ],
};
```

See [Theming](THEMING.md) for the tokens, presets and how to override them.

## A first component

Replace the generated component. `app.html` and `app.css` are no longer used, and the generated `app.spec.ts`
tests the old heading, so remove or rewrite it.

```ts
// src/app/app.ts
import { Component } from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-root',
  imports: [HxButton],
  template: `<button hx-button type="button">Save</button>`,
})
export class App {}
```

`ng serve` shows an indigo button. The [component docs](components/README.md) have one page per component.

`ng build` warns that the initial bundle is over the 500 kB budget of a new app, mostly because of the CSS. Raise
`budgets` in `angular.json`, or load [`core.css`](HELIX-UI.md#component-only-css) to make it smaller.

## The layout of a web app (optional)

`@gravionlabs/helix-app/web` adds the layout: nav rail, page header and status bar.

```bash
npm install @gravionlabs/helix-app primeicons
```

**The icon font is for your icons only.** The layout draws its own icons as SVG; an icon you pass in, such as the
menu entry below, is a CSS class, here of PrimeIcons. The full `styles` list is then:

```json
"styles": [
  "node_modules/@fontsource-variable/inter/index.css",
  "node_modules/primeicons/primeicons.css",
  "node_modules/@gravionlabs/helix-ui/tokens.css",
  "node_modules/@gravionlabs/helix-ui/styles.css",
  "node_modules/@gravionlabs/helix-app/styles.css",
  "node_modules/@gravionlabs/helix-app/web.css",
  "node_modules/@gravionlabs/helix-app/web-globals.css",
  "src/styles.css"
]
```

`web-globals.css` is the Helix page look (14 px root font size, body font and colors). It replaces the `body` rule from
above, so remove that rule from `src/styles.css`. If you keep your own page styles, leave `web-globals.css` out.

The layout contains the router outlet, so the button moves to a page of its own:

```ts
// src/app/home.ts
import { Component } from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-home',
  imports: [HxButton],
  template: `<button hx-button type="button">Save</button>`,
})
export class Home {}
```

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { Home } from './home';

export const routes: Routes = [{ path: '', component: Home, title: 'Home' }];
```

```ts
// src/app/app.ts
import { Component } from '@angular/core';
import { type HxRouteMenuItem, HxWebLayout } from '@gravionlabs/helix-app/web';

@Component({
  selector: 'app-root',
  imports: [HxWebLayout],
  template: `<hx-web-layout appTitle="My App" [menu]="menu" />`,
})
export class App {
  protected readonly menu: HxRouteMenuItem[] = [
    { label: 'Home', icon: 'pi pi-home', routerLink: ['/'] },
  ];
}
```

The [reference of the web layout](HELIX-APP.md#web-apps) lists the inputs, the topbar actions and the pages.

## Lint preset (optional)

[`@gravionlabs/helix-lint`](LINT.md) reports what breaks the [UX rules](styleguide/ux-rules.md) and a linter can
see: hard-coded colors and font sizes, and raw controls without their Helix directive.

```bash
npm install -D @gravionlabs/helix-lint stylelint eslint @angular-eslint/template-parser
```

```js
// stylelint.config.mjs
export default {
  extends: ['@gravionlabs/helix-lint/stylelint'],
  ignoreFiles: ['dist/**'],
};
```

```js
// eslint.config.mjs
import helix from '@gravionlabs/helix-lint/eslint';
import { defineConfig } from 'eslint/config';

export default defineConfig({ ignores: ['dist/**'] }, helix);
```

```bash
npx stylelint "src/**/*.css"
npx eslint "src/**/*.html"
```

The template rule checks `.html` files, not inline templates.
