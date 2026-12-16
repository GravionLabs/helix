import { expect, type Locator, type Page, test } from '@playwright/test';

/** One real click: move, mousedown, mouseup, with the time a person takes between the two. */
async function pointerClick(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error('target has no box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.up();
}

const host = (page: Page, component: string, inputId: string) =>
  page.locator(component, { has: page.locator(`#${inputId}`) });

test.beforeEach(async ({ page }) => {
  await page.goto('/uikit/input');
});

for (const { name, id, option, label } of [
  { name: 'without filter', id: 'city', option: 'Istanbul', label: 'Istanbul' },
  { name: 'with filter', id: 'instrument', option: 'Instrument 3', label: 'Instrument 3' },
]) {
  test(`hx-select ${name}: one click selects and closes`, async ({ page }) => {
    const trigger = page.locator(`#${id}`);
    await pointerClick(page, trigger);
    const panel = page.locator('.hx-select-panel');
    await expect(panel).toBeVisible();
    await pointerClick(page, panel.getByRole('option', { name: option, exact: true }));
    await expect(panel).toBeHidden();
    await expect(trigger).toContainText(label);
  });
}

for (const { name, id } of [
  { name: 'without filter', id: 'ms-comma' },
  { name: 'with filter', id: 'ms-chip' },
]) {
  test(`hx-multi-select ${name}: one click selects`, async ({ page }) => {
    // opened by keyboard: only the click on the option is under test here
    await page.locator(`#${id}`).press('ArrowDown');
    const option = page.locator('.hx-multi-select-panel').getByRole('option', { name: 'Zurich' });
    await expect(option).toHaveAttribute('aria-selected', 'false');
    await pointerClick(page, option);
    await expect(option).toHaveAttribute('aria-selected', 'true');
  });
}

for (const { component, id } of [
  { component: 'hx-select', id: 'city' },
  { component: 'hx-multi-select', id: 'ms-comma' },
  { component: 'hx-multi-select', id: 'ms-chip' },
]) {
  test(`${component} #${id}: clear and chevron do not intersect`, async ({ page }, info) => {
    const root = host(page, component, id);
    await root.scrollIntoViewIfNeeded();
    const clear = await root.locator(`.${component}-clear`).boundingBox();
    const chevron = await root.locator(`.${component}-chevron`).boundingBox();
    const label = await root.locator(`.${component}-label`).boundingBox();
    if (!clear || !chevron || !label) throw new Error('clear, chevron or label has no box');
    await info.attach(`${id}-${info.project.name}`, {
      body: await root.screenshot({ path: info.outputPath(`${id}.png`) }),
      contentType: 'image/png',
    });
    expect(label.x + label.width).toBeLessThanOrEqual(clear.x + 0.5);
    expect(clear.x + clear.width).toBeLessThanOrEqual(chevron.x + 0.5);
  });
}
