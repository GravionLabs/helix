// Builds the fixture site against the package source (workspace link to projects/starlight) and checks the HTML
// the plugin produces: the hero, the feature cards, the VitePress switch, the nav links and the footer of the
// options, the callouts, the footer strings, the 404 page and the stylesheet. The layout of the wide hero media is
// measured in Chromium (Playwright) against `astro preview`.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { build, preview } from 'astro';

const root = resolve(__dirname, '..');
const dist = join(root, 'dist');
const page = (path: string) => readFileSync(join(dist, path, 'index.html'), 'utf8');
/** The `<a>` element of a nav link, by its text. */
const navLink = (html: string, text: string) =>
  html.match(new RegExp(`<a class="VPNavBarMenuLink[^>]*>\\s*${text}[\\s\\S]*?</a>`))?.[0];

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
    expect(html).toMatch(/<div class="VPHero has-image"[^>]*>/);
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

describe('hero image', () => {
  /** The `<img>` tags of the hero image box. */
  const images = (html: string) =>
    html.match(/<div class="image"[^>]*>([\s\S]*?)<\/div>/)?.[1].match(/<img [^>]*>/g) ?? [];

  it('renders the dark and the light image, one hidden per theme', () => {
    const html = page('');
    expect(html).toMatch(/<div class="VPHero has-image"[^>]*>/);
    const [dark, light, ...rest] = images(html);
    expect(rest).toHaveLength(0);
    expect(dark).toMatch(/src="\/_astro\/hero-dark\.[^"]*\.svg"/);
    expect(dark).toContain('light:sl-hidden');
    expect(light).toMatch(/src="\/_astro\/logo\.[^"]*\.svg"/);
    expect(light).toContain('dark:sl-hidden');
    for (const img of [dark, light]) expect(img).toContain('alt="Helix logo"');
  });

  it('renders the image of `file` in both themes', () => {
    const [img, ...rest] = images(page('hero/file'));
    expect(rest).toHaveLength(0);
    expect(img).toMatch(/src="\/_astro\/logo\.[^"]*\.svg"/);
    expect(img).toContain('alt="One logo"');
    expect(img).not.toContain('sl-hidden');
  });

  it('adds nothing to a hero without an image', () => {
    const html = page('hero/plain');
    expect(html).toMatch(/<div class="VPHero"[^>]*>/);
    expect(html).not.toMatch(/has-image|<div class="image"/);
  });
});

describe('wide hero media (hero.image.html)', () => {
  let server: Awaited<ReturnType<typeof preview>>;
  let browser: Browser;

  beforeAll(async () => {
    server = await preview({ root, logLevel: 'error', server: { port: 0 } });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    await server?.stop();
  });

  /** The boxes of the hero, its actions and its media at a viewport width. */
  async function boxes(width: number) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      await page.goto(`http://localhost:${server.port}/hero/media/`);
      await page.locator('.VPHero .media img').evaluate((img: HTMLImageElement) => img.decode());
      const box = async (selector: string) => {
        const b = await page.locator(selector).boundingBox();
        if (!b) throw new Error(`${selector} has no box`);
        return b;
      };
      return {
        hero: await box('.VPHero'),
        main: await box('.VPHero .main'),
        actions: await box('.VPHero .actions'),
        media: await box('.VPHero .media img'),
      };
    } finally {
      await page.close();
    }
  }

  it('puts the html into the hero, with the wide-media class and not as an image', () => {
    const html = page('hero/media');
    expect(html).toMatch(/<div class="VPHero has-media"[^>]*>/);
    expect(html).toMatch(
      /<div class="media"[^>]*><img src="\/hero-media\.svg" alt="App tour" width="1600" height="900"><\/div>/,
    );
    expect(html).not.toMatch(/has-image|<div class="image"/);
  });

  it('stands right of the text and at least 500 px wide at 1440 px', async () => {
    const { main, media } = await boxes(1440);
    expect(media.x).toBeGreaterThanOrEqual(main.x + main.width);
    expect(media.width).toBeGreaterThanOrEqual(500);
  });

  it('stands below the actions and as wide as the content at 390 px', async () => {
    const { hero, actions, media } = await boxes(390);
    expect(media.y).toBeGreaterThanOrEqual(actions.y + actions.height);
    expect(media.x).toBeCloseTo(hero.x, 0);
    expect(media.width).toBeCloseTo(hero.width, 0);
  });
});

