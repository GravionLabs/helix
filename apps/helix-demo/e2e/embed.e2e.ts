import { expect, type Page, test } from '@playwright/test';

// The `embed` route as the documentation site uses it: in a frame of a page of the same origin.
const EMBED = '/embed/?example=button/basic';

async function openFramed(page: Page, theme: 'light' | 'dark') {
  await page.route('**/docs-page', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html data-theme="${theme}"><body>
        <button>before</button>
        <iframe src="${EMBED}" title="Example" loading="lazy"></iframe>
        <button>after</button></body></html>`,
    }),
  );
  await page.goto('/docs-page');
  return page.frameLocator('iframe');
}

test('the frame follows the mode of the page', async ({ page }) => {
  const frame = await openFramed(page, 'dark');
  const html = frame.locator('html');
  await expect(frame.getByRole('button', { name: 'Save' })).toBeVisible();
  await expect(html).toHaveClass(/app-dark/);

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await expect(html).not.toHaveClass(/app-dark/);
});

test('the frame is reached and left with the keyboard', async ({ page, browserName }) => {
  // Safari moves the focus to buttons with Alt+Tab
  const next = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const frame = await openFramed(page, 'light');
  await expect(frame.getByRole('button', { name: 'Save' })).toBeVisible();

  await page.getByRole('button', { name: 'before' }).focus();
  const save = frame.getByRole('button', { name: 'Save' });
  for (let i = 0; i < 3 && !(await save.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press(next);
  }
  await expect(save).toBeFocused();

  const after = page.getByRole('button', { name: 'after' });
  for (let i = 0; i < 4 && !(await after.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press(next);
  }
  await expect(after).toBeFocused();
});
