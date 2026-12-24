import { Component } from '@angular/core';
import { DOCS_URL } from '../../shared/source-tabs/source-tabs';

/** The published packages; `page` is the page of the package on the docs site. */
const PACKAGES = [
  {
    name: 'ui',
    page: 'HELIX-UI',
    summary:
      'Component library: standalone, signal-based Angular components on the Helix design tokens, plain CSS and no runtime styling engine, and the validators entry point.',
  },
  {
    name: 'shell',
    page: 'HELIX-SHELL',
    summary:
      'Application shell: layout (topbar, nav rail, status bar), auth pages, landing widgets and the layout signal store.',
  },
  {
    name: 'app',
    page: 'HELIX-APP',
    summary:
      'The desktop frame: app shell, activity bar, status bar, settings view, mobile shell and the update service.',
  },
  {
    name: 'tauri',
    page: 'HELIX-TAURI',
    summary:
      'Tauri bindings for helix-app: the platform, the app version and the updater, and the Rust crate tauri-plugin-helix.',
  },
  {
    name: 'code',
    page: 'HELIX-CODE',
    summary:
      'CodeMirror editor, diff and merge views, and Git views for changed files and the commit graph.',
  },
  {
    name: 'flow',
    page: 'HELIX-FLOW',
    summary:
      'A read-only graph of steps with automatic layout and the state of each step. Not on npm until the first release with it.',
  },
  {
    name: 'zod',
    page: 'HELIX-ZOD',
    summary:
      'Zod v4 adapter: reactive-forms validator bridge and dynamic forms from annotated Zod schemas.',
  },
  {
    name: 'ag-grid',
    page: 'HELIX-AG-GRID',
    summary: 'AG Grid theme and helpers: value formatters, number parsers and cell styles.',
  },
  {
    name: 'lint',
    page: 'LINT',
    summary: 'Stylelint and ESLint presets that check the UX rules, and a check for Tauri configs.',
  },
  {
    name: 'starlight',
    page: 'HELIX-STARLIGHT',
    summary: 'The look of the VitePress default theme for Astro Starlight sites.',
  },
];

@Component({
  selector: 'app-documentation',
  templateUrl: './documentation.html',
})
export class Documentation {
  protected readonly packages = PACKAGES.map(({ name, page, summary }) => ({
    name: `@gravionlabs/helix-${name}`,
    docs: `${DOCS_URL}${page}`,
    summary,
  }));
}
