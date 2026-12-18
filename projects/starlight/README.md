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

`astro` (7) and `@astrojs/starlight` (0.43) are peer dependencies. The options, the home page front matter, GitHub
alerts and the Starlight internals the stylesheet depends on: see
[docs/HELIX-STARLIGHT.md](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-STARLIGHT.md).
