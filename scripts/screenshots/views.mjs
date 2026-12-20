// The views of the screenshots (#1687): the route of each picture and what the demo does before it.
// `scripts/screenshots.mjs` shoots them in the light and the dark theme. A step uses what a user sees (a
// role, a heading), so a renamed label fails the run instead of shooting the wrong screen.

/** The instant the clock of the page starts at. */
export const TIME = '2026-01-15T09:00:00Z';
/** The window of every picture. */
export const VIEWPORT = { width: 1440, height: 900 };
export const THEMES = ['light', 'dark'];

/** Waits for the heading that shows that the page of the route is there. */
const heading = (page, name) => page.getByRole('heading', { name }).first().waitFor();

export const VIEWS = [
  {
    name: 'inset-shell',
    path: '/',
    run: (page) => heading(page, 'Recent Sales'),
  },
  {
    name: 'dashboard',
    path: '/',
    // the nav rail folded to icons: the dashboard gets the width
    storage: { 'helix.nav-rail.collapsed': 'true' },
    run: (page) => heading(page, 'Recent Sales'),
  },
  {
    name: 'form',
    path: '/uikit/formlayout',
    run: (page) => heading(page, 'Vertical Grid'),
  },
  {
    name: 'data-table',
    path: '/uikit/data-table',
    run: (page) => page.getByRole('table').first().waitFor(),
  },
  {
    name: 'settings-view',
    path: '/app/settings',
    run: async (page) => {
      await page.locator('hx-settings-view').waitFor();
      await page.locator('.settings-frame').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    },
  },
];