describe('showcase hero (vpHero.backdrop, vpHero.frame)', () => {
  let server: Awaited<ReturnType<typeof preview>>;
  let browser: Browser;

  beforeAll(async () => {
    server = await preview({ root, logLevel: 'error', server: { port: 0 } });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    await server?.stop();
  });

  /** What the showcase page shows at a viewport width and color scheme. */
  async function look(width: number, colorScheme: 'light' | 'dark' = 'dark') {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme });
    try {
      await page.goto(`http://localhost:${server.port}/hero/showcase/`);
      await page
        .locator('.VPHero .media img:visible')
        .evaluate((img: HTMLImageElement) => img.decode());
      return await page.evaluate(() => {
        const backdrop = document.querySelector('.VPHero .backdrop')!;
        const media = document.querySelector('.VPHero .media')!;
        const shown = [...media.querySelectorAll('img')].filter(
          (i) => getComputedStyle(i).display !== 'none',
        );
        const img = shown[0];
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          backdrop: backdrop.getBoundingClientRect().toJSON() as DOMRect,
          backdropImage: getComputedStyle(backdrop).backgroundImage,
          mediaShadow: getComputedStyle(media).boxShadow,
          mediaRadius: getComputedStyle(media).borderTopLeftRadius,
          titleBar: parseFloat(getComputedStyle(media, '::before').height),
          imgTop: img.getBoundingClientRect().top - media.getBoundingClientRect().top,
          shown: shown.map((i) => i.getAttribute('src')),
        };
      });
    } finally {
      await page.close();
    }
  }

  it('marks the hero and renders the backdrop as a decoration', () => {
    const html = page('hero/showcase');
    expect(html).toMatch(/<div class="VPHero has-media has-backdrop has-frame"[^>]*>/);
    expect(html).toMatch(/<div class="backdrop"[^>]*aria-hidden="true"[^>]*>/);
  });

  it('adds neither to a hero without the keys', () => {
    for (const path of ['', 'hero/media', 'hero/plain']) {
      const html = page(path);
      expect(html).not.toContain('has-backdrop');
      expect(html).not.toContain('has-frame');
      expect(html).not.toContain('class="backdrop"');
    }
  });

  for (const width of [390, 1440]) {
    it(`spans the viewport without a horizontal scrollbar at ${width} px`, async () => {
      const { scrollWidth, clientWidth, backdrop, backdropImage } = await look(width);
      expect(scrollWidth).toBe(clientWidth);
      expect(backdrop.x).toBeLessThanOrEqual(0);
      expect(backdrop.x + backdrop.width).toBeGreaterThanOrEqual(clientWidth);
      expect(backdropImage).toContain('radial-gradient');
    });
  }

  it('draws the media in a window frame, the picture below the title bar', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { mediaShadow, mediaRadius, titleBar, imgTop } = await look(1440, scheme);
      expect(mediaShadow).not.toBe('none');
      expect(mediaRadius).toBe('12px');
      expect(titleBar).toBe(28);
      expect(imgTop).toBeGreaterThanOrEqual(28);
    }
  });

  it('shows the picture of the current theme only', async () => {
    expect((await look(1440, 'light')).shown).toEqual(['/hero-media.svg']);
    expect((await look(1440, 'dark')).shown).toEqual(['/hero-media-dark.svg']);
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
        /<a class="VPNavBarMenuLink[^"]*" href="https:\/\/github.com\/GravionLabs\/helix\/releases"[^>]*>Changelog<svg/,
      );
      expect(html).toMatch(
        /<a [^>]*class="site-title[^"]*"[^>]*>\s*<img [^>]*src="\/_astro\/logo\.[^"]*\.svg"/,
      );
    },
  );

  it('marks an external nav link with the arrow and opens it in a new tab, not an internal one', () => {
    const html = page('guide/code');
    const external = navLink(html, 'Changelog');
    expect(external).toMatch(/target="_blank"/);
    expect(external).toMatch(/rel="noreferrer"/);
    expect(external).toMatch(/<svg class="external"[^>]*aria-hidden="true"/);
    const internal = navLink(html, 'Guide');
    expect(internal).toBeDefined();
    expect(internal).not.toContain('class="external"');
    expect(internal).not.toContain('target=');
  });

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

  it('labels the code block with its language (data-language, shown by the stylesheet)', () => {
    expect(page('guide/code')).toMatch(/<pre data-language="ts">/);
    expect(css()).toMatch(
      /\.expressive-code pre\[data-language\]:{1,2}before\{content:attr\(data-language\)/,
    );
  });

  it('has the VitePress footer strings: edit link, previous page and next page', () => {
    const code = page('guide/code');
    expect(code).toMatch(
      /<a href="https:\/\/github.com\/GravionLabs\/helix\/edit\/main\/[^"]*code.md"[^>]*>[\s\S]*?Edit this page on GitHub/,
    );
    expect(code).toMatch(/>Previous page<br/);
    expect(code).not.toMatch(/>Edit page</);
    expect(page('guide/callouts')).toMatch(/>Next page<br/);
  });
});

describe('404 page', () => {
  const notFound = () => readFileSync(join(dist, '404.html'), 'utf8');

  it("is the VitePress page, not Starlight's", () => {
    const html = notFound();
    expect(html).toMatch(/<h1 id="_top"[^>]*>404<\/h1>/);
    expect(html).toMatch(/<p class="title"[^>]*>PAGE NOT FOUND<\/p>/);
    expect(html).toMatch(
      /<blockquote class="quote"[^>]*>\s*But if you don't change your direction/,
    );
    expect(html).toMatch(/<a class="link" href="\/"[^>]*>Take me home<\/a>/);
    expect(html).not.toContain('Check the URL or try using the search bar');
  });

  it('keeps the site frame (nav links, switch) and the footer message, and stays out of the search index', () => {
    const html = notFound();
    expect(html).toMatch(/<nav class="VPNavBarMenu" aria-label="Main"/);
    expect(html).toMatch(/<button class="VPSwitch"/);
    expect(html).toMatch(/<p class="message"[^>]*>Released under the MIT license.<\/p>/);
    expect(html).not.toContain('data-pagefind-body');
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
