import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The stylesheets of @gravionlabs/helix-app/web (#1737). `web.css` holds every rule of the layout, so it is built
// here and its cascade is resolved against the markup of the layout.
const ROOT = resolve(__dirname, '../..');
const STYLES = join(ROOT, 'projects/app/styles');
const tailwind = join(ROOT, 'node_modules/.bin/tailwindcss');

let dir = '';
/** The built `web.css` with flat rules (`--optimize`), as jsdom reads no nesting. */
let css = '';
let globals = '';

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'web-css-'));
  const build = (name: string) => {
    const out = join(dir, name);
    execFileSync(tailwind, ['-i', join(STYLES, name), '-o', out, '--optimize'], {
      cwd: ROOT,
      stdio: 'pipe',
    });
    return readFileSync(out, 'utf8');
  };
  css = build('web.css');
  globals = build('web-globals.css');
}, 120_000);

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

const MARKUP = `
<div class="layout-wrapper layout-static">
  <hx-nav-rail class="hx-nav-rail">
    <aside class="helix-nav-rail">
      <div class="helix-nav-rail-brand">
        <a>
          <hx-mark class="hx-mark"><svg></svg></hx-mark>
          <span><svg id="brand-icon" width="120" height="24"></svg></span>
        </a>
      </div>
      <div class="helix-nav-rail-footer"></div>
    </aside>
  </hx-nav-rail>
  <div class="layout-main-container">
    <div class="layout-panel">
      <hx-topbar class="hx-topbar">
        <div class="layout-topbar">
          <hx-alert-action class="hx-alert-action"></hx-alert-action>
          <hx-dark-mode-action class="hx-dark-mode-action">
            <button class="layout-topbar-action">
              <hx-web-icon id="dark-mode-icon" class="hx-web-icon"><svg></svg></hx-web-icon>
            </button>
          </hx-dark-mode-action>
          <hx-configurator-action class="hx-configurator-action">
            <button class="layout-topbar-action">
              <hx-web-icon id="palette-icon" class="hx-web-icon"><svg></svg></hx-web-icon>
            </button>
          </hx-configurator-action>
          <button class="layout-topbar-action layout-menu-button">
            <hx-web-icon id="menu-icon" class="hx-web-icon"><i id="app-icon"></i></hx-web-icon>
          </button>
        </div>
      </hx-topbar>
      <div class="layout-main"></div>
    </div>
  </div>
  <hx-status-bar class="hx-status-bar"></hx-status-bar>
</div>`;

/** The declarations that apply to `selector` at `width`: media queries, specificity, then source order. */
function cascade(selector: string, width: number, classes = ''): Record<string, string> {
  const { window } = new JSDOM(`<style>${css.replace(/@layer[^{};]*;/g, '')}</style>${MARKUP}`);
  const wrapper = window.document.querySelector('.layout-wrapper') as Element;
  if (classes) wrapper.classList.add(...classes.split(' '));
  const element = window.document.querySelector(selector) as Element;
  const matches = (media: string) => {
    const range =
      media.match(/width\s*(<=|>=)\s*(\d+)px/) ?? media.match(/(max|min)-width:\s*(\d+)px/);
    if (!range) return false;
    return ['<=', 'max'].includes(range[1]) ? width <= Number(range[2]) : width >= Number(range[2]);
  };
  // Classes, attributes and pseudo-classes, then types; no ids in these sheets.
  const specificity = (s: string) =>
    (s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):[\w-]+/g)?.length ?? 0) * 1000 +
    (s.match(/(?:^|[\s>+~])[a-z][\w-]*/g)?.length ?? 0);
  const found: { weight: number; style: CSSStyleDeclaration }[] = [];
  const visit = (rules: CSSRuleList): void => {
    for (const rule of Array.from(rules) as (CSSStyleRule & CSSMediaRule)[]) {
      if (rule.media) {
        if (matches(rule.media.mediaText)) visit(rule.cssRules);
      } else if (rule.selectorText) {
        const weights = rule.selectorText
          .split(/,(?![^(]*\))/)
          .map((s) => s.trim())
          .filter((s) => {
            try {
              return !s.includes('::') && element.matches(s);
            } catch {
              return false;
            }
          })
          .map(specificity);
        if (weights.length) found.push({ weight: Math.max(...weights), style: rule.style });
      }
    }
  };
  for (const sheet of Array.from(window.document.styleSheets)) visit(sheet.cssRules);
  const result: Record<string, string> = {};
  for (const { style } of found.sort((a, b) => a.weight - b.weight)) {
    for (const property of Array.from(style)) result[property] = style.getPropertyValue(property);
  }
  return result;
}

