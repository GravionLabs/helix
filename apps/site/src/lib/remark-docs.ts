/**
 * The remark plugin of the site. The Markdown of `docs` is written for GitHub; this adapts it to the
 * site: the first `# ` heading goes (Starlight renders the title itself), links and images get their
 * address on the site, component pages and guides with an example get "Open in the demo", and an example
 * marker becomes the live example with its code.
 */
import { posix, relative, resolve } from 'node:path';
import { addDemoLinks } from './demo-links.ts';
import { addExamples } from './examples.ts';
import type { MarkdownNode } from './markdown.ts';
import { routeOf } from './pages.ts';
import { type RepoFiles, repoFilesOnDisk, repoLink, isSitePage } from './repo-links.ts';

/** Not a path relative to the page: another site or an anchor. */
const ABSOLUTE = /^([a-z][a-z0-9+.-]*:|\/\/|#)/i;

/**
 * The address of a link of a page on the built site. Starlight does not resolve `.md` links, so this
 * does: {@link repoLink} first, then a link to a page becomes its route below `base`. A root link
 * (`/demo/`) gets `base`. A link that leads nowhere stays as it is, so the link check fails the build.
 * `page` is the file, relative to `docs`.
 */
export function siteLink(href: string, page: string, files: RepoFiles, base: string): string {
  const prefix = base.replace(/\/$/, '');
  if (href.startsWith('/') && !href.startsWith('//')) {
    return href.startsWith(`${prefix}/`) ? href : `${prefix}${href}`;
  }
  const out = repoLink(href, page, files);
  if (ABSOLUTE.test(out)) return out;
  const [target = '', ...rest] = out.split(/(?=[?#])/);
  if (!target.endsWith('.md')) return out;
  const repoPath = posix.normalize(posix.join('docs', posix.dirname(page), target));
  if (!isSitePage(repoPath)) return out;
  // As Starlight writes its own links: no trailing slash, except for the home page.
  const route = routeOf(repoPath.slice('docs/'.length)).replace(/(?<=.)\/$/, '');
  return `${prefix}${route}${rest.join('')}`;
}

/** The parts of the file (vfile) that the plugin reads and changes. */
export interface MarkdownFile {
  path?: string;
  data?: { astro?: { frontmatter?: Record<string, unknown> } };
}

/**
 * What starlight-links-validator reads from the front matter of a rendered page (the page itself is
 * made from the data of the content collection, which this does not change): `slug`, because it takes
 * the address of a page from its place below `src/content/docs` and these pages are elsewhere, and the
 * hero links with `base`, which the hero adds only when it renders.
 */
function prepareForLinkCheck(frontmatter: Record<string, unknown>, page: string, base: string) {
  frontmatter['slug'] = routeOf(page).replace(/^\/|\/$/g, '') || '/';
  const hero = frontmatter['hero'] as { actions?: { link: string }[] } | undefined;
  if (!hero?.actions) return;
  const prefix = base.replace(/\/$/, '');
  const actions = hero.actions.map((action) =>
    action.link.startsWith('/') ? { ...action, link: `${prefix}${action.link}` } : action,
  );
  frontmatter['hero'] = { ...hero, actions };
}

export interface RemarkDocsOptions {
  /** The top folder of the repository; the pages are below its `docs`. */
  repoRoot: string;
  /** The `base` of the site, with a trailing slash. */
  base: string;
  files?: RepoFiles;
}

export function remarkDocs({ repoRoot, base, files }: RemarkDocsOptions) {
  const repo = files ?? repoFilesOnDisk(repoRoot);
  const docs = resolve(repoRoot, 'docs');
  return (tree: MarkdownNode, file: MarkdownFile) => {
    if (!file.path) return;
    const page = relative(docs, file.path).replaceAll('\\', '/');
    if (page.startsWith('../')) return;
    const frontmatter = file.data?.astro?.frontmatter;
    if (frontmatter) prepareForLinkCheck(frontmatter, page, base);
    const children = tree.children ?? [];
    const title = children.findIndex((node) => node.type === 'heading' && node.depth === 1);
    if (title !== -1) children.splice(title, 1);
    const visit = (node: MarkdownNode) => {
      // `definition` is the target of a reference link (`[text][name]`).
      if ((node.type === 'link' || node.type === 'definition') && node.url) {
        node.url = siteLink(node.url, page, repo, base);
      }
      // A root image address is a file of `docs/public`.
      if (node.type === 'image' && node.url?.startsWith('/') && !node.url.startsWith('//')) {
        node.url = `${base.replace(/\/$/, '')}${node.url}`;
      }
      node.children?.forEach(visit);
    };
    visit(tree);
    // After the links: the demo links already carry the base.
    addDemoLinks(tree, page, base);
    addExamples(tree, page, repoRoot, base);
  };
}
