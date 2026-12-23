import { expect, type Page, test } from '@playwright/test';
import { pointerClick } from './pointer';

const dialogOpener = (page: Page) =>
  page
    .locator('.card', { has: page.getByRole('heading', { name: 'Dialog', exact: true }) })
    .getByRole('button', { name: 'Show' });

/** Opens the dialog with a real click and closes it with Escape. */
async function openAndEscape(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Dialog' });
  await expect(dialog).toBeHidden();

  await pointerClick(page, dialogOpener(page));
  await expect(dialog).toBeVisible();
  // the focus moves into the dialog, so Escape is pressed there as a user would
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/uikit/overlay');
});

test('hx-dialog: opens by click and closes with Escape', async ({ page }) => {
  await openAndEscape(page);
});

test('hx-dialog: returns the focus to the button that opened it', async ({ page, browserName }) => {
  // known defect, Bug #1717: remove this with the fix (the test then fails until it is gone); WebKit
  // on Linux focuses a clicked button, so the focus returns there
  test.fail(
    browserName === 'webkit' && process.platform === 'darwin',
    '#1717: the focus does not return to a clicked button',
  );
  await openAndEscape(page);
  await expect(dialogOpener(page)).toBeFocused();
});
