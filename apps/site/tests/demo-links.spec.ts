import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEMO_ROUTES,
  demoLinkOf,
  demoLinksPlugin,
  demoRouteOf,
  GUIDE_DEMO_ROUTES,
  GUIDE_SECTION_DEMO_ROUTES,
} from '../.vitepress/demo-links';

const repo = resolve(__dirname, '../../..');

/** The routes of a demo section: `path: '<name>'` of each menu item, under `/<section>/`. */
function sectionRoutes(section: string, file: string): string[] {
  return [...readFileSync(resolve(repo, file), 'utf8').matchAll(/path:\s*'([^']+)'/g)].map(
    (m) => `${section}/${m[1]}`,
  );
}

const uikitRoutes = sectionRoutes(
  'uikit',
  'apps/helix-demo/src/app/pages/uikit/uikit-menu-items.ts',
);
const demoRoutes = [
  ...uikitRoutes,
  ...sectionRoutes('ag-grid', 'apps/helix-demo/src/app/pages/ag-grid/ag-grid-menu-items.ts'),
  ...sectionRoutes('charts', 'apps/helix-demo/src/app/pages/charts/charts-menu-items.ts'),
  ...sectionRoutes('app', 'apps/helix-demo/src/app/pages/app/app-menu-items.ts'),
  ...sectionRoutes('code', 'apps/helix-demo/src/app/pages/code/code-menu-items.ts'),
];

describe('DEMO_ROUTES', () => {
  it('only maps to routes that exist in the demo', () => {
    expect(uikitRoutes.length).toBeGreaterThan(10);
    expect(Object.keys(DEMO_ROUTES).filter((route) => !demoRoutes.includes(route))).toEqual([]);
  });

  it('only names component pages that exist', () => {
    const pages = new Set(
      readdirSync(resolve(repo, 'docs/components')).map((f) => f.replace(/\.md$/, '')),
    );
    const unknown = Object.values(DEMO_ROUTES)
      .flat()
      .filter((c) => !pages.has(c));
    expect(unknown).toEqual([]);
  });

  it('only maps guides that exist to routes that exist in the demo', () => {
    for (const [page, route] of Object.entries(GUIDE_DEMO_ROUTES)) {
      expect(existsSync(resolve(repo, 'docs', page)), page).toBe(true);
      expect(demoRoutes).toContain(route);
    }
  });

  it('only maps sections of guides that exist to routes of the demo', () => {
    for (const [page, sections] of Object.entries(GUIDE_SECTION_DEMO_ROUTES)) {
      const guide = readFileSync(resolve(repo, 'docs', page), 'utf8');
      for (const [heading, route] of Object.entries(sections)) {
        expect(guide, heading).toMatch(new RegExp(`^#{2,4} ${heading}$`, 'm'));
        expect(demoRoutes).toContain(route);
      }
    }
  });

  it('links the chart docs to the first chart demo page', () => {
    expect(demoRouteOf('chart')).toBe('charts/line');
  });

  it('maps a component to one demo page only', () => {
    const all = Object.values(DEMO_ROUTES).flat();
    expect(all.filter((c, i) => all.indexOf(c) !== i)).toEqual([]);
  });
});

describe('demoLinkOf', () => {
  it('builds the address under the base of the site', () => {
    expect(demoLinkOf('button', '/helix/')).toBe('/helix/demo/uikit/button');
    expect(demoRouteOf('split-button')).toBe('uikit/button');
  });

  it('gives data-table and tree their own demo pages', () => {
    expect(demoRouteOf('data-table')).toBe('uikit/data-table');
    expect(demoRouteOf('tree')).toBe('uikit/tree');
    expect(demoLinkOf('data-table', '/helix/')).toBe('/helix/demo/uikit/data-table');
  });

  it('gives table its own Components page and the AG Grid page no docs link', () => {
    expect(demoRouteOf('table')).toBe('uikit/table');
    expect(DEMO_ROUTES['ag-grid/overview']).toBeUndefined();
  });

  it('has the overview route of the Code area, and no docs link for it yet', () => {
    expect(demoRoutes).toContain('code/overview');
    expect(DEMO_ROUTES['code/overview']).toBeUndefined();
  });

  it('is null for a component without a demo page', () => {
    expect(demoLinkOf('themes', '/helix/')).toBeNull();
  });
});

describe('demoLinksPlugin', () => {
  const run = (relativePath: string) => {
    let rule: (state: never) => void = () => {};
    demoLinksPlugin({ core: { ruler: { push: (_n, fn) => (rule = fn as never) } } }, '/helix/');
    class Token {
      content = '';
      constructor(
        public type: string,
        public tag: string,
      ) {}
    }
    const tokens = [
      { type: 'heading_open', tag: 'h1', content: '' },
      { type: 'inline', tag: '', content: 'Button' },
      { type: 'heading_close', tag: 'h1', content: '' },
      { type: 'paragraph_open', tag: 'p', content: '' },
    ];
    rule({ tokens, env: { relativePath }, Token } as never);
    return tokens;
  };

  it('adds the link right under the title of a component page', () => {
    const tokens = run('components/button.md');
    expect(tokens[3].type).toBe('html_block');
    expect(tokens[3].content).toContain('href="/helix/demo/uikit/button"');
    expect(tokens[3].content).toContain('Open in the demo');
    expect(tokens).toHaveLength(5);
  });

  it('adds the link to the Form patterns guide', () => {
    const tokens = run('styleguide/form-patterns.md');
    expect(tokens[3].content).toContain('href="/helix/demo/uikit/form-patterns"');
  });

  it('adds the link under the heading of the Editor area section', () => {
    const tokens = [
      { type: 'heading_open', tag: 'h1', content: '' },
      { type: 'inline', tag: '', content: 'Helix App' },
      { type: 'heading_close', tag: 'h1', content: '' },
      { type: 'heading_open', tag: 'h2', content: '' },
      { type: 'inline', tag: '', content: 'Editor area' },
      { type: 'heading_close', tag: 'h2', content: '' },
      { type: 'paragraph_open', tag: 'p', content: '' },
    ];
    let rule: (state: never) => void = () => {};
    demoLinksPlugin({ core: { ruler: { push: (_n, fn) => (rule = fn as never) } } }, '/helix/');
    class Token {
      content = '';
      constructor(
        public type: string,
        public tag: string,
      ) {}
    }
    rule({ tokens, env: { relativePath: 'HELIX-APP.md' }, Token } as never);
    expect(tokens[7].content).toContain('href="/helix/demo/app/editor-area"');
    expect(tokens[3].content).toContain('href="/helix/demo/app/components"');
    expect(tokens).toHaveLength(9);
  });

  it('leaves other pages and components without a demo alone', () => {
    expect(run('HELIX-SHELL.md')).toHaveLength(4);
    expect(run('components/themes.md')).toHaveLength(4);
    expect(run('components/README.md')).toHaveLength(4);
  });
});
