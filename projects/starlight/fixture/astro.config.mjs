// The fixture site of @gravionlabs/helix-starlight: Starlight with the plugin and every option set.
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import helixStarlight from '@gravionlabs/helix-starlight';
import { remarkGithubAlerts } from '@gravionlabs/helix-starlight/remark';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Astro 7 renders Markdown with Sätteri by default; remark plugins need the unified processor
  markdown: { processor: unified({ remarkPlugins: [remarkGithubAlerts] }) },
  integrations: [
    starlight({
      title: 'Helix Starlight',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/GravionLabs/helix' }],
      editLink: { baseUrl: 'https://github.com/GravionLabs/helix/edit/main/projects/starlight/fixture/' },
      sidebar: [{ label: 'Guide', items: ['guide/callouts', 'guide/code'] }],
      plugins: [
        helixStarlight({
          brand: '#0f766e',
          logo: './src/assets/logo.svg',
          nav: [
            { text: 'Guide', link: '/guide/callouts/' },
            { text: 'Changelog', link: 'https://github.com/GravionLabs/helix/releases' },
          ],
          footer: 'Released under the MIT license.',
        }),
      ],
    }),
  ],
});
