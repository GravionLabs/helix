import { expect, test } from '@playwright/test';
import { pointerClick } from './pointer';

// the field formats with the browser's locale, the calendar opens on the month of today
test.use({ locale: 'en-US' });

test('hx-date-picker: a click on a day puts the date into the field', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 2, 10, 12));
  await page.goto('/uikit/input');
  const field = page.getByRole('textbox', { name: 'Date', exact: true });
  const popup = page.getByRole('dialog', { name: 'Date', exact: true });
  await expect(field).toHaveValue('');

  await pointerClick(page, field);
  await expect(popup).toBeVisible();
  await pointerClick(page, popup.getByRole('button', { name: /March 15, 2026/ }));

  await expect(field).toHaveValue('03/15/2026');
  await expect(popup).toBeHidden();
});
