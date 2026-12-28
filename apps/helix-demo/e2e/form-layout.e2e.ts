import { expect, type Locator, test } from '@playwright/test';

// The layout of the built demo: the utilities of its templates exist only if the demo builds them itself.

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error('no box');
  return found;
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/uikit/formlayout');
});

test('the two cards of the first row stand side by side', async ({ page }) => {
  const card = (name: string) =>
    page.locator('.card', { has: page.getByRole('heading', { name, exact: true }) });
  const vertical = await box(card('Vertical'));
  const horizontal = await box(card('Horizontal'));
  expect(horizontal.y).toBeCloseTo(vertical.y, 0);
  expect(horizontal.x).toBeGreaterThanOrEqual(vertical.x + vertical.width);
});

test('the fields of a card have a gap between them', async ({ page }) => {
  const name = await box(page.locator('#name1'));
  const label = await box(page.locator('label[for="email1"]'));
  expect(label.y - (name.y + name.height)).toBeGreaterThan(0);
});

test('Submit of "Inline" is as high as the inputs and in one line with them', async ({ page }) => {
  const input = await box(page.locator('#lastname1'));
  const card = page.locator('.card', { has: page.locator('#lastname1') });
  const submit = await box(card.getByRole('button', { name: 'Submit' }));
  expect(submit.height).toBeCloseTo(input.height, 0);
  expect(submit.y).toBeCloseTo(input.y, 0);
});

test('the labels of "Inline" are for screen readers only', async ({ page }) => {
  const label = await box(page.locator('label[for="lastname1"]'));
  expect(label.width).toBeLessThanOrEqual(1);
});
