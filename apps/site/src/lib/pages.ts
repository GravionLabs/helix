/** Which files of `docs` are pages of the site, and at which address each one is. */

/** The pages, relative to `docs`. Decisions, migration analyses and contributor notes stay on GitHub. */
export const PAGE_PATTERN = ['**/*.md', '!CONTRIBUTING-*.md', '!adr/**', '!migrations/**'];

/**
 * The id of the page of a file (`components/button.md` gives `components/button`), with the case of the
 * file name: the addresses of the site are case-sensitive. `components/README.md` is what GitHub shows
 * for the folder, and the home of the component pages here.
 */
export function pageId(entry: string): string {
  return entry.replace(/\.md$/, '').replace(/^components\/README$/, 'components/index');
}

/** The path of the page of a file below the base: `/`, `/components/`, `/components/button`. */
export function routeOf(entry: string): string {
  return `/${pageId(entry).replace(/(^|\/)index$/, '$1')}`;
}

/** The title of a page without one in its front matter: its first `# ` heading. */
export function titleOf(markdown: string): string | undefined {
  return /^#\s+(.+?)\s*$/m.exec(markdown)?.[1]?.replaceAll('`', '');
}
