import { REPO_BRANCH, REPO_URL } from './repo-links.ts';

export interface SidebarItem {
  text: string;
  link: string;
}

export interface SidebarGroup {
  text: string;
  collapsed?: boolean;
  items: SidebarItem[];
}

/**
 * One group per `## Heading (count)` of `docs/components/README.md`, without the count, with the rows of
 * its table (`| [Button](button.md) | … |`) as pages. A new component page is added in one place: its row
 * in that index.
 */
export function componentGroups(index: string): SidebarGroup[] {
  const groups: SidebarGroup[] = [];
  for (const line of index.split('\n')) {
    const heading = /^##\s+(.+?)(?:\s+\(\d+\))?\s*$/.exec(line);
    if (heading) {
      groups.push({ text: heading[1], collapsed: true, items: [] });
      continue;
    }
    const row = /^\|\s*\[([^\]]+)\]\(([^)#\s]+)\.md(?:#[^)\s]*)?\)\s*\|/.exec(line);
    if (row && groups.length)
      groups[groups.length - 1].items.push({ text: row[1], link: `/components/${row[2]}` });
  }
  return groups.filter((group) => group.items.length > 0);
}

/** The sidebar of the site: the guides, then the component pages in the order of the index. */
export function sidebarOf(componentIndex: string): SidebarGroup[] {
  return [
    {
      text: 'Guides',
      items: [
        { text: 'Getting started', link: '/GETTING-STARTED' },
        { text: 'Overview', link: '/' },
        { text: 'Components', link: '/components/' },
        { text: 'Migrating from helix-shell', link: '/MIGRATION-helix-shell' },
        { text: 'helix-shell (obsolete)', link: '/HELIX-SHELL' },
        { text: 'Helix UI', link: '/HELIX-UI' },
        { text: 'Helix App', link: '/HELIX-APP' },
        { text: 'Helix Tauri', link: '/HELIX-TAURI' },
        { text: 'Helix Code', link: '/HELIX-CODE' },
        { text: 'Helix Flow', link: '/HELIX-FLOW' },
        { text: 'Helix Zod', link: '/HELIX-ZOD' },
        { text: 'Helix AG Grid', link: '/HELIX-AG-GRID' },
        { text: 'Helix Starlight', link: '/HELIX-STARLIGHT' },
        { text: 'Theming', link: '/THEMING' },
        { text: 'Design System', link: '/DESIGN-SYSTEM' },
        { text: 'UX style guide', link: '/styleguide/STYLEGUIDE' },
        { text: 'UX forms', link: '/styleguide/forms' },
        { text: 'UX dialogs', link: '/styleguide/dialogs' },
        { text: 'UX settings', link: '/styleguide/settings' },
        { text: 'UX dashboards', link: '/styleguide/dashboards' },
        { text: 'Form patterns', link: '/styleguide/form-patterns' },
        { text: 'UX components', link: '/styleguide/components' },
        { text: 'UX color', link: '/styleguide/color' },
        { text: 'UX platform', link: '/styleguide/platform' },
        { text: 'UX rules', link: '/styleguide/ux-rules' },
        { text: 'UX review rubric', link: '/styleguide/ux-review-rubric' },
        { text: 'Accessibility and i18n', link: '/ACCESSIBILITY' },
        { text: 'Lint preset', link: '/LINT' },
        { text: 'Roadmap', link: '/ROADMAP' },
        { text: 'Releasing', link: '/RELEASING' },
        { text: 'Changelog', link: `${REPO_URL}/blob/${REPO_BRANCH}/CHANGELOG.md` },
        { text: 'helix-core and PrimeNG migration', link: '/MIGRATION-HELIX-CORE' },
        { text: 'Inset shell migration', link: '/MIGRATION-inset-shell' },
        { text: 'helix-app migration', link: '/MIGRATION-helix-app' },
      ],
    },
    ...componentGroups(componentIndex),
  ];
}

/** The pages (`docs/components/<name>.md`) a sidebar links to, as file names without extension. */
export function componentPagesOf(groups: SidebarGroup[]): string[] {
  return groups.flatMap((group) =>
    group.items
      .filter((item) => item.link.startsWith('/components/') && item.link !== '/components/')
      .map((item) => item.link.slice('/components/'.length)),
  );
}

/** The sidebar in the shape Starlight takes. */
export function starlightSidebarOf(componentIndex: string) {
  return sidebarOf(componentIndex).map(({ text, collapsed, items }) => ({
    label: text,
    collapsed: collapsed ?? false,
    items: items.map((item) => ({ label: item.text, link: item.link })),
  }));
}
