// Builds the fixture site against the package source (workspace link to projects/starlight) and checks the HTML
// the plugin produces: the hero, the feature cards, the VitePress switch, the nav links and the footer of the
// options, the callouts and the stylesheet.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'astro';

const root = resolve(__dirname, '..');
const dist = join(root, 'dist');
const page = (path: string) => readFileSync(join(dist, path, 'index.html'), 'utf8');

/** The CSS files of the build, joined. */
function css(): string {
  const dir = join(dist, '_astro');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
}

beforeAll(async () => {
  await build({ root, logLevel: 'error' });
});

describe('home page (splash)', () => {
  it('renders the VitePress hero from vpHero and the actions', () => {
    const html = page('');
    expect(html).toMatch(/<div class="VPHero"[^>]*>/);
    expect(html).toMatch(/<h1 id="_top" class="heading"[^>]*>/);
    expect(html).toMatch(/<span class="name"[^>]*>Helix Starlight<\/span>/);
    expect(html).toMatch(/<span class="text"[^>]*>The VitePress look for Starlight<\/span>/);
    expect(html).toMatch(
      /<p class="tagline"[^>]*>One plugin, the brand color and the logo of your site.<\/p>/,
    );
    expect(html).toMatch(
      /<a class="VPButton brand" href="\/guide\/callouts\/"[^>]*>Get started<\/a>/,
    );
    expect(html).toMatch(/<a class="VPButton alt" href="https:\/\/github.com\/GravionLabs\/helix"/);
  });

  it('renders the feature cards, linked when they have a link', () => {
    const html = page('');
    expect(html.match(/class="VPFeature"/g)).toHaveLength(3);
    for (const title of ['Tokens', 'Components', 'Code']) {
      expect(html).toMatch(new RegExp(`<h2 class="title"[^>]*>${title}</h2>`));
    }
    expect(html).toMatch(/<a class="VPFeature" href="\/guide\/code\/"/);
  });

  it('shows the footer message of the options', () => {
    expect(page('')).toMatch(
      /<footer class="VPFooter"[^>]*><p class="message"[^>]*>Released under the MIT license.<\/p>/,
    );
  });
});

describe('every page', () => {
  it.each(['', 'guide/callouts', 'guide/code'])(
    '%s has the switch, the nav links and the logo',
    (path) => {
      const html = page(path);
      expect(html).toMatch(/<button class="VPSwitch" type="button" role="switch"/);
      expect(html).not.toContain('<starlight-theme-select');
      expect(html).toMatch(/<nav class="VPNavBarMenu" aria-label="Main"/);
      expect(html).toMatch(
        /<a class="VPNavBarMenuLink[^"]*" href="\/guide\/callouts\/"[^>]*>Guide<\/a>/,
      );
      expect(html).toMatch(
        /<a class="VPNavBarMenuLink[^"]*" href="https:\/\/github.com\/GravionLabs\/helix\/releases"[^>]*>Changelog<\/a>/,
      );
      expect(html).toMatch(
        /<a [^>]*class="site-title[^"]*"[^>]*>\s*<img [^>]*src="\/_astro\/logo\.[^"]*\.svg"/,
      );
    },
  );

  it('marks the nav link of the current section', () => {
    expect(page('guide/callouts')).toMatch(
      /class="VPNavBarMenuLink active[^"]*"[^>]*aria-current="page"/,
    );
    expect(page('guide/code')).not.toMatch(/VPNavBarMenuLink active/);
  });

  it('carries the brand color in the head', () => {
    expect(page('guide/code')).toMatch(/<style>:root\{--helix-brand-1:#0f766e;/);
  });
});

describe('content pages', () => {
  it('turns GitHub alerts into Starlight asides next to the Starlight ones', () => {
    const html = page('guide/callouts');
    expect(html).toContain('<aside class="starlight-aside starlight-aside--tip"');
    expect(html).toContain('<aside class="starlight-aside starlight-aside--caution"');
    expect(html).toMatch(/<aside [^>]*class="starlight-aside starlight-aside--note"/);
    expect(html).not.toContain('[!TIP]');
    expect(page('guide/code')).toContain('<aside class="starlight-aside starlight-aside--danger"');
  });

  it('keeps the table and the code block (Expressive Code, GitHub themes)', () => {
    expect(page('guide/callouts')).toMatch(/<table>[\s\S]*<code[^>]*>brand<\/code>/);
    const html = page('guide/code');
    expect(html).toContain('class="expressive-code');
    expect(html).toMatch(/<code[^>]*>code<\/code>/);
    // the foreground colors of github-dark and github-light, the two themes of the plugin
    expect(html).toContain('--0:#E1E4E8;--1:#24292E');
    expect(css()).toContain('var(--vp-code-block-bg)');
  });

  it("keeps Starlight's footer on content pages instead of the message", () => {
    expect(page('guide/code')).not.toContain('class="VPFooter');
  });
});

describe('stylesheet', () => {
  it('maps the VitePress tokens onto Starlight and loads Inter', () => {
    const all = css();
    expect(all).toContain('--vp-c-brand-1:var(--helix-brand-1,#3451b2)');
    expect(all).toMatch(/--sl-color-accent:var\(--vp-c-brand-1\)/);
    expect(all).toContain('Inter Variable');
  });
});
