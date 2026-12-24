import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  addDemoLinks,
  DEMO_ROUTES,
  demoLinkOf,
  demoRouteOf,
  GUIDE_DEMO_ROUTES,
  GUIDE_SECTION_DEMO_ROUTES,
} from '../src/lib/demo-links.ts';
import type { MarkdownNode } from '../src/lib/markdown.ts';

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

  it('gives table its own Components page and the AG Grid page no component page', () => {
    expect(demoRouteOf('table')).toBe('uikit/table');
    expect(DEMO_ROUTES['ag-grid/overview']).toBeUndefined();
  });

  it.each([
    ['changed-files', 'code/changed-files'],
    ['code-editor', 'code/editor'],
    ['code-theme', 'code/theme'],
    ['commit-graph', 'code/commit-graph'],
    ['conflict-markers', 'code/conflict-markers'],
    ['conflict-merge', 'code/conflict-merge'],
    ['diff-view', 'code/diff'],
  ])('links the code page %s to the demo page %s', (component, route) => {
    expect(demoRouteOf(component)).toBe(route);
  });

  it('has the overview route of the Code area, and no docs link for it yet', () => {
    expect(demoRoutes).toContain('code/overview');
    expect(DEMO_ROUTES['code/overview']).toBeUndefined();
  });

  it('links a component of the Input page to its section', () => {
    expect(demoLinkOf('date-picker', '/helix/')).toBe('/helix/demo/uikit/input#date-picker');
    expect(demoLinkOf('rating', '/helix/')).toBe('/helix/demo/uikit/input#rating');
  });

  it('is null for a component without a demo page', () => {
    expect(demoLinkOf('themes', '/helix/')).toBeNull();
  });
});

describe('addDemoLinks', () => {
  const heading = (depth: number, value: string): MarkdownNode => ({
    type: 'heading',
    depth,
    children: [{ type: 'text', value }],
  });
  /** The page without its `# ` heading, as the remark plugin passes it. */
  const run = (page: string, children: MarkdownNode[] = [{ type: 'paragraph' }]) => {
    const tree = { type: 'root', children };
    addDemoLinks(tree, page, '/helix/');
    return tree.children;
  };

  it('adds the link at the top of a component page, right under the title', () => {
    const nodes = run('components/button.md');
    expect(nodes).toHaveLength(2);
    expect(nodes[0].type).toBe('html');
    expect(nodes[0].value).toContain('href="/helix/demo/uikit/button"');
    expect(nodes[0].value).toContain('Open in the demo');
  });

  it('adds the link to the Form patterns guide', () => {
    expect(run('styleguide/form-patterns.md')[0].value).toContain(
      'href="/helix/demo/uikit/form-patterns"',
    );
  });

  it('adds the link to the AG Grid guide', () => {
    expect(run('HELIX-AG-GRID.md')[0].value).toContain('href="/helix/demo/ag-grid/overview"');
  });

  it('adds the link under the heading of the Editor area section', () => {
    const nodes = run('HELIX-APP.md', [
      { type: 'paragraph' },
      heading(2, 'Editor area'),
      { type: 'paragraph' },
    ]);
    expect(nodes).toHaveLength(5);
    expect(nodes[0].value).toContain('href="/helix/demo/app/components"');
    expect(nodes[3].value).toContain('href="/helix/demo/app/editor-area"');
  });

  it('leaves other pages and components without a demo alone', () => {
    expect(run('HELIX-SHELL.md')).toHaveLength(1);
    expect(run('components/themes.md')).toHaveLength(1);
    expect(run('components/README.md')).toHaveLength(1);
  });
});
