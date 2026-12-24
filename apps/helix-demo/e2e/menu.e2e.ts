import { expect, type Page, test } from '@playwright/test';
import { pointerClick } from './pointer';

const opener = (page: Page) => page.getByRole('button', { name: 'Options' });
const menu = (page: Page) => page.getByRole('menu', { name: 'Options' });
const item = (page: Page, name: string) => menu(page).getByRole('menuitem', { name });

test.beforeEach(async ({ page }) => {
  await page.goto('/uikit/menu');
  await pointerClick(page, opener(page));
  await expect(item(page, 'Save')).toBeFocused();
});

test('hx-menu: the arrow keys move between items', async ({ page }) => {
  await page.keyboard.press('ArrowDown');
  await expect(item(page, 'Find')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item(page, 'Update')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(item(page, 'Find')).toBeFocused();
});

test('hx-menu: Enter runs the focused item', async ({ page }) => {
  await page.keyboard.press('ArrowDown');
  await expect(item(page, 'Find')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Find opened' })).toBeVisible();
  await expect(menu(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
});

test('hx-menu: Escape closes the menu and returns the focus', async ({ page }) => {
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
});
