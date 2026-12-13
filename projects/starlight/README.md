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

`astro` (7) and `@astrojs/starlight` (0.43) are peer dependencies. The options, the home page front matter, GitHub
alerts and the Starlight internals the stylesheet depends on: see
[docs/HELIX-STARLIGHT.md](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-STARLIGHT.md).
