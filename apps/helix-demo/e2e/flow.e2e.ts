import { expect, test } from '@playwright/test';
import { pointerClick } from './pointer';

test.beforeEach(async ({ page }) => {
  await page.goto('/flow/overview');
});

test('hx-flow: draws the loops beside the nodes and tells the chosen step', async ({ page }) => {
  const flow = page.locator('hx-flow').first();
  await expect(flow.locator('.hx-flow-node')).toHaveCount(6);
  await expect(flow.locator('.hx-flow-node[data-state="current"]')).toBeVisible();
  await expect(flow.locator('.hx-flow-node[data-state="failed"]')).toBeVisible();

  // the way back and the self loop have a drawn line that reaches below their nodes
  const bottom = async (selector: string) => {
    const box = await flow.locator(selector).boundingBox();
    return box!.y + box!.height;
  };
  const build = await bottom('[data-node-id="build"]');
  for (const route of ['back', 'self']) {
    const line = `[data-route="${route}"] .f-connection-path`;
    await expect.poll(() => bottom(line)).toBeGreaterThan(build);
  }

  await pointerClick(page, flow.locator('[data-node-id="test"]'));
  await expect(page.getByText('Chosen: Test')).toBeVisible();
});

test('hx-flow: zooms and pans with keyboard and pointer, and fits again', async ({ page }) => {
  const flow = page.locator('hx-flow').first();
  const node = flow.locator('[data-node-id="plan"]');
  const box = async () => (await node.boundingBox())!;
  await expect(node).toBeVisible();
  await node.focus();
  await page.keyboard.press('0');
  // the fit is animated: wait until the node stands still
  const settled = async () => {
    let last = -1;
    await expect
      .poll(async () => {
        const x = (await box()).x;
        const still = x === last;
        last = x;
        return still;
      })
      .toBe(true);
    return box();
  };
  const fitted = await settled();

  await page.keyboard.press('+');
  await expect.poll(async () => (await box()).width).toBeGreaterThan(fitted.width);
  await page.keyboard.press('0');
  await expect.poll(async () => (await box()).width).toBeCloseTo(fitted.width, 0);

  const before = await settled();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await box()).x).toBeCloseTo(before.x - 40, 0);

  // the pointer works on what is on the screen only
  await flow.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const beforeWheel = await settled();
  await page.mouse.move(
    beforeWheel.x + beforeWheel.width / 2,
    beforeWheel.y + beforeWheel.height / 2,
  );
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await box()).width).toBeGreaterThan(beforeWheel.width);

  // drag the background below the lines
  const view = (await flow.boundingBox())!;
  const panned = await settled();
  await page.mouse.move(view.x + 20, view.y + view.height - 10);
  await page.mouse.down();
  await page.mouse.move(view.x + 80, view.y + view.height - 10, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await box()).x).toBeGreaterThan(panned.x + 30);

  await flow.getByRole('button', { name: 'Fit' }).click();
  await expect.poll(async () => (await box()).x).toBeCloseTo(fitted.x, 0);
});
