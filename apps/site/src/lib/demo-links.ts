import type { MarkdownNode } from './markdown.ts';

/**
 * The demo page (a route under `/uikit/`, `/ag-grid/`, `/charts/` or `/code/`, see the `*_MENU_ITEMS` of the demo) that shows each component
 * page of `docs/components`: `{ demo route: component pages }`. A component without an entry has no demo.
 */
export const DEMO_ROUTES: Readonly<Record<string, readonly string[]>> = {
  'uikit/input': [
    'auto-complete',
    'date-picker',
    'date-range-quick-select',
    'date-time-picker',
    'date-time-range-picker',
    'float-label',
    'form-controls',
    'icon-field',
    'input-group',
    'input-number',
    'listbox',
    'multi-select',
    'password',
    'rating',
    'select',
    'select-button',
    'shortcut-recorder',
    'slider',
    'time-picker',
    'toggle-button',
  ],
  'uikit/chips-input': ['chips-input'],
  'uikit/button': ['button', 'button-group', 'split-button'],
  'uikit/list': ['list-row'],
  'uikit/tree': ['tree'],
  'uikit/data-table': ['data-table'],
  'uikit/table': ['table'],
  'uikit/media': ['carousel', 'galleria', 'image'],
  'uikit/panel': [
    'accordion',
    'card',
    'divider',
    'splitter',
    'fieldset',
    'panel',
    'tabs',
    'toolbar',
  ],
  'uikit/overlay': ['confirm', 'dialog', 'drawer', 'kbd', 'popover', 'quick-pick', 'tooltip'],
  'uikit/menu': ['breadcrumb', 'menu', 'menubar', 'paginator', 'stepper'],
  'uikit/tab-bar': ['tab-bar'],
  'uikit/message': ['message', 'toast'],
  'uikit/file': ['file-upload'],
  'charts/line': ['chart'],
  'uikit/timeline': ['timeline'],
  'uikit/page-parts': ['page-header', 'stat-card', 'empty-state', 'environment-badge'],
  'uikit/misc': ['avatar', 'badge', 'chip', 'progress', 'skeleton', 'tag'],
  'code/changed-files': ['changed-files'],
  'code/editor': ['code-editor'],
  'code/theme': ['code-theme'],
  'code/commit-graph': ['commit-graph'],
  'code/conflict-markers': ['conflict-markers'],
  'code/conflict-merge': ['conflict-merge'],
  'code/diff': ['diff-view'],
};

/** The demo page that runs the example of a guide: `{ guide page, relative to `docs`: demo route }`. */
export const GUIDE_DEMO_ROUTES: Readonly<Record<string, string>> = {
  'styleguide/form-patterns.md': 'uikit/form-patterns',
  // The desktop frame components (`hx-app-shell`, `hx-activity-bar`, `hx-mobile-shell`, `hx-view-outlet`) have no page in `docs/components`.
  'HELIX-APP.md': 'app/components',
  'HELIX-AG-GRID.md': 'ag-grid/overview',
};

/**
 * The demo page that runs the example of one section of a guide: `{ guide page: { heading of the section: demo route } }`.
 * The link goes under that heading, besides the link of the whole page.
 */
export const GUIDE_SECTION_DEMO_ROUTES: Readonly<Record<string, Readonly<Record<string, string>>>> =
  {
    'HELIX-APP.md': { 'Editor area': 'app/editor-area' },
  };

/**
 * Demo pages with one section per component, its `id` the name of the component page: the link of a
 * component goes to its section. The demo's tests fail when a section is missing.
 */
export const SECTION_ROUTES: readonly string[] = ['uikit/input'];

/** The demo route that shows a component page (`button`), or null when there is none. */
export function demoRouteOf(component: string): string | null {
  for (const [route, components] of Object.entries(DEMO_ROUTES)) {
    if (components.includes(component)) return route;
  }
  return null;
}

/** The address of the demo page of a component under the site's `base` (`/helix/`), or null. */
export function demoLinkOf(component: string, base: string): string | null {
  const route = demoRouteOf(component);
  if (!route) return null;
  const section = SECTION_ROUTES.includes(route) ? `#${component}` : '';
  return `${base}demo/${route}${section}`;
}

/** The address of the demo of a page of the site (`components/button.md`), or null. */
function pageDemoLinkOf(path: string, base: string): string | null {
  const guide = GUIDE_DEMO_ROUTES[path];
  if (guide) return `${base}demo/${guide}`;
  const component = /^components\/([^/]+)\.md$/.exec(path)?.[1];
  return component ? demoLinkOf(component, base) : null;
}

/** The "Open in the demo" paragraph. */
function linkBlock(href: string): MarkdownNode {
  return {
    type: 'html',
    value: `<p class="demo-link"><a href="${href}">Open in the demo →</a></p>`,
  };
}

/** The plain text of a node: the text of a heading. */
function textOf(node: MarkdownNode): string {
  return node.value ?? node.children?.map(textOf).join('') ?? '';
}

/**
 * Site only: at the top of a component page or of a guide with an example (right under the title, which
 * Starlight renders), and under the headings of single sections, "Open in the demo" links to the demo
 * page that shows it. The Markdown stays plain for GitHub, which has no demo. `page` is the file,
 * relative to `docs`; `tree` no longer holds its `# ` heading.
 */
export function addDemoLinks(tree: MarkdownNode, page: string, base: string): void {
  const nodes = tree.children ?? [];
  const sections = GUIDE_SECTION_DEMO_ROUTES[page] ?? {};
  // Backwards, so that an insert does not move the positions still to visit.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const route = nodes[i].type === 'heading' && sections[textOf(nodes[i])];
    if (route) nodes.splice(i + 1, 0, linkBlock(`${base}demo/${route}`));
  }
  const href = pageDemoLinkOf(page, base);
  if (href) nodes.unshift(linkBlock(href));
}
