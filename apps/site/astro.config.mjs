// The documentation site: Astro Starlight with the Helix theme, reading `docs/` in place. Published with
// the demo on GitHub Pages (.github/workflows/pages.yml).
import { mkdirSync, readFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import helixStarlight from '@gravionlabs/helix-starlight';
import { remarkGithubAlerts } from '@gravionlabs/helix-starlight/remark';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';
import { remarkDocs } from './src/lib/remark-docs.ts';
import { REPO_URL } from './src/lib/repo-links.ts';
import { starlightSidebarOf } from './src/lib/sidebar.ts';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
// `/<repository>/` on GitHub Pages; the workflow sets SITE_BASE.
const base = process.env['SITE_BASE'] ?? '/';
const prefix = base.replace(/\/$/, '');
const componentIndex = readFileSync(
  new URL('../../docs/components/README.md', import.meta.url),
  'utf8',
);

const LAYER_ORDER =
  '@layer starlight.base, starlight.reset, starlight.core, starlight.content, starlight.components, starlight.components.icon, starlight.components.aside, starlight.utils;';

/**
 * The home of the component pages is written to `components.html`, but its published address is
 * `/components/`, so the file is moved there; GitHub Pages redirects `/components`, which the links of
 * the site use, to it. Listed before Starlight, so that the file is in place when the search index is made.
 */
const folderHome = {
  name: 'helix-folder-home',
  hooks: {
    'astro:build:done': ({ dir }) => {
      mkdirSync(new URL('components/', dir), { recursive: true });
      renameSync(new URL('components.html', dir), new URL('components/index.html', dir));
    },
  },
};

export default defineConfig({
  base,
  // The files of `docs/public` (favicon, screenshots) are served from the root of the site.
  publicDir: '../../docs/public',
  // The addresses of the pages have no trailing slash: `HELIX-SHELL.html` is `/HELIX-SHELL`. Not
  // `format: "file"`: with it Starlight writes `.html` into every link.
  build: { format: 'preserve' },
  trailingSlash: 'never',
  markdown: {
    // Astro 7 defaults to Sätteri; remark plugins need the unified processor. No smartypants: the
    // documents show quotes and dashes as they are written.
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkGithubAlerts, [remarkDocs, { repoRoot, base }]],
    }),
  },
  integrations: [
    folderHome,
    starlight({
      title: 'Helix',
      description:
        'Angular 22 UI components: vanilla signal-based components on design tokens, an application shell, dynamic forms and AG Grid wrappers.',
      favicon: '/favicon.ico',
      social: [{ icon: 'github', label: 'GitHub', href: REPO_URL }],
      // The pages are at `../../docs` from here, so the path of a page leads from `apps/site` to it.
      editLink: { baseUrl: `${REPO_URL}/edit/main/apps/site/` },
      sidebar: starlightSidebarOf(componentIndex),
      // Starlight declares the order of its cascade layers in a stylesheet. The build here can put the
      // chunk of the content styles before it, and the reset then removes the space between the blocks
      // of a page: the same declaration in the head comes before every stylesheet.
      head: [{ tag: 'style', content: LAYER_ORDER }],
      // The design tokens first (`pnpm tokens:site` writes them), then the brand bound to them.
      customCss: ['./src/generated/helix.base.css', './src/styles/helix.css'],
      plugins: [
        helixStarlight({
          brand: { light: 'var(--h-primary-color)', dark: 'var(--h-primary-color)' },
          nav: [
            { text: 'Components', link: '/components' },
            { text: 'Web apps', link: '/HELIX-APP#web-apps' },
            { text: 'Theming', link: '/THEMING' },
            { text: 'Roadmap', link: '/ROADMAP' },
            { text: 'GitHub', link: REPO_URL },
          ],
          footer: 'Released under the MIT or Apache-2.0 license.',
        }),
        // A link that leads nowhere fails the build. The `localhost` addresses are examples of a local
        // run; the demo is added next to the site after the build, and the home page keeps its trailing
        // slash, which the check forbids with `trailingSlash: "never"`.
        starlightLinksValidator({
          errorOnLocalLinks: false,
          exclude: ({ link }) => link === `${prefix}/` || link.startsWith(`${prefix}/demo/`),
        }),
      ],
    }),
  ],
});
