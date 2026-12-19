# Helix Starlight (`@gravionlabs/helix-starlight`)

A [Starlight](https://starlight.astro.build) plugin that gives a documentation site the look of the VitePress default
theme: the VitePress colors (`--vp-c-*`) mapped onto Starlight's (`--sl-color-*`), Inter, the header order (title,
search, nav links, theme switch, social icons), the sidebar, the outline, callouts, code blocks (Expressive Code with
`github-light` and `github-dark`, with the language at the top right), the home hero with feature cards, the light/dark
switch, the footer texts ("Edit this page on GitHub", "Previous page", "Next page") and the "PAGE NOT FOUND" page. The
mobile menu, the search dialog and the full page loads (no single-page navigation) stay Starlight's.

It is a plain-file package like the [lint preset](LINT.md) (no Angular build): the components ship as `.astro`
source, as Starlight plugins do. Its source is `projects/starlight`; `projects/starlight/fixture` is a site its tests
build.

## Install

```sh
pnpm add @gravionlabs/helix-starlight
```

`astro` (`^7`) and `@astrojs/starlight` (`~0.43`, the tested minor) are peer dependencies. A new Starlight minor
can change the markup the stylesheet styles (see [Starlight internals](#starlight-internals)), so the range stays on
one minor until it is tested.

## Use

```js
// astro.config.mjs
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import helixStarlight from '@gravionlabs/helix-starlight';
import { remarkGithubAlerts } from '@gravionlabs/helix-starlight/remark';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // optional: GitHub alerts (> [!TIP]) as callouts; Astro 7 needs the unified processor for remark plugins
  markdown: { processor: unified({ remarkPlugins: [remarkGithubAlerts] }) },
  integrations: [
    starlight({
      title: 'My docs',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/me/my-repo' }],
      plugins: [
        helixStarlight({
          brand: '#0f766e',
          logo: './src/assets/logo.svg',
          nav: [
            { text: 'Guide', link: '/guide/' },
            { text: 'Changelog', link: 'https://github.com/me/my-repo/releases' },
          ],
          footer: 'Released under the MIT license.',
        }),
      ],
    }),
  ],
});
```

```ts
// src/content.config.ts: the front matter of the home hero and the feature cards
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { helixSchema } from '@gravionlabs/helix-starlight/schema';
import { defineCollection } from 'astro:content';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: helixSchema }) }),
};
```

The plugin registers its stylesheet and its component overrides in Starlight's `config:setup` hook (`updateConfig`):
the site copies no file. A site's own `components` and `customCss` still win: they come after the plugin's.

## Options

| Option   | Type                                           | What it does                                                                                                                                                                                                                                |
| -------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brand`  | `string` or `{ light: string; dark?: string }` | The brand color (any CSS color). The steps VitePress derives from its indigo (`--vp-c-brand-1` to `-3`, `-soft`) are mixed from it; without `dark` the dark color is a lighter mix. Without the option the site keeps the VitePress indigo. |
| `logo`   | `string` or Starlight's `logo` object          | The logo next to the title: a path from the project root, or `{ light, dark }` as Starlight takes it.                                                                                                                                       |
| `nav`    | `{ text: string; link: string }[]`             | The nav links of the header. A link starting with `/` gets the site `base` and is marked as current on the pages below it; any other link is external: it opens in a new tab and carries the arrow (↗).                                     |
| `footer` | `string`                                       | The footer message of the home page (`template: splash`). Content pages keep Starlight's footer (edit link, previous/next).                                                                                                                 |

The plugin also sets, when the site sets none: `expressiveCode` (the GitHub themes, no frame, the VitePress code
colors and font) and `tableOfContents` (`h2` only, as the VitePress outline).

It replaces Starlight's 404 page with the VitePress one ("404", "PAGE NOT FOUND", the quote and "Take me home", the
footer message below): it sets `disable404Route` and injects `routes/404.astro` at `/404`. A site that sets
`disable404Route` itself keeps its own page and gets none injected.

It injects the English UI strings of the VitePress footer through Starlight's `i18n:setup` hook: `page.editLink`
("Edit this page on GitHub"), `page.previousLink` ("Previous page") and `page.nextLink` ("Next page"). The edit link
shows when the site sets Starlight's `editLink.baseUrl`. A site's own strings (`src/content/i18n/en.json`) win; other
languages keep Starlight's.

## Home page

```md
---
title: My docs
template: splash
hero:
  image:
    dark: ../../assets/logo-dark.png
    light: ../../assets/logo-light.png
    alt: My logo
  actions:
    - text: Get started
      link: /guide/
      variant: primary
    - text: GitHub
      link: https://github.com/me/my-repo
      variant: secondary
vpHero:
  name: My docs
  text: What it is, in one line
  tagline: The longer sentence below it.
features:
  - title: Fast
    details: One card per feature.
    link: /guide/fast/
---
```

`vpHero` holds the three lines of the VitePress hero: `name` in the brand color, `text` below it, `tagline`. Without
it the hero shows Starlight's `hero.title` (or the page `title`) and `hero.tagline`. `features` are the cards below the
hero; a card with a `link` is a link. The buttons are Starlight's `hero.actions`: `primary` is the brand button, any
other variant the grey one.

`hero.image` is Starlight's: a path relative to the page, as `file`, or as `dark` and `light` (one per theme), plus
`alt`. It stands beside the hero text, and above the title on a screen narrower than 50rem. Starlight's third shape,
`html` (for example `html: '<video src="/tour.mp4" muted loop playsinline controls></video>'`), is wide media: from
50rem a second column about as wide as the text, which a direct `img`, `video` or `picture` child fills (the hero text
is one size smaller beside it); below 50rem it stands under the buttons in full width. A route middleware
(`defineRouteMiddleware`) may set it instead of the front matter.

Two optional keys of `vpHero` are the showcase look, off by default: `backdrop: true` lays a full-width backdrop behind
the hero, mixed from the brand color (a radial gradient, a 40 px grid that fades out to the left, a glow behind the
media; weaker on the light theme), from above the hero down into the feature cards, without a horizontal scrollbar.
`frame: true` draws wide media (the `html` shape only) in a window frame: a title bar with three dots, a hairline
border, rounded corners and a shadow. Set `brand` in the options, or the backdrop is mixed from the VitePress indigo. Wide media may hold one picture per
theme: direct `img` children with Starlight's `dark:sl-hidden` and `light:sl-hidden` classes, one of them shown.

## Exports

| Name                                        | What it is                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `@gravionlabs/helix-starlight`              | The plugin (default export); `COMPONENTS`, `CSS`, `EXPRESSIVE_CODE`, `NOT_FOUND_ROUTE`, `TRANSLATIONS`, `brandCss` |
| `@gravionlabs/helix-starlight/schema`       | `helixSchema` (for `docsSchema({ extend })`), `vpHeroSchema`, `featureSchema`                                      |
| `@gravionlabs/helix-starlight/remark`       | `remarkGithubAlerts`: GitHub alerts as Starlight asides                                                            |
| `@gravionlabs/helix-starlight/components/*` | The overrides: `Hero`, `SocialIcons`, `ThemeSelect`, `Footer` (`.astro`)                                           |
| `@gravionlabs/helix-starlight/routes/*`     | `404.astro`: the page the plugin injects                                                                           |
| `@gravionlabs/helix-starlight/styles/*`     | `vitepress.css`                                                                                                    |

The overrides read the options from the virtual module `virtual:helix-starlight/config`; its types are in
`virtual.d.ts` of the package.

## GitHub alerts

`remarkGithubAlerts` turns `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` (the syntax GitHub
and VitePress render) into Starlight asides: note, tip, note, caution, danger. Starlight's own `:::tip` asides keep
working. Starlight's remark-asides runs before a site's remark plugins, so the plugin emits the aside markup as raw
HTML around the content, with Starlight's classes.

## Starlight internals

The stylesheet and the overrides depend on markup that Starlight does not declare as API. A Starlight update that
changes one of these breaks the look, not the build: check them before widening the peer range.

| Where     | What the package relies on                                                                                                                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Variables | `--sl-color-*` (gray scale, accent, hairlines, text, `bg-nav`, `bg-sidebar`), `--sl-font`, `--sl-font-mono`, `--sl-nav-height`, `--sl-sidebar-width`, `--sl-content-width`, `--sl-content-pad-x`, `--sl-text-body`, `--sl-line-height`                                                                                   |
| Theme     | `data-theme="light"` / `"dark"` on `<html>` and the localStorage key `starlight-theme` (the switch writes both)                                                                                                                                                                                                          |
| Classes   | `light:sl-hidden` and `dark:sl-hidden` (the hero image of each theme)                                                                                                                                                                                                                                                    |
| Header    | `header.header` and the `.header` grid inside it (`grid-template-columns`, Starlight's private `--__sidebar-width`), its second `.sl-flex` child, `.right-group`, `.social-icons` (and its `::after` divider), `.site-title`, `site-search button[data-open-modal]` and its last child (the key hint)                    |
| Sidebar   | `.sidebar-pane`, `.sidebar-content` with `summary`, `.group-label .large`, `.caret`, `ul ul li` (the indent and the guide line) and `a[aria-current="page"]`                                                                                                                                                             |
| Content   | `.content-panel` (the first holds the page title), `.main-pane`, `.sl-container`, `[data-has-hero]`, `[data-has-sidebar][data-has-toc]`, `--sl-content-margin-inline`, `.sl-markdown-content`, `.not-content`, `.sl-heading-wrapper.level-h2` (its `h2` is inline), `.heading-wrapper .anchor-link`, the title id `_top` |
| Code      | Expressive Code's `.expressive-code`, `.frame` (the positioned box) and `pre[data-language]`                                                                                                                                                                                                                             |
| Callouts  | `.starlight-aside`, `--note`, `--tip`, `--caution`, `--danger`, `__title`, `__icon`, `__content`                                                                                                                                                                                                                         |
| Outline   | `starlight-toc` (`nav`, `h2`, `a[aria-current="true"]`), `mobile-starlight-toc`, `.right-sidebar`, `.right-sidebar-container`, `.right-sidebar-panel` with its `.sl-container`, the first entry linking `#_top`                                                                                                          |
| Footer    | `.pagination-links` (`.link-title`), `.meta`; the UI string keys `page.editLink`, `page.previousLink`, `page.nextLink`                                                                                                                                                                                                   |
| 404       | the config option `disable404Route`, `@astrojs/starlight/components/StarlightPage.astro`, the first `.content-panel` holding `h1#_top`                                                                                                                                                                                   |
| Overrides | the component names `Hero`, `SocialIcons`, `ThemeSelect`, `Footer`; `Astro.locals.starlightRoute.entry.data`; the default `SocialIcons.astro` and `Footer.astro` under `@astrojs/starlight/components/`                                                                                                                  |

`PAGE_TITLE_ID` (`_top`), the id of the page title, is not exported by Starlight: the Hero override keeps a copy.
