# @gravionlabs/helix-starlight

The look of the VitePress default theme for [Astro Starlight](https://starlight.astro.build) sites, as a Starlight
plugin: the VitePress colors and Inter, the header order, sidebar, outline, callouts, code blocks, the home hero with
feature cards and the light/dark switch.

```sh
npm install @gravionlabs/helix-starlight
```

```js
// astro.config.mjs
import starlight from '@astrojs/starlight';
import helixStarlight from '@gravionlabs/helix-starlight';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [
    starlight({
      title: 'My docs',
      plugins: [
        helixStarlight({
          brand: '#0f766e',
          logo: './src/assets/logo.svg',
          nav: [{ text: 'Guide', link: '/guide/' }],
          footer: 'Released under the MIT license.',
        }),
      ],
    }),
  ],
});
```

## Wide hero media

Starlight's `hero.image` with `html` (a video, a picture) is wide media: from 50rem the hero has two columns, the
text and the media, about as wide as each other, and a direct `img`, `video` or `picture` child fills its column.
Below 50rem the media stands under the buttons in full width. The `file` and `dark`/`light` shapes stay a small image.

```md
---
title: My docs
template: splash
hero:
  image:
    html: '<video src="/tour.mp4" poster="/tour.png" muted loop playsinline controls></video>'
---
```

The html can also come from a route middleware (Starlight's `defineRouteMiddleware`) that sets
`starlightRoute.entry.data.hero.image`; the theme renders it the same way. A script the media needs (autoplay, for
example) is the page's own.

## Showcase hero

Two opt-in keys of `vpHero` give the home hero the look of a product page: `backdrop: true` lays a full-width backdrop
mixed from the `brand` color behind it (a gradient, a grid that fades to the left, a glow behind the media), and
`frame: true` draws the wide media in a window frame (a title bar with three dots, a hairline, a shadow). One picture
per theme: give them Starlight's `dark:sl-hidden` and `light:sl-hidden` classes, as below.

```md
---
template: splash
hero:
  image:
    html: >-
      <img class="dark:sl-hidden" src="/hero-light.png" alt="The app">
      <img class="light:sl-hidden" src="/hero-dark.png" alt="The app">
vpHero:
  name: My app
  text: What it is, in one line
  backdrop: true
  frame: true
---
```

`astro` (7) and `@astrojs/starlight` (0.43) are peer dependencies. The options, the home page front matter, GitHub
alerts and the Starlight internals the stylesheet depends on: see
[docs/HELIX-STARLIGHT.md](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-STARLIGHT.md).
