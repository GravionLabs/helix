import { describe, expect, it } from 'vitest';
import {
  buildComponents,
  readmeOf,
  undefinedClasses,
  undefinedVariables,
} from '../design-system/bundle.mjs';
import { classesOf, PREVIEWS } from '../design-system/previews.mjs';

describe('stylesheets', () => {
  it('bundle the compiled helix-ui stylesheets of every previewed component', async () => {
    const css = (await buildComponents())['components/bundle.css'];
    expect(css).toContain('.hx-button');
    expect(css).toContain('var(--h-button-primary-background)');
    expect(css).not.toMatch(/\.h-button\b/);
  });

  it('bundle the web layout and frame chrome as global desktop CSS', async () => {
    const css = (await buildComponents())['components/bundle.css'];
    expect(css).toContain('.helix-nav-rail');
    expect(css).toContain('.hx-app-shell');
    expect(css).toContain('--helix-nav-width:');
    // Angular's encapsulation selectors mean nothing here, and a narrow card must not hide the rail
    expect(css).not.toMatch(/^:host\b|::ng-deep|width <= 991px/m);
    // the page globals of the desktop frame would restyle every other preview
    expect(css).not.toContain('::-webkit-scrollbar-thumb');
  });

  it('reports a shell class that no stylesheet defines', () => {
    const files = { 'components/bundle.css': '' };
    expect(undefinedClasses(files)['Shell']).toContain('helix-nav-rail');
  });
});

describe('previews', () => {
  it('have unique ASCII identifier names and a summary sentence each', () => {
    const names = PREVIEWS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const p of PREVIEWS) {
      expect(p.name).toMatch(/^[A-Za-z][A-Za-z0-9]*$/);
      expect(p.summary).toMatch(/\.$/);
      expect(readmeOf(p).startsWith(`${p.summary}\n`)).toBe(true);
    }
  });

  it('cover the overlay, menu and tab families', () => {
    const names = PREVIEWS.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(['Dialog', 'Popover', 'Menu', 'Tabs']));
  });

  it('cover the data table, the shell chrome and the desktop frame', () => {
    const names = PREVIEWS.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(['DataTable', 'Shell', 'AppShell']));
  });

  it('render hx- markup', () => {
    for (const p of PREVIEWS) expect(classesOf(p.body).size).toBeGreaterThan(0);
  });
});

describe('buildComponents', () => {
  it('writes a self-consistent bundle', async () => {
    const files = await buildComponents();
    const css = files['components/bundle.css'];
    expect(css).toContain('html{font-size:14px}');
    expect(css).toMatch(/:root,:host\{--h-/);
    expect(css).toContain('[data-theme="dark"]');
    expect(css).not.toMatch(/dt\('/);
    expect(css).not.toMatch(/<\/style/i);
    expect(css.length).toBeLessThan(2 * 1024 * 1024);
    expect(undefinedClasses(files)).toEqual({});
    expect(undefinedVariables(css)).toEqual([]);
  });

  it('writes each preview with the @dsCard marker on line 1 and nothing the frame forbids', async () => {
    const files = await buildComponents();
    for (const p of PREVIEWS) {
      const html = files[`components/${p.name}/preview.html`];
      expect(html.split('\n')[0]).toBe(
        `<!-- @dsCard group="${p.group}" height=${p.height} subtitle="${p.selector}" -->`,
      );
      expect(html).not.toMatch(/<(iframe|frame|object|embed|portal|noscript|script)\b/i);
      expect(html.length).toBeLessThan(256 * 1024);
      expect(files[`components/${p.name}/README.md`]).toContain('## Guidelines');
    }
  });
});
