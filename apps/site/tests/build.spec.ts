import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';

const site = resolve(__dirname, '..');
const repo = resolve(site, '../..');
const astro = join(
  dirname(createRequire(import.meta.url).resolve('astro/package.json')),
  'bin/astro.mjs',
);
const run = promisify(execFile);

/** Every page of `docs`, at the address it had before: links from outside lead to them. */
function expectedPages(): string[] {
  const docs = join(repo, 'docs');
  const pages = readdirSync(docs, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.md'))
    .filter((file) => !/^(adr|migrations)\/|^CONTRIBUTING-/.test(file))
    .map((file) => file.replace(/README\.md$/, 'index.md').replace(/\.md$/, '.html'));
  return [...pages, '404.html'].sort();
}

describe('the built site', () => {
  const base = '/helix/';
  let out = '';
  const page = (file: string) => readFileSync(join(out, file), 'utf8');

  beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), 'helix-site-'));
    await run('pnpm', ['tokens:site'], { cwd: repo });
    // Vitest sets `BASE_URL` and friends, which the build would take over instead of its own.
    const vitestOnly = ['BASE_URL', 'MODE', 'DEV', 'PROD', 'SSR', 'VITEST'];
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !vitestOnly.includes(name)),
    );
    await run(process.execPath, [astro, 'build', '--outDir', out], {
      cwd: site,
      env: { ...env, SITE_BASE: base, NODE_ENV: 'production' },
    });
  }, 300_000);

  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it('has every page at its path, and the files of docs/public', () => {
    const built = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => file.endsWith('.html') && !file.startsWith('pagefind'))
      .sort();
    expect(built).toEqual(expectedPages());
    expect(existsSync(join(out, 'favicon.ico'))).toBe(true);
    expect(existsSync(join(out, 'screenshots/inset-shell-light.png'))).toBe(true);
    expect(existsSync(join(out, 'pagefind/pagefind.js'))).toBe(true);
  });

  it('links pages without `.html`, under the base, with the edit link into docs/', () => {
    const button = page('components/button.html');
    expect(button).toContain(`href="${base}components/button-group"`);
    expect(button).not.toMatch(/href="\/helix\/[^"]*\.html/);
    expect(button).toContain(
      'https://github.com/GravionLabs/helix/edit/main/docs/components/button.md',
    );
  });

  it('shows the live example of the button page and the code that runs in it', () => {
    const button = page('components/button.html');
    expect(button).toContain(
      `<iframe class="example-frame" src="${base}demo/embed/?example=button/basic" title="Live example: button/basic" loading="lazy"></iframe>`,
    );
    for (const file of ['button-basic.ts', 'button-basic.html', 'button-basic.scss']) {
      expect(button).toMatch(new RegExp(`<code[^>]*>${file}</code>`));
    }
    for (const lang of ['ts', 'html', 'scss']) {
      expect(button).toContain(`data-language="${lang}"`);
    }
    expect(button).toContain('ButtonBasic');
  });

  it('has the nav links, the hero with the demo and the feature cards on the home page', () => {
    const home = page('index.html');
    for (const link of ['components', 'HELIX-APP#web-apps', 'THEMING', 'ROADMAP']) {
      expect(home).toContain(`href="${base}${link}"`);
    }
    expect(home).toContain(`href="${base}demo/"`);
    expect(home).toContain('VPHero');
    expect(home.match(/<a class="VPFeature"/g)).toHaveLength(10);
  });

  it("declares Starlight's layer order before every stylesheet, as Starlight does", () => {
    const layers = join(site, 'node_modules/@astrojs/starlight/dist/style/layers.css');
    const order = readFileSync(layers, 'utf8').trim();
    const html = page('components/button.html');
    expect(html.indexOf(order)).toBeGreaterThan(-1);
    expect(html.indexOf(order)).toBeLessThan(html.indexOf('rel="stylesheet"'));
  });

  it('binds the brand to the Helix tokens', () => {
    expect(page('index.html')).toContain('--helix-brand-1:var(--h-primary-color)');
  });
});
