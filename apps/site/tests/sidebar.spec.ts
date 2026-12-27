import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { PAGE_PATTERN, pageId, routeOf, titleOf } from '../src/lib/pages.ts';
import {
  componentGroups,
  componentPagesOf,
  type SidebarGroup,
  sidebarOf,
  starlightSidebarOf,
} from '../src/lib/sidebar.ts';

const docs = resolve(__dirname, '../../../docs');
const index = readFileSync(resolve(docs, 'components/README.md'), 'utf8');

describe('componentGroups', () => {
  const sample = [
    '# Title',
    '## Components (2)',
    '| Module | Description |',
    '| --- | --- |',
    '| [Button](button.md) | A button. |',
    '| [Card](card.md#api) |  |',
    '## Directives (1)',
    '| [Ripple](ripple.md) | Ripple. |',
    '## Empty (0)',
  ].join('\n');

  it('makes one group per heading, without the count', () => {
    expect(componentGroups(sample).map((g) => g.text)).toEqual(['Components', 'Directives']);
  });

  it('turns the table rows into page links, dropping anchors', () => {
    expect(componentGroups(sample)[0].items).toEqual([
      { text: 'Button', link: '/components/button' },
      { text: 'Card', link: '/components/card' },
    ]);
  });

  it('skips groups without rows', () => {
    expect(componentGroups('## Nothing (0)\n')).toEqual([]);
  });
});

/** Where a page that only redirects sends its reader, relative to itself; null for any other page. */
function redirectOf(markdown: string): string | null {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(markdown)?.[1] ?? '';
  if (!/http-equiv:\s*refresh/.test(frontmatter)) return null;
  return /content:\s*'0;\s*url=([^'#?]+)'/.exec(frontmatter)?.[1] ?? null;
}

/** The pages no sidebar entry links. */
function unlinkedPages(pages: string[], sidebar: SidebarGroup[]): string[] {
  const links = new Set(sidebar.flatMap((group) => group.items.map((item) => item.link)));
  return pages.filter((page) => !links.has(routeOf(page)));
}

describe('unlinkedPages', () => {
  const sidebar = [
    {
      text: 'Guides',
      items: [
        { text: 'Overview', link: '/' },
        { text: 'Components', link: '/components/' },
        { text: 'Theming', link: '/THEMING' },
      ],
    },
  ];

  it('accepts linked pages, the home pages of the site and of a folder included', () => {
    expect(unlinkedPages(['index.md', 'components/README.md', 'THEMING.md'], sidebar)).toEqual([]);
  });

  it('names a page that no entry links', () => {
    expect(unlinkedPages(['THEMING.md', 'ORPHAN.md', 'components/orphan.md'], sidebar)).toEqual([
      'ORPHAN.md',
      'components/orphan.md',
    ]);
  });
});

describe('redirectOf', () => {
  const page = (frontmatter: string) => `---\n${frontmatter}\n---\n\nMoved.\n`;

  it('reads the target of a meta refresh in the frontmatter', () => {
    const frontmatter = [
      'head:',
      '  - tag: meta',
      '    attrs:',
      '      http-equiv: refresh',
      "      content: '0; url=./styleguide/ux-rules'",
    ].join('\n');
    expect(redirectOf(page(frontmatter))).toBe('./styleguide/ux-rules');
  });

  it('is null for a page that does not redirect', () => {
    expect(redirectOf('# Title\n')).toBeNull();
    expect(redirectOf(page('template: splash'))).toBeNull();
    expect(redirectOf("# Title\n\nhttp-equiv: refresh content: '0; url=./a'\n")).toBeNull();
  });
});

describe('the pages of the site', () => {
  it('keep the case of their file names, with README as the home of the components', () => {
    expect(pageId('GETTING-STARTED.md')).toBe('GETTING-STARTED');
    expect(pageId('components/README.md')).toBe('components/index');
    expect(routeOf('components/README.md')).toBe('/components/');
    expect(routeOf('index.md')).toBe('/');
  });

  it('take the title from the first heading', () => {
    expect(titleOf('<!-- generated -->\n\n# The `scan` command\n\n## Not this')).toBe(
      'The scan command',
    );
    expect(titleOf('## Only a section')).toBeUndefined();
  });
});

describe('the published pages', () => {
  const exclude = PAGE_PATTERN.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  const pages = globSync(PAGE_PATTERN[0], { cwd: docs, exclude });
  const sidebar = sidebarOf(index);
  const redirects = new Map<string, string>();
  for (const page of pages) {
    const target = redirectOf(readFileSync(resolve(docs, page), 'utf8'));
    if (target) redirects.set(page, target);
  }

  it('are the files of docs, without the ones the site leaves out', () => {
    expect(pages).toContain('index.md');
    expect(pages).toContain('components/README.md');
    expect(pages.filter((p) => /^(adr|migrations)\/|^CONTRIBUTING-/.test(p))).toEqual([]);
  });

  it('have a title', () => {
    const untitled = pages.filter((page) => {
      const markdown = readFileSync(resolve(docs, page), 'utf8');
      return !/^---\n[\s\S]*?^title: /m.test(markdown) && !titleOf(markdown);
    });
    expect(untitled).toEqual([]);
  });

  it('are all in the sidebar, unless they only redirect', () => {
    expect(
      unlinkedPages(
        pages.filter((p) => !redirects.has(p)),
        sidebar,
      ),
    ).toEqual([]);
  });

  it('redirect only to pages the sidebar links', () => {
    const links = new Set(sidebar.flatMap((group) => group.items.map((item) => item.link)));
    const dead = [...redirects].filter(
      ([page, target]) => !links.has(posix.join('/', posix.dirname(page), target)),
    );
    expect(dead).toEqual([]);
  });

  it('keep the old address of the UX rules as a redirect, and have no component stub', () => {
    expect(redirects.get('UX-RULES.md')).toBe('./styleguide/ux-rules');
    expect(pages).not.toContain('COMPONENTS.md');
  });

  it('have a sidebar entry for the release and migration guides', () => {
    const guides = sidebar[0].items;
    expect(guides).toContainEqual({ text: 'Releasing', link: '/RELEASING' });
    expect(guides).toContainEqual({
      text: 'Inset shell migration',
      link: '/MIGRATION-inset-shell',
    });
  });

  it('give Starlight the same sidebar, the component groups collapsed', () => {
    const starlight = starlightSidebarOf(index);
    expect(starlight[0]).toMatchObject({ label: 'Guides', collapsed: false });
    expect(starlight[1].collapsed).toBe(true);
    expect(starlight.map((group) => group.items.length)).toEqual(
      sidebar.map((group) => group.items.length),
    );
  });
});

