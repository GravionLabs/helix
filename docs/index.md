---
title: Helix
template: splash
head:
  - tag: title
    content: Helix

hero:
  actions:
    - text: Components
      link: /components
      variant: primary
    - text: Shell API
      link: /HELIX-SHELL
      variant: secondary
    - text: Theming
      link: /THEMING
      variant: secondary
    - text: Live demo
      link: /demo/
      variant: secondary
    - text: GitHub
      link: https://github.com/GravionLabs/helix
      variant: secondary

vpHero:
  name: Helix
  text: Angular 22 UI components
  tagline: Standalone, signal-based Angular components on design tokens with plain CSS, plus an application shell, dynamic forms and AG Grid helpers.

features:
  - title: '@gravionlabs/helix-ui'
    details: Components with hx- selectors (67 component pages), tokens, a theme service and the validators.
    link: /components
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
  - title: '@gravionlabs/helix-flow'
    details: A read-only graph of steps with automatic layout and the state of each step.
    link: /HELIX-FLOW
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
