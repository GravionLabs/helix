import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const bar = (page: Page) => page.locator('hx-tab-bar').first();
const tab = (page: Page, name: string) => bar(page).getByRole('tab', { name, exact: true });
const closeButton = (page: Page, name: string) =>
  bar(page).getByRole('button', { name: `Close ${name}`, exact: true });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/uikit/tab-bar');
  await expect(bar(page).getByRole('tab').first()).toBeVisible();
});

test('hx-tab-bar: no tab contains a control and the tablist holds tabs only', async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .include('hx-tab-bar')
    .withRules(['nested-interactive', 'aria-required-children', 'aria-required-parent'])
    .analyze();
  expect(results.violations).toEqual([]);
  // the rules ran on the tabs, so an empty result is not a result about nothing
  expect(results.passes.map((pass) => pass.id)).toContain('aria-required-parent');
});

test('hx-tab-bar: the close button closes its tab without selecting it', async ({ page }) => {
  await tab(page, 'component-2.ts, unsaved changes').hover();
  await closeButton(page, 'component-2.ts').click();
  await expect(tab(page, 'component-2.ts, unsaved changes')).toHaveCount(0);
  await expect(tab(page, 'src / component-1.ts')).toHaveAttribute('aria-selected', 'true');
});

test('hx-tab-bar: hovering the close button keeps the hover look of its tab', async ({ page }) => {
  const other = tab(page, 'component-5.ts');
  const resting = await other.evaluate((el) => getComputedStyle(el).backgroundColor);
  await other.hover();
  await expect(other).not.toHaveCSS('background-color', resting);
  const hovered = await other.evaluate((el) => getComputedStyle(el).backgroundColor);
  await closeButton(page, 'component-5.ts').hover();
  await expect(closeButton(page, 'component-5.ts')).toBeVisible();
  await expect(other).toHaveCSS('background-color', hovered);
});

test('hx-tab-bar: each close button sits in the slot of its tab', async ({ page }) => {
  for (const [name, file] of [
    ['src / component-1.ts', 'src / component-1.ts'],
    ['component-5.ts', 'component-5.ts'],
  ]) {
    await tab(page, name).hover();
    const slot = await tab(page, name).locator('.hx-tab-bar-slot').boundingBox();
    const button = await closeButton(page, file).boundingBox();
    expect(Math.abs(button!.x - slot!.x)).toBeLessThan(1);
    expect(Math.abs(button!.y - slot!.y)).toBeLessThan(1);
  }
});

test('hx-tab-bar: the close button follows the slot of a tab wider than its content', async ({
  page,
}) => {
  const fitted = page.locator('hx-tab-bar').nth(1);
  const short = fitted.getByRole('tab', { name: 'notes.md' });
  const width = async () => (await short.boundingBox())!.width;
  const own = await width();
  await short.evaluate((el: HTMLElement) => (el.style.minWidth = '15rem'));
  await short.hover();
  const slot = await short.locator('.hx-tab-bar-slot').boundingBox();
  const button = await fitted.getByRole('button', { name: 'Close notes.md' }).boundingBox();
  expect(Math.abs(button!.x - slot!.x)).toBeLessThan(1);
  // a tab that shrinks again is not held wide by the space the button had
  await short.evaluate((el: HTMLElement) => (el.style.minWidth = ''));
  await expect.poll(width).toBeCloseTo(own, 0);
});

test('hx-tab-bar: a right click on the close button opens a menu that stays open', async ({
  page,
}) => {
  await tab(page, 'component-5.ts').hover();
  await closeButton(page, 'component-5.ts').click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Tab actions' });
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(tab(page, 'component-5.ts')).toBeFocused();
});

test('hx-tab-bar: a modifier key shows no close button over the dot of unsaved changes', async ({
  page,
}) => {
  const modified = tab(page, 'component-2.ts, unsaved changes');
  const dot = modified.locator('.hx-tab-bar-modified');
  // focused by the pointer, so the focus is not visible
  await modified.click();
  await page.mouse.move(0, 0);
  await page.keyboard.press('Control');
  await page.keyboard.press('Control+s');
  await expect(dot).toBeVisible();
  await expect(closeButton(page, 'component-2.ts')).toBeHidden();
});

test('hx-tab-bar: the close buttons stay in their slots in a right-to-left page', async ({
  page,
}) => {
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  const fitted = page.locator('hx-tab-bar').nth(1);
  const short = fitted.getByRole('tab', { name: 'notes.md' });
  await short.evaluate((el: HTMLElement) => (el.style.minWidth = '15rem'));
  for (let i = 0; i < 3; i++) {
    await short.hover();
    const slot = await short.locator('.hx-tab-bar-slot').boundingBox();
    const button = await fitted.getByRole('button', { name: 'Close notes.md' }).boundingBox();
    expect(Math.abs(button!.x - slot!.x)).toBeLessThan(1);
    await page.mouse.move(0, 0);
  }
});
