---
layout: home

hero:
  name: Helix
  text: Angular 22 UI components
  tagline: Standalone, signal-based Angular components on design tokens with plain CSS, plus an application shell, dynamic forms and AG Grid helpers.
  actions:
    - theme: brand
      text: Components
      link: /components/
    - theme: alt
      text: Shell API
      link: /HELIX-SHELL
    - theme: alt
      text: Theming
      link: /THEMING
    - theme: alt
      text: Live demo
      link: /demo/
      # The demo is a separate app next to the site: without a target VitePress's router would look
      # for a page of its own and show its 404 until a reload.
      target: _self
    - theme: alt
      text: GitHub
      link: https://github.com/GravionLabs/helix

features:
  - title: '@gravionlabs/helix-ui'
    details: Components with hx- selectors (63 component pages), tokens, a theme service and the validators.
    link: /components/
  - title: '@gravionlabs/helix-shell'
    details: Topbar, nav rail, status bar, auth pages, landing widgets and the layout store.
    link: /HELIX-SHELL
  - title: '@gravionlabs/helix-zod'
    details: Dynamic forms from annotated Zod v4 schemas, on Angular signal forms.
    link: /HELIX-ZOD
  - title: '@gravionlabs/helix-ag-grid'
    details: Value formatters, number parsers and cell styles for AG Grid.
    link: /HELIX-AG-GRID
  - title: '@gravionlabs/helix-app'
    details: 'The desktop frame: app shell, activity bar, status bar, settings view, mobile shell and the platform switch and the update service.'
    link: /HELIX-APP
  - title: '@gravionlabs/helix-tauri'
    details: 'Tauri bindings for helix-app: the platform, the app version and the updater, and the Rust crate tauri-plugin-helix.'
    link: /HELIX-TAURI
  - title: '@gravionlabs/helix-code'
    details: A CodeMirror editor, diff and merge views, and Git views for changed files and the commit graph.
    link: /HELIX-CODE
  - title: '@gravionlabs/helix-lint'
    details: Stylelint and ESLint presets that check the UX rules, and a check for Tauri configs.
    link: /LINT
  - title: '@gravionlabs/helix-starlight'
    details: The look of the VitePress default theme for Astro Starlight sites, as a Starlight plugin.
    link: /HELIX-STARLIGHT
---

## Install

```bash
npm install @gravionlabs/helix-ui
```

```css
@import "@gravionlabs/helix-ui/styles.css";
@import "@gravionlabs/helix-ui/tokens.css";
```

```ts
import { HxButton } from '@gravionlabs/helix-ui';
```

```html
<button hx-button>Save</button>
```

Components are standalone elements (`<hx-select>`) and attributes on native elements (`<button hx-button>`). Browse
the [component reference](components/README.md), the [helix-ui overview](HELIX-UI.md), the
[shell API](HELIX-SHELL.md), the [lint preset](LINT.md) or the [roadmap](ROADMAP.md). Colours, dark mode and the primary colour are CSS custom
properties (`--h-*`) that the theme service of helix-ui changes at runtime; see [Theming](THEMING.md).
