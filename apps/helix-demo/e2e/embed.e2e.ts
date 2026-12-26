import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Locator, type Page, test } from '@playwright/test';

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

/** The height a documentation page gives the frame of its example. */
function heightOnPage(component: string): string {
  const file = join(__dirname, '../../../docs/components', `${component}.md`);
  const height = /<!-- example: \S+ (\S+) -->/.exec(readFileSync(file, 'utf8'))?.[1];
  if (!height) throw new Error(`docs/components/${component}.md gives no height`);
  return height;
}

/** The example in a frame as high as on its page, and as narrow as on a phone. */
async function openOverlayExample(page: Page, component: string, theme: 'light' | 'dark') {
  await page.route('**/docs-page', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html data-theme="${theme}"><body>
        <button>before</button>
        <iframe src="/embed/?example=${component}/basic" title="Live example: ${component}/basic"
          style="display: block; width: 360px; height: ${heightOnPage(component)}"></iframe>
        <button>after</button></body></html>`,
    }),
  );
  await page.goto('/docs-page');
  return page.frameLocator(`iframe[title="Live example: ${component}/basic"]`);
}

/** Tabs until `target` has the focus, at most `times`. */
async function tabTo(page: Page, browserName: string, target: Locator, times: number) {
  // Safari moves the focus to buttons with Alt+Tab
  const next = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  for (
    let i = 0;
    i < times && !(await target.evaluate((el) => el === document.activeElement));
    i++
  ) {
    await page.keyboard.press(next);
  }
  await expect(target).toBeFocused();
}

/** Every edge of `overlay` lies inside its frame, which would cut off the rest. */
async function expectInsideFrame(overlay: Locator) {
  await expect(overlay).toBeVisible();
  await expect
    .poll(() =>
      overlay.evaluate((el) => {
        const { top, left, bottom, right } = el.getBoundingClientRect();
        return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth;
      }),
    )
    .toBe(true);
}

test('the open list of the select fits into its frame and can be used', async ({ page }) => {
  const frame = await openOverlayExample(page, 'select', 'light');
  await frame.getByRole('combobox', { name: 'City' }).click();

  await expectInsideFrame(frame.getByRole('listbox'));
  await frame.getByRole('option', { name: 'Rome' }).click();
  await expect(frame.getByRole('status')).toHaveText('Value: RM');
});

test('the open calendar fits into its frame and can be used', async ({ page }) => {
  // six weeks, the highest the calendar gets
  await page.clock.setFixedTime(new Date(2026, 7, 10, 12));
  const frame = await openOverlayExample(page, 'date-picker', 'light');
  const field = frame.getByRole('textbox', { name: 'Arrival' });
  await field.click();

  const calendar = frame.getByRole('dialog');
  await expectInsideFrame(calendar);
  await calendar.getByRole('button', { name: /August 15, 2026/ }).click();
  await expect(calendar).toBeHidden();
  await expect(field).toHaveValue(/2026/);
});

test('the dialog opens from its button, fits into its frame and closes with Escape', async ({
  page,
  browserName,
}) => {
  const frame = await openOverlayExample(page, 'dialog', 'light');
  const opener = frame.getByRole('button', { name: 'Publish draft' });
  await expect(opener).toBeVisible();
  await page.getByRole('button', { name: 'before' }).focus();
  await tabTo(page, browserName, opener, 3);
  await page.keyboard.press('Enter');

  const dialog = frame.getByRole('dialog', { name: 'Publish draft' });
  await expectInsideFrame(dialog);
  // nothing of it is left to scroll to, and its buttons are in view
  expect(
    await dialog.evaluate((el) =>
      [el, ...el.querySelectorAll('*')].every(
        (part) =>
          getComputedStyle(part).overflowY === 'visible' || part.scrollHeight <= part.clientHeight,
      ),
    ),
  ).toBe(true);
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeInViewport({ ratio: 1 });

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await dialog.getByRole('button', { name: 'Publish' }).click();
  await expect(dialog).toBeHidden();
  await expect(frame.getByRole('status')).toHaveText('Published: 1');
});

test('the data table fits into its frame and can be used', async ({ page }) => {
  const frame = await openOverlayExample(page, 'data-table', 'light');
  const table = frame.getByRole('table', { name: 'Products' });
  await expect(table.getByRole('row')).toHaveCount(5);

  // neither the frame, nor the table in it, nor the page around it scrolls sideways or cuts off
  const fits = (el: Element) =>
    el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight;
  expect(await frame.locator('html').evaluate(fits)).toBe(true);
  expect(await frame.getByRole('region', { name: 'Products' }).evaluate(fits)).toBe(true);
  expect(await page.locator('html').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  await table.getByRole('button', { name: 'Price' }).click();
  await expect(table.getByRole('row').nth(1)).toContainText('Blue T-Shirt');
});

for (const { component, role, name } of [
  { component: 'select', role: 'combobox', name: 'City' },
  { component: 'date-picker', role: 'textbox', name: 'Arrival' },
  { component: 'dialog', role: 'button', name: 'Publish draft' },
  { component: 'data-table', role: 'button', name: 'Name' },
] as const) {
  test(`the ${component} frame follows the mode of the page`, async ({ page }) => {
    const frame = await openOverlayExample(page, component, 'dark');
    await expect(frame.getByRole(role, { name })).toBeVisible();
    await expect(frame.locator('html')).toHaveClass(/app-dark/);

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await expect(frame.locator('html')).not.toHaveClass(/app-dark/);
  });

  test(`the ${component} frame is reached and left with the keyboard`, async ({
    page,
    browserName,
  }) => {
    const frame = await openOverlayExample(page, component, 'light');
    const control = frame.getByRole(role, { name });
    await expect(control).toBeVisible();

    await page.getByRole('button', { name: 'before' }).focus();
    await tabTo(page, browserName, control, 3);
    await tabTo(page, browserName, page.getByRole('button', { name: 'after' }), 5);
  });
}
