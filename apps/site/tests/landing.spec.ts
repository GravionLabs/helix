import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { componentGroups } from '../.vitepress/sidebar';

// The Angular demo lives at /demo/, next to the site but outside the VitePress app. A link to it without a
// `target` is intercepted by VitePress's client router, which finds no page and shows the site's 404 until
// the visitor reloads (#535).
const index = readFileSync(resolve(__dirname, '../../../docs/index.md'), 'utf8');
const componentIndex = readFileSync(
  resolve(__dirname, '../../../docs/components/README.md'),
  'utf8',
);
const frontMatter = /^---\n([\s\S]*?)\n---/.exec(index)?.[1] ?? '';

/** The `- theme: …` blocks of `hero.actions`, as `{ link, target }`. */
function heroActions(): { text: string; link: string; target?: string }[] {
  const actions = /\n {2}actions:\n([\s\S]*?)(?=\n\S)/.exec(`\n${frontMatter}`)?.[1] ?? '';
  return actions
    .split(/\n {4}- /)
    .filter(Boolean)
    .map((block) => {
      const field = (name: string) =>
        new RegExp(`(?:^|\\n) {0,6}${name}: (.+)`).exec(block)?.[1].trim();
      return { text: field('text') ?? '', link: field('link') ?? '', target: field('target') };
    });
}

describe('landing page', () => {
  it('states the number of helix-ui pages in the component index', () => {
    // Code and Testing are pages of other packages and entry points, not helix-ui components.
    const rows = componentGroups(componentIndex)
      .filter((g) => g.text !== 'Code' && g.text !== 'Testing')
      .flatMap((g) => g.items).length;
    const feature = /title: '@gravionlabs\/helix-ui'\n\s+details: (.+)/.exec(frontMatter)?.[1];
    expect(feature).toContain(`${rows} component pages`);
  });

  it('has one card with a link to an existing page per published package', () => {
    const projects = resolve(__dirname, '../../../projects');
    const published = readdirSync(projects)
      .map((dir) => resolve(projects, dir, 'package.json'))
      .filter((file) => existsSync(file))
      .map((file) => JSON.parse(readFileSync(file, 'utf8')) as { name: string; private?: boolean })
      .filter((pkg) => !pkg.private)
      .map((pkg) => pkg.name);
    const cards = (/\nfeatures:\n([\s\S]*)$/.exec(frontMatter)?.[1] ?? '').split(/^ {2}- /m);
    const titles = cards.filter(Boolean).map((card) => /title: '(.+)'/.exec(card)?.[1] ?? '');
    expect([...titles].sort()).toEqual([...published].sort());

    for (const card of cards.filter(Boolean)) {
      const link = /\n {4}link: \/(\S+)/.exec(card)?.[1] ?? '';
      const page = link.endsWith('/') ? `${link}README.md` : `${link}.md`;
      expect(link && existsSync(resolve(__dirname, '../../../docs', page)), card).toBe(true);
    }
  });

  it('has the hero actions the test reads', () => {
    expect(heroActions().map((a) => a.text)).toContain('Live demo');
  });

  it('opens the demo with target _self, so the router does not intercept it', () => {
    const toDemo = heroActions().filter((a) => /^\/demo(\/|$)/.test(a.link));
    expect(toDemo.length).toBeGreaterThan(0);
    for (const action of toDemo) expect(action.target).toBe('_self');
  });
});
