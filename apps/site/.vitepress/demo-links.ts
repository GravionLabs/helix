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
  'uikit/misc': ['avatar', 'badge', 'chip', 'progress', 'skeleton', 'tag'],
};

/** The demo page that runs the example of a guide: `{ guide page, relative to `docs`: demo route }`. */
export const GUIDE_DEMO_ROUTES: Readonly<Record<string, string>> = {
  'styleguide/form-patterns.md': 'uikit/form-patterns',
  // The desktop frame components (`hx-app-shell`, `hx-activity-bar`, `hx-mobile-shell`, `hx-view-outlet`) have no page in `docs/components`.
  'HELIX-APP.md': 'app/components',
};

/**
 * The demo page that runs the example of one section of a guide: `{ guide page: { heading of the section: demo route } }`.
 * The link goes under that heading, besides the link of the whole page.
 */
export const GUIDE_SECTION_DEMO_ROUTES: Readonly<Record<string, Readonly<Record<string, string>>>> =
  {
    'HELIX-APP.md': { 'Editor area': 'app/editor-area' },
  };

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
  return route ? `${base}demo/${route}` : null;
}

/** The address of the demo of a page of the site (`components/button.md`), or null. */
function pageDemoLinkOf(path: string, base: string): string | null {
  const guide = GUIDE_DEMO_ROUTES[path];
  if (guide) return `${base}demo/${guide}`;
  const component = /^components\/([^/]+)\.md$/.exec(path)?.[1];
  return component ? demoLinkOf(component, base) : null;
}

/** The "Open in the demo" paragraph. */
function linkBlock(state: State, href: string): Token {
  const block = new state.Token('html_block', '', 0);
  // A full page load (target _self): the demo is not a page of this single-page site.
  block.content = `<p class="demo-link"><a href="${href}" target="_self">Open in the demo →</a></p>\n`;
  return block;
}

interface Token {
  type: string;
  tag: string;
  content: string;
}
interface State {
  tokens: Token[];
  env: { relativePath?: string };
  Token: new (type: string, tag: string, nesting: number) => Token;
}
interface Markdown {
  core: { ruler: { push(name: string, rule: (state: State) => void): void } };
}

/**
 * Site only: under the title of a component page or of a guide with an example, "Open in the demo" links to the demo page that shows it.
 * The Markdown stays plain for GitHub, which has no demo.
 */
export function demoLinksPlugin(md: Markdown, base: string): void {
  md.core.ruler.push('helix_demo_links', (state) => {
    const path = state.env.relativePath ?? '';
    const sections = GUIDE_SECTION_DEMO_ROUTES[path] ?? {};
    // Backwards, so that an insert does not move the positions still to visit.
    for (let i = state.tokens.length - 1; i >= 0; i--) {
      const route =
        state.tokens[i].type === 'heading_close' && sections[state.tokens[i - 1]?.content];
      if (route) state.tokens.splice(i + 1, 0, linkBlock(state, `${base}demo/${route}`));
    }
    const href = pageDemoLinkOf(path, base);
    if (!href) return;
    const at = state.tokens.findIndex((t) => t.type === 'heading_close');
    if (at < 0) return;
    state.tokens.splice(at + 1, 0, linkBlock(state, href));
  });
}
