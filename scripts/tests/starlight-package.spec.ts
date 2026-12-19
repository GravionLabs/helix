import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script without types
import { buildStarlight } from '../build-starlight.mjs';

const src = 'projects/starlight';
const pkg = JSON.parse(readFileSync(join(src, 'package.json'), 'utf8'));

describe('@gravionlabs/helix-starlight package', () => {
  let tmp: string | undefined;
  afterEach(() => tmp && rmSync(tmp, { recursive: true, force: true }));

  it('declares a plain-file package with the tested Astro and Starlight as peers', () => {
    expect(pkg.name).toBe('@gravionlabs/helix-starlight');
    expect(pkg.type).toBe('module');
    expect(pkg.publishConfig).toEqual({ access: 'public' });
    expect(pkg.repository.directory).toBe('projects/starlight');
    expect(pkg.peerDependencies).toEqual({ astro: '^7', '@astrojs/starlight': '~0.43' });
    expect(pkg.exports['.']).toEqual({ types: './index.d.ts', default: './index.mjs' });
    expect(pkg.scripts).toBeUndefined();
  });

  it('lists every file the exports and the components import in `files`', () => {
    const shipped = (path: string) =>
      pkg.files.some((f: string) => path === f || path.startsWith(`${f}/`));
    const targets = Object.values(pkg.exports).flatMap((e) =>
      typeof e === 'string' ? [e] : Object.values(e as Record<string, string>),
    );
    // npm always packs package.json
    for (const target of targets.filter((t) => t !== './package.json'))
      expect(shipped(target.replace(/^\.\//, '').replace(/\/\*$/, ''))).toBe(true);
    for (const file of ['index.d.ts', 'virtual.d.ts', 'README.md', 'LICENSE-MIT', 'LICENSE-APACHE'])
      expect(shipped(file)).toBe(true);
    expect(pkg.files).not.toContain('fixture');
  });

  it('build copies the package without the fixture and node_modules', async () => {
    tmp = mkdtempSync(join(tmpdir(), 'helix-starlight-'));
    const out = join(tmp, 'starlight');
    buildStarlight(src, out);
    expect(readdirSync(out).sort()).toEqual(
      readdirSync(src)
        .filter((f) => f !== 'fixture' && f !== 'node_modules')
        .sort(),
    );
    for (const file of pkg.files) expect(existsSync(join(out, file)), file).toBe(true);
    for (const name of ['Hero', 'SocialIcons', 'ThemeSelect', 'Footer']) {
      expect(existsSync(join(out, 'components', `${name}.astro`))).toBe(true);
    }
    expect(existsSync(join(out, 'styles', 'vitepress.css'))).toBe(true);
    expect(existsSync(join(out, 'routes', '404.astro'))).toBe(true);
    const remark = await import(pathToFileURL(join(out, 'remark.mjs')).href);
    expect(typeof remark.remarkGithubAlerts).toBe('function');
  });

  it('hides the header nav group below 50rem, where Starlight keeps its links in the mobile menu (#1642)', () => {
    const css = readFileSync(join(src, 'styles', 'vitepress.css'), 'utf8');
    // the theme's own `display: flex` must not win below the Starlight md breakpoint
    expect(css).toMatch(
      /@media \(width < 50rem\)\s*\{\s*\.header \.right-group\s*\{\s*display:\s*none;?\s*\}\s*\}/,
    );
  });

  it('build:lib builds it into dist/starlight', () => {
    const root = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(root.scripts['build:lib:starlight']).toBe('node scripts/build-starlight.mjs');
    expect(root.scripts['build:lib']).toMatch(/pnpm build:lib:starlight\b/);
  });
});

describe('the plugin', () => {
  const load = async () => import(pathToFileURL(join(src, 'index.mjs')).href);

  /** Runs `config:setup` of the plugin on a user config and returns what it changes. */
  async function setup(options: object, config: Record<string, unknown> = {}) {
    const plugin = (await load()).default(options);
    const updates: Record<string, unknown>[] = [];
    const integrations: { hooks: Record<string, (arg: unknown) => void> }[] = [];
    plugin.hooks['config:setup']({
      config,
      updateConfig: (u: Record<string, unknown>) => updates.push(u),
      addIntegration: (i: (typeof integrations)[0]) => integrations.push(i),
    });
    return { update: Object.assign({}, ...updates), integrations };
  }

  it('registers the overrides and the stylesheet before the site’s own', async () => {
    const { update } = await setup(
      {},
      { components: { Footer: './Mine.astro' }, customCss: ['./site.css'] },
    );
    expect(update.components).toEqual({
      Hero: '@gravionlabs/helix-starlight/components/Hero.astro',
      SocialIcons: '@gravionlabs/helix-starlight/components/SocialIcons.astro',
      ThemeSelect: '@gravionlabs/helix-starlight/components/ThemeSelect.astro',
      Footer: './Mine.astro',
    });
    expect(update.customCss).toEqual([
      '@gravionlabs/helix-starlight/styles/vitepress.css',
      './site.css',
    ]);
    expect(update.head).toBeUndefined();
    expect(update.expressiveCode).toMatchObject({ themes: ['github-dark', 'github-light'] });
  });

  it('keeps an Expressive Code config and a table of contents of the site', async () => {
    const { update } = await setup({}, { expressiveCode: false, tableOfContents: false });
    expect(update).not.toHaveProperty('expressiveCode');
    expect(update).not.toHaveProperty('tableOfContents');
  });

  it('sets the logo and the brand color', async () => {
    const { update } = await setup({
      logo: './logo.svg',
      brand: { light: '#0f766e', dark: '#5eead4' },
    });
    expect(update.logo).toEqual({ src: './logo.svg' });
    const [style] = update.head as { tag: string; content: string }[];
    expect(style.tag).toBe('style');
    expect(style.content).toMatch(
      /^:root\{--helix-brand-1:#0f766e;.*--helix-brand-dark-1:#5eead4;/,
    );
  });

  it('refuses a brand color that would end the style element', async () => {
    const { brandCss } = await load();
    expect(() => brandCss('red;}</style><script>')).toThrow(/must be a CSS color/);
    expect(brandCss(undefined)).toBeNull();
  });

  it('serves the nav links and the footer through the virtual module', async () => {
    const nav = [{ text: 'Guide', link: '/guide/' }];
    const { integrations } = await setup({ nav, footer: 'MIT' });
    let vite:
      | { plugins: { resolveId: (id: string) => string; load: (id: string) => string }[] }
      | undefined;
    integrations[0].hooks['astro:config:setup']({
      updateConfig: (c: { vite: typeof vite }) => (vite = c.vite),
      injectRoute: () => {},
    });
    const [plugin] = vite!.plugins;
    const id = plugin.resolveId('virtual:helix-starlight/config');
    expect(plugin.load(id)).toBe(`export default ${JSON.stringify({ nav, footer: 'MIT' })};`);
  });

  /** Runs the Astro hook of the plugin's integration and returns the routes it injects. */
  function injectedRoutes(integrations: { hooks: Record<string, (arg: unknown) => void> }[]) {
    const routes: { pattern: string; entrypoint: string; prerender?: boolean }[] = [];
    integrations[0].hooks['astro:config:setup']({
      updateConfig: () => {},
      injectRoute: (r: (typeof routes)[0]) => routes.push(r),
    });
    return routes;
  }

  it("replaces Starlight's 404 route with the VitePress page", async () => {
    const { update, integrations } = await setup({});
    expect(update.disable404Route).toBe(true);
    expect(injectedRoutes(integrations)).toEqual([
      {
        pattern: '404',
        entrypoint: '@gravionlabs/helix-starlight/routes/404.astro',
        prerender: true,
      },
    ]);
  });

  it('injects no 404 page when the site turned off Starlight’s own', async () => {
    const { update, integrations } = await setup({}, { disable404Route: true });
    expect(update).not.toHaveProperty('disable404Route');
    expect(injectedRoutes(integrations)).toEqual([]);
  });

  it('injects the English footer strings of VitePress', async () => {
    const plugin = (await load()).default({});
    const injected: Record<string, Record<string, string>>[] = [];
    plugin.hooks['i18n:setup']({
      injectTranslations: (t: (typeof injected)[0]) => injected.push(t),
    });
    expect(injected).toEqual([
      {
        en: {
          'page.editLink': 'Edit this page on GitHub',
          'page.previousLink': 'Previous page',
          'page.nextLink': 'Next page',
        },
      },
    ]);
  });

  it('refuses a nav link without text or link', async () => {
    await expect(setup({ nav: [{ text: 'Guide' }] })).rejects.toThrow(/nav\[0\]/);
  });
});

describe('remarkGithubAlerts', () => {
  it('turns an alert blockquote into a Starlight aside and leaves other quotes', async () => {
    const { remarkGithubAlerts } = await import(pathToFileURL(join(src, 'remark.mjs')).href);
    const text = (value: string) => ({ type: 'paragraph', children: [{ type: 'text', value }] });
    const tree = {
      type: 'root',
      children: [
        { type: 'blockquote', children: [text('[!WARNING]\nMind the gap.')] },
        { type: 'blockquote', children: [text('A plain quote.')] },
      ],
    };
    remarkGithubAlerts()(tree);
    expect(tree.children.map((n) => n.type)).toEqual(['html', 'paragraph', 'html', 'blockquote']);
    expect((tree.children[0] as unknown as { value: string }).value).toContain(
      'starlight-aside--caution',
    );
    expect(tree.children[1]).toEqual(text('Mind the gap.'));
  });
});
