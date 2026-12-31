import { expect, test } from '@playwright/test';

test('release notes: a text taller than the window scrolls between the title and the buttons', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await page.goto('/app/release-notes');
  await page.getByRole('button', { name: 'Show release notes' }).click();

  const dialog = page.getByRole('dialog', { name: 'Release notes' });
  const last = dialog.getByText('Fixed the sample problem 30');
  await expect(last).toBeAttached();
  await expect(last).not.toBeInViewport();
  const title = dialog.getByRole('heading', { name: 'Release notes', exact: true });
  const close = dialog.locator('.hx-dialog-footer').getByRole('button', { name: 'Close' });
  await expect(close).toBeFocused();

  // from the keyboard, as in a webview that does not focus scroll areas by itself
  await dialog.getByRole('region', { name: 'Release notes' }).focus();
  await page.keyboard.press('End');
  await expect(last).toBeInViewport();
  await expect(title).toBeInViewport({ ratio: 1 });
  await expect(close).toBeInViewport({ ratio: 1 });
});