describe('the sidebar of the real docs', () => {
  const pages = componentPagesOf(sidebarOf(index));

  it('lists every page under docs/components', () => {
    const files = readdirSync(resolve(docs, 'components'))
      .filter((f) => f.endsWith('.md') && f !== 'README.md')
      .map((f) => f.replace(/\.md$/, ''));
    expect(files.filter((f) => !pages.includes(f))).toEqual([]);
  });

  it('links only to pages that exist', () => {
    const files = new Set(
      readdirSync(resolve(docs, 'components')).map((f) => f.replace(/\.md$/, '')),
    );
    expect(pages.filter((p) => !files.has(p))).toEqual([]);
  });

  it('has no page twice', () => {
    expect(new Set(pages).size).toBe(pages.length);
  });

  it('counts the rows of each group in its heading', () => {
    const headings = [...index.matchAll(/^## (.+) \((\d+)\)$/gm)];
    const rows = new Map(componentGroups(index).map((g) => [g.text, g.items.length]));
    expect(headings.map(([, name, count]) => `${name}: ${count}`)).toEqual(
      headings.map(([, name]) => `${name}: ${rows.get(name) ?? 0}`),
    );
  });
});

describe('the guides of the sidebar', () => {
  const guides = sidebarOf(index)[0].items;

  it('links the changelog of the repository', () => {
    expect(guides).toContainEqual({
      text: 'Changelog',
      link: 'https://github.com/GravionLabs/helix/blob/main/CHANGELOG.md',
    });
  });

  it('lists the getting-started guide first', () => {
    expect(guides[0]).toEqual({ text: 'Getting started', link: '/GETTING-STARTED' });
  });

  it('lists the Helix Code guide, and its file exists', () => {
    expect(guides).toContainEqual({ text: 'Helix Code', link: '/HELIX-CODE' });
    expect(readFileSync(resolve(docs, 'HELIX-CODE.md'), 'utf8')).toContain('# Helix Code');
  });

  it('lists the Helix Flow guide, and its file exists', () => {
    expect(guides).toContainEqual({ text: 'Helix Flow', link: '/HELIX-FLOW' });
    expect(readFileSync(resolve(docs, 'HELIX-FLOW.md'), 'utf8')).toContain('# Helix Flow');
  });

  it('lists the Helix Zod and Helix AG Grid guides', () => {
    expect(guides).toContainEqual({ text: 'Helix Zod', link: '/HELIX-ZOD' });
    expect(guides).toContainEqual({ text: 'Helix AG Grid', link: '/HELIX-AG-GRID' });
  });

  it('lists the accessibility and i18n page', () => {
    expect(guides).toContainEqual({ text: 'Accessibility and i18n', link: '/ACCESSIBILITY' });
  });

  it('lists the migration guide from helix-core and PrimeNG', () => {
    expect(guides).toContainEqual({
      text: 'helix-core and PrimeNG migration',
      link: '/MIGRATION-HELIX-CORE',
    });
  });

  it('lists the Design System page', () => {
    expect(guides).toContainEqual({ text: 'Design System', link: '/DESIGN-SYSTEM' });
  });

  it('lists the lint preset guide', () => {
    expect(guides).toContainEqual({ text: 'Lint preset', link: '/LINT' });
  });

  it('lists the UX style guide and the UX rules in its folder', () => {
    expect(guides).toContainEqual({ text: 'UX style guide', link: '/styleguide/STYLEGUIDE' });
    expect(guides).toContainEqual({ text: 'UX forms', link: '/styleguide/forms' });
    expect(guides).toContainEqual({ text: 'UX dialogs', link: '/styleguide/dialogs' });
    expect(guides).toContainEqual({ text: 'UX settings', link: '/styleguide/settings' });
    expect(guides).toContainEqual({ text: 'UX dashboards', link: '/styleguide/dashboards' });
    expect(guides).toContainEqual({ text: 'Form patterns', link: '/styleguide/form-patterns' });
    expect(guides).toContainEqual({ text: 'UX components', link: '/styleguide/components' });
    expect(guides).toContainEqual({ text: 'UX color', link: '/styleguide/color' });
    expect(guides).toContainEqual({ text: 'UX platform', link: '/styleguide/platform' });
    expect(guides).toContainEqual({ text: 'UX rules', link: '/styleguide/ux-rules' });
    expect(guides).toContainEqual({
      text: 'UX review rubric',
      link: '/styleguide/ux-review-rubric',
    });
  });

  it('links every guide to an existing file', () => {
    const missing = guides
      .map((g) => g.link)
      // An address on GitHub is not a page of the site.
      .filter((l) => l.startsWith('/') && l !== '/' && l !== '/components/')
      .filter((l) => !existsSync(resolve(docs, `${l.slice(1)}.md`)));
    expect(missing).toEqual([]);
  });
});