describe('web.css: overlay nav rail below 992px', () => {
  // jsdom stores shorthands as their longhands.
  const flush = (style: Record<string, string>) => {
    expect([style['top'], style['bottom'], style['left']]).toEqual(['0px', '0px', '0px']);
    for (const corner of ['top-left', 'top-right', 'bottom-right', 'bottom-left']) {
      expect(style[`border-${corner}-radius`]).toBe('0px');
    }
    expect(['top', 'right', 'bottom', 'left'].map((side) => style[`border-${side}-width`])).toEqual(
      ['0px', '1px', '0px', '0px'],
    );
  };

  it('moves the closed rail fully off screen, flush with the window', () => {
    const style = cascade('aside', 991);
    flush(style);
    expect(style['transform']).toContain('-100%');
  });

  it('shows the open rail flush with the window', () => {
    const style = cascade('aside', 500, 'layout-mobile-active');
    flush(style);
    expect(style['transform']).toMatch(/^translate(X)?\(0(px)?\)$/);
  });

  it('keeps the inset rail from 992px on', () => {
    const style = cascade('aside', 992);
    expect(style['top']).toBe('var(--helix-panel-gap)');
    expect(style['left']).toBe('var(--helix-panel-gap)');
  });
});

describe('web.css: frame', () => {
  // Read as text: jsdom does not split a shorthand with `var()` into its longhands.
  it('gives the content below the top bar the same gap as the content next to the nav rail', () => {
    const flat = css.replace(/\s+/g, ' ');
    const rule = (selector: string) =>
      flat.match(new RegExp(`(?:^|[{}] ?)\\${selector} \\{([^{}]*)\\}`))?.[1] ?? '';
    // Horizontal: rail edge, then the container's panel gap, the panel border, the main padding.
    expect(rule('.layout-main-container')).toContain('padding: var(--helix-panel-gap)');
    expect(rule('.layout-panel')).toContain('border: var(--helix-panel-border-width) solid');
    expect(rule('.layout-main')).toContain('padding: var(--helix-layout-gap)');
    // Vertical: the same three terms between the top bar and the content.
    expect(rule('.layout-main').replace(/\s/g, '')).toContain(
      'padding-top:calc(var(--helix-panel-gap)+var(--helix-panel-border-width)+var(--helix-layout-gap))',
    );
  });

  it('stacks the top bar above the page content, so its panels are not covered', () => {
    const style = cascade('hx-topbar', 1024);
    expect(style['position']).toBe('relative');
    expect(Number(style['z-index'])).toBeGreaterThan(0);
  });

  it('gives the alert action a compact square', () => {
    const style = cascade('hx-alert-action', 1024);
    expect(style['width']).toBe('var(--helix-control-height, 32px)');
    expect(style['height']).toBe('var(--helix-control-height, 32px)');
  });

  it('sizes an own icon of a top bar action on its host, so one action can size it larger', () => {
    expect(cascade('#menu-icon', 1024)['font-size']).toBe('1.25rem');
    expect(cascade('#dark-mode-icon', 1024)['font-size']).toBe('1.4rem');
    expect(cascade('#palette-icon', 1024)['font-size']).toBe('1.4rem');
    // The svg is 1em and an icon class of the app inherits: neither may get a size of its own.
    expect(cascade('#dark-mode-icon svg', 1024)['font-size']).toBeUndefined();
    expect(cascade('#palette-icon svg', 1024)['font-size']).toBeUndefined();
    expect(cascade('#app-icon', 1024)['font-size']).toBe('inherit');
  });

  it('sizes the default mark, but leaves an inline SVG of the app at its own size', () => {
    expect(cascade('hx-mark svg', 1024)).toMatchObject({ width: '1.75rem', height: '1.75rem' });
    const icon = cascade('#brand-icon', 1024);
    expect(icon['width']).toBeUndefined();
    expect(icon['height']).toBeUndefined();
  });

  it('aligns the collapse button to the inline end of the rail', () => {
    expect(cascade('.helix-nav-rail-footer', 1024)['justify-content']).toBe('flex-end');
  });

  it('puts the status bar at the foot of the frame, as high as the frame leaves room for', () => {
    const style = cascade('hx-status-bar', 1024);
    expect(style['position']).toBe('fixed');
    expect(style['height']).toBe('var(--helix-status-bar-height)');
  });

  it('carries the page rules in web-globals.css only', () => {
    expect(globals).toMatch(/body\s*\{/);
    expect(globals).toMatch(/font-size:\s*14px/);
    expect(css).not.toContain('-moz-osx-font-smoothing');
  });
});

describe('the stylesheet split (ADR 0041)', () => {
  it.each(['styles.css', 'workbench.css'])(
    'keeps every rule of the web layout out of %s',
    (name) => {
      const sheet = readFileSync(join(STYLES, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(sheet).not.toMatch(
        /\.(layout-|helix-nav-rail|helix-search-action|alert-badge|hx-(web|topbar|nav-rail|footer|mark|alert-action|dark-mode-action|search-action))/,
      );
    },
  );

  it('builds and exports web.css and web-globals.css', () => {
    const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    for (const file of ['web.css', 'web-globals.css']) {
      expect(scripts['build:lib:css:web']).toContain(`-o dist/app/${file}`);
      expect(scripts['build:lib']).toMatch(new RegExp(`add-css-export\\.mjs dist/app .*${file}`));
    }
    expect(scripts['build:lib']).toContain('pnpm build:lib:css:web');
  });
});

// The swatches of the configurator get their colour by attribute, so their values are written into web.css.
describe('web.css: the swatches of the configurator', () => {
  const sheet = () => readFileSync(join(STYLES, 'web.css'), 'utf8');

  it('show step 500 of every surface scale of helix-ui', () => {
    const source = readFileSync(join(ROOT, 'projects/ui/src/lib/theme/surfaces.ts'), 'utf8');
    const scales = [...source.matchAll(/(\w+): \{[^}]*?\b500: '(#[0-9a-fA-F]+)'/g)];
    expect(scales).toHaveLength(8);
    for (const [, name, colour] of scales) {
      expect(sheet()).toContain(
        `.hx-swatch[data-surface="${name}"] {\n  background-color: ${colour};`,
      );
    }
  });

  it('show step 500 of every primary colour, noir in the colour of the text', () => {
    const source = readFileSync(join(ROOT, 'projects/ui/src/lib/theme/theme.ts'), 'utf8');
    const list = source.match(/HX_PRIMARY_COLORS = \[([^\]]*)\]/)?.[1] ?? '';
    const names = [...list.matchAll(/'(\w+)'/g)].map((m) => m[1]).filter((name) => name !== 'noir');
    expect(names).toHaveLength(16);
    for (const name of names) {
      expect(sheet()).toContain(
        `.hx-swatch[data-primary="${name}"] {\n  background-color: var(--h-${name}-500);`,
      );
    }
    expect(sheet()).toContain(
      '.hx-swatch[data-primary="noir"] {\n  background-color: var(--text-color);',
    );
  });
});
