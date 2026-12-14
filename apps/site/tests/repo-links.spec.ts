import type { MarkdownNode } from '../src/lib/markdown.ts';
import { remarkDocs, siteLink } from '../src/lib/remark-docs.ts';
import { REPO_URL, type RepoFiles, repoLink } from '../src/lib/repo-links.ts';

const files = (entries: Record<string, 'file' | 'directory'>): RepoFiles => ({
  kind: (path) => entries[path] ?? null,
});

const repo = files({
  'projects/ui/README.md': 'file',
  'projects/ui/src/lib/button/button.ts': 'file',
  'projects/shell': 'directory',
  'docs/HELIX-SHELL.md': 'file',
  'docs/components/button.md': 'file',
  'docs/CONTRIBUTING-file-structure.md': 'file',
  'docs/migrations/signals-audit.md': 'file',
  'docs/adr/0001-styling-foundation.md': 'file',
});

const main = `${REPO_URL}/blob/main`;

describe('repoLink', () => {
  it('sends a source file to GitHub (blob)', () => {
    expect(
      repoLink('../../projects/ui/src/lib/button/button.ts', 'components/button.md', repo),
    ).toBe(`${main}/projects/ui/src/lib/button/button.ts`);
  });

  it('sends a package README to GitHub, keeping the anchor', () => {
    expect(repoLink('../projects/ui/README.md#install', 'COMPONENTS.md', repo)).toBe(
      `${main}/projects/ui/README.md#install`,
    );
  });

  it('sends a folder to GitHub (tree)', () => {
    expect(repoLink('../projects/shell', 'COMPONENTS.md', repo)).toBe(
      `${REPO_URL}/tree/main/projects/shell`,
    );
    expect(repoLink('../projects/shell/', 'COMPONENTS.md', repo)).toBe(
      `${REPO_URL}/tree/main/projects/shell`,
    );
  });

  it('leaves links to pages of the site alone', () => {
    expect(repoLink('HELIX-SHELL.md', 'COMPONENTS.md', repo)).toBe('HELIX-SHELL.md');
    expect(repoLink('button.md#inputs', 'components/README.md', repo)).toBe('button.md#inputs');
    expect(repoLink('../HELIX-SHELL.md', 'components/button.md', repo)).toBe('../HELIX-SHELL.md');
  });

  it('sends documents the site leaves out to GitHub', () => {
    expect(repoLink('CONTRIBUTING-file-structure.md', 'COMPONENTS.md', repo)).toBe(
      `${main}/docs/CONTRIBUTING-file-structure.md`,
    );
    expect(repoLink('adr/0001-styling-foundation.md', 'ROADMAP.md', repo)).toBe(
      `${main}/docs/adr/0001-styling-foundation.md`,
    );
    expect(repoLink('migrations/signals-audit.md', 'ROADMAP.md', repo)).toBe(
      `${main}/docs/migrations/signals-audit.md`,
    );
  });

  it('leaves a target that is not in the repository alone, so the build reports it', () => {
    expect(repoLink('missing.md', 'COMPONENTS.md', repo)).toBe('missing.md');
    expect(repoLink('../projects/nope/README.md', 'COMPONENTS.md', repo)).toBe(
      '../projects/nope/README.md',
    );
  });

  it('leaves external addresses, site addresses and anchors alone', () => {
    for (const href of ['https://example.com/a', 'mailto:a@b.c', '/demo/', '#section']) {
      expect(repoLink(href, 'COMPONENTS.md', repo)).toBe(href);
    }
  });

  it('leaves a link that climbs out of the repository alone', () => {
    expect(repoLink('../../../etc/passwd', 'COMPONENTS.md', repo)).toBe('../../../etc/passwd');
  });
});

describe('siteLink', () => {
  const link = (href: string, page: string) => siteLink(href, page, repo, '/helix/');

  it('gives a link to a page its address under the base, without `.md` or trailing slash', () => {
    expect(link('button.md#inputs', 'components/README.md')).toBe(
      '/helix/components/button#inputs',
    );
    expect(link('../HELIX-SHELL.md', 'components/button.md')).toBe('/helix/HELIX-SHELL');
    expect(link('components/README.md', 'index.md')).toBe('/helix/components');
  });

  it('adds the base to a root address, once', () => {
    expect(link('/demo/', 'index.md')).toBe('/helix/demo/');
    expect(link('/helix/demo/', 'index.md')).toBe('/helix/demo/');
  });

  it('sends a file that is not a page to GitHub and leaves a dead link for the link check', () => {
    expect(link('adr/0001-styling-foundation.md', 'ROADMAP.md')).toBe(
      `${main}/docs/adr/0001-styling-foundation.md`,
    );
    expect(link('missing.md', 'ROADMAP.md')).toBe('/helix/missing');
    expect(link('../projects/nope/README.md', 'ROADMAP.md')).toBe('../projects/nope/README.md');
    expect(link('#section', 'ROADMAP.md')).toBe('#section');
  });
});

describe('remarkDocs', () => {
  const root = '/repo';
  const run = (page: string, children: MarkdownNode[], frontmatter = {}) => {
    const tree = { type: 'root', children };
    const data = { astro: { frontmatter } };
    remarkDocs({ repoRoot: root, base: '/helix/', files: repo })(tree, {
      path: `${root}/docs/${page}`,
      data,
    });
    return { nodes: tree.children, frontmatter: data.astro.frontmatter as Record<string, unknown> };
  };

  it('drops the title heading and rewrites links and root images', () => {
    const { nodes } = run('HELIX-SHELL.md', [
      { type: 'heading', depth: 1 },
      {
        type: 'paragraph',
        children: [{ type: 'link', url: '../projects/ui/README.md', children: [] }],
      },
      { type: 'image', url: '/screenshots/shell.png' },
    ]);
    expect(nodes).toHaveLength(2);
    expect(nodes[0].children?.[0].url).toBe(`${main}/projects/ui/README.md`);
    expect(nodes[1].url).toBe('/helix/screenshots/shell.png');
  });

  it('gives the link check the slug of the page and the hero links with the base', () => {
    const { frontmatter } = run('components/README.md', [], {
      hero: { actions: [{ link: '/demo/' }, { link: 'https://example.com' }] },
    });
    expect(frontmatter['slug']).toBe('components');
    expect(frontmatter['hero']).toEqual({
      actions: [{ link: '/helix/demo/' }, { link: 'https://example.com' }],
    });
    expect(run('index.md', []).frontmatter['slug']).toBe('/');
  });

  it('does nothing without a page or outside docs', () => {
    const tree = { type: 'root', children: [{ type: 'heading', depth: 1 }] };
    const plugin = remarkDocs({ repoRoot: root, base: '/', files: repo });
    plugin(tree, {});
    plugin(tree, { path: `${root}/README.md` });
    expect(tree.children).toHaveLength(1);
  });
});
