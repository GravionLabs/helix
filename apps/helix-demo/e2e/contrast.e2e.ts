import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { measureControlContrast } from '../../../projects/lint/contrast.mjs';
import { type Baseline, compare, elementKey, type Theme } from './contrast-baseline';
import baseline from './contrast-baseline.json' with { type: 'json' };
import { pointerClick } from './pointer';
import { DEMO_ROUTES } from './routes';

// The contrast of every control (`measureControlContrast` of helix-lint, WCAG 1.4.11) and of text (axe-core,
// WCAG 1.4.3) on every route of the demo, in the light and the dark theme. What stays is in the baseline.
test.describe.configure({ mode: 'parallel' });
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'the colors are the same in every browser',
);

const THEMES: Theme[] = ['light', 'dark'];

/** Opens `route` without other hosts and without motion, so the colors are the final ones. */
async function open(page: Page, route: string, baseURL: string): Promise<void> {
  const origin = new URL(baseURL).origin;
  await page.route(
    (url) => url.origin !== origin,
    (request) => request.fulfill({ body: '' }),
  );
  await page.goto(route, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: '*,*::before,*::after{transition:none!important;animation:none!important}',
  });
}

const setTheme = (page: Page, theme: Theme) =>
  page.evaluate(
    (dark) => document.documentElement.classList.toggle('app-dark', dark),
    theme === 'dark',
  );

/** The findings of the page by their key; with `within`, only those of elements that match it. */
async function scan(page: Page, within?: string): Promise<Map<string, string[]>> {
  const found = new Map<string, string[]>();
  const add = (key: string, detail: string) => found.set(key, [...(found.get(key) ?? []), detail]);
  const inside = (selector: string) =>
    !within ||
    page.evaluate(
      ([element, scope]) => !!document.querySelector(element)?.matches(scope),
      [selector, within],
    );

  const { failed, notMeasured } = await page.evaluate(measureControlContrast);
  for (const { selector, color, surface, ratio } of failed) {
    if (!(await inside(selector))) continue;
    add(`control ${elementKey(selector)}`, `${selector}: ${color} on ${surface}, ${ratio}:1`);
  }
  for (const { selector, reason } of notMeasured) {
    if (!(await inside(selector))) continue;
    add(`not-measured ${elementKey(selector)}`, `${selector}: ${reason}`);
  }

  const axe = new AxeBuilder({ page }).withRules(['color-contrast']);
  const { violations } = await axe.analyze();
  for (const { target, any } of violations.flatMap((violation) => violation.nodes)) {
    const selector = target.join(' ');
    if (!(await inside(selector))) continue;
    const { fgColor, bgColor, contrastRatio } = any[0].data;
    add(`text ${fgColor} on ${bgColor}`, `${selector}: ${contrastRatio}:1`);
  }
  return found;
}

async function expectBaseline(
  page: Page,
  screen: string,
  theme: Theme,
  within?: string,
): Promise<void> {
  const found = await scan(page, within);
  expect.soft(compare(screen, theme, found, baseline as unknown as Baseline)).toEqual([]);
}

for (const route of DEMO_ROUTES) {
  test(`contrast of ${route}`, async ({ page, baseURL }) => {
    await open(page, route, baseURL!);
    for (const theme of THEMES) {
      await setTheme(page, theme);
      await expectBaseline(page, route, theme);
    }
  });
}

/** A state that only shows after an action: how to reach it, and which findings belong to it. */
const STATES: {
  screen: string;
  route: string;
  within: string;
  enter: (page: Page) => unknown;
}[] = [
  {
    screen: 'open dialog',
    route: '/uikit/overlay',
    within: '.cdk-overlay-container *',
    enter: async (page) => {
      const card = page.locator('.card', {
        has: page.getByRole('heading', { name: 'Dialog', exact: true }),
      });
      await pointerClick(page, card.getByRole('button', { name: 'Show' }));
      await expect(page.getByRole('dialog', { name: 'Dialog' })).toBeVisible();
    },
  },
  {
    screen: 'open menu',
    route: '/uikit/menu',
    within: '.cdk-overlay-container *',
    enter: async (page) => {
      await pointerClick(page, page.getByRole('button', { name: 'Options' }));
      await expect(page.getByRole('menu', { name: 'Options' })).toBeVisible();
    },
  },
  {
    screen: 'open select',
    route: '/uikit/input',
    within: '.cdk-overlay-container *',
    enter: async (page) => {
      await pointerClick(page, page.locator('#instrument'));
      await expect(page.locator('.hx-select-panel')).toBeVisible();
    },
  },
  // the box of a field is hovered with the field in it
  ...[
    {
      name: 'button',
      route: '/uikit/button',
      control: 'button.hx-button-outlined',
    },
    { name: 'select', route: '/uikit/input', control: '#city' },
    { name: 'checkbox', route: '/uikit/input', control: 'input.hx-checkbox' },
  ].map(({ name, route, control }) => ({
    screen: `hovered ${name}`,
    route,
    within: ':hover',
    enter: async (page: Page) => {
      const target = page.locator(control).and(page.locator(':enabled, :not(button, input)'));
      await target.first().hover();
      await expect(page.locator(`${control}:hover`)).not.toHaveCount(0);
    },
  })),
];

for (const { screen, route, within, enter } of STATES) {
  for (const theme of THEMES) {
    test(`contrast of the ${screen}, ${theme}`, async ({ page, baseURL }) => {
      await open(page, route, baseURL!);
      await setTheme(page, theme);
      await enter(page);
      await expectBaseline(page, screen, theme, within);
    });
  }
}

test('the contrast baseline names only screens that are scanned', () => {
  const screens = new Set([...DEMO_ROUTES, ...STATES.map(({ screen }) => screen)]);
  const unknown = Object.values(baseline as unknown as Baseline)
    .flatMap(({ found }) => Object.keys(found))
    .filter((screen) => !screens.has(screen));
  expect(unknown).toEqual([]);
});
