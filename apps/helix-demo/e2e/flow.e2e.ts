import { expect, type Locator, test } from '@playwright/test';
import { pointerClick } from './pointer';

test.beforeEach(async ({ page }) => {
  await page.goto('/flow/overview');
});

/** The box of a node once it is inside its flow and stands still: the fit is done. */
async function settled(flow: Locator, node: Locator) {
  // WebKit applies the styles of the flow late while another stylesheet loads
  await expect(flow.locator('.hx-flow-viewport')).toHaveCSS('position', 'absolute');
  let last = -1;
  await expect
    .poll(async () => {
      const [view, box] = [(await flow.boundingBox())!, (await node.boundingBox())!];
      const inside = box.x >= view.x && box.x + box.width <= view.x + view.width;
      const still = inside && box.x === last;
      last = box.x;
      return still;
    })
    .toBe(true);
  return (await node.boundingBox())!;
}

test('hx-flow: draws the loops beside the nodes and tells the chosen step', async ({ page }) => {
  const flow = page.locator('hx-flow').first();
  await expect(flow.locator('.hx-flow-node')).toHaveCount(6);
  await expect(flow.locator('.hx-flow-node[data-state="current"]')).toBeVisible();
  await expect(flow.locator('.hx-flow-node[data-state="failed"]')).toBeVisible();

  // the way back and the self loop have a drawn line that reaches clearly below their node
  const box = async (selector: string) => (await flow.locator(selector).boundingBox())!;
  for (const route of ['back', 'self']) {
    // how far below `build` the line reaches, in the pixels of the layout: a node is 100 high
    await expect
      .poll(async () => {
        const node = await box('[data-node-id="build"]');
        const line = await box(`[data-route="${route}"] .f-connection-path`);
        return (line.y + line.height - node.y - node.height) / (node.height / 100);
      })
      .toBeGreaterThan(20);
  }

  const step = flow.locator('[data-node-id="test"]');
  await settled(flow, step);
  await pointerClick(page, step);
  await expect(page.getByText('Chosen: Test')).toBeVisible();
});

test('hx-flow: keeps the order for Tab after a click, and a drag on a node only pans', async ({
  page,
}) => {
  const flow = page.locator('hx-flow').first();
  const build = flow.locator('[data-node-id="build"]');
  const order = ['plan', 'build', 'test', 'review', 'docs', 'merge'];
  await flow.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await settled(flow, build);
  await pointerClick(page, build);
  await expect(page.getByText('Chosen: Build')).toBeVisible();

  // Safari moves the focus with Tab to such elements only with Alt
  const tab = test.info().project.name === 'webkit' ? 'Alt+Tab' : 'Tab';
  await flow.locator('[data-node-id="plan"]').focus();
  for (const id of order.slice(1)) {
    await page.keyboard.press(tab);
    await expect(flow.locator(`[data-node-id="${id}"]`)).toBeFocused();
  }

  await page.keyboard.press('0');
  const review = flow.locator('[data-node-id="review"]');
  const from = await settled(flow, review);
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 90, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await review.boundingBox())!.x).toBeLessThan(from.x - 60);
  await expect(page.getByText('Chosen: Build')).toBeVisible();
});

test('hx-flow: zooms and pans with keyboard and pointer, and fits again', async ({ page }) => {
  const flow = page.locator('hx-flow').first();
  const node = flow.locator('[data-node-id="plan"]');
  const box = async () => (await node.boundingBox())!;
  await settled(flow, node);
  await node.focus();
  await page.keyboard.press('0');
  // the fit is animated: wait until the node stands still, inside the view or not
  const still = async () => {
    let last = -1;
    await expect
      .poll(async () => {
        const x = (await box()).x;
        const same = x === last;
        last = x;
        return same;
      })
      .toBe(true);
    return box();
  };
  const fitted = await still();

  await page.keyboard.press('+');
  await expect.poll(async () => (await box()).width).toBeGreaterThan(fitted.width);
  await page.keyboard.press('0');
  await expect.poll(async () => (await box()).width).toBeCloseTo(fitted.width, 0);

  const before = await still();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await box()).x).toBeCloseTo(before.x - 40, 0);

  // the pointer works on what is on the screen only
  await flow.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const beforeWheel = await still();
  await page.mouse.move(
    beforeWheel.x + beforeWheel.width / 2,
    beforeWheel.y + beforeWheel.height / 2,
  );
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await box()).width).toBeGreaterThan(beforeWheel.width);

  // drag the background below the lines
  const view = (await flow.boundingBox())!;
  const panned = await still();
  await page.mouse.move(view.x + 20, view.y + view.height - 10);
  await page.mouse.down();
  await page.mouse.move(view.x + 80, view.y + view.height - 10, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await box()).x).toBeGreaterThan(panned.x + 30);

  await flow.getByRole('button', { name: 'Fit' }).click();
  await expect.poll(async () => (await box()).x).toBeCloseTo(fitted.x, 0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`hx-flow: chooses a line beside what is drawn and by keyboard, marked in ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    if (colorScheme === 'dark') {
      await page.evaluate(() => document.documentElement.classList.add('app-dark'));
    }
    const flow = page.locator('hx-flow').first();
    await flow.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await settled(flow, flow.locator('[data-node-id="build"]'));
    const line = flow.getByRole('button', { name: 'Plan to Build, done' });
    const drawn = line.locator('.f-connection-path');
    await expect(drawn).toHaveCSS('stroke-width', '1.5px');

    // 7 px of the layout beside the drawn line, which is 1.5 wide: a node is 220 wide there
    const scale = (await flow.locator('[data-node-id="plan"]').boundingBox())!.width / 220;
    const box = (await drawn.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height / 2 + 7 * scale);
    await expect(page.getByText('Chosen: Plan to Build')).toBeVisible();
    await expect(line).toHaveAttribute('aria-current', 'true');
    await expect(drawn).toHaveCSS('stroke-width', '4px');

    const view = (await flow.boundingBox())!;
    await page.mouse.click(view.x + 20, view.y + view.height - 10);
    await expect(page.getByText('Chosen: none')).toBeVisible();
    await expect(drawn).toHaveCSS('stroke-width', '1.5px');

    const step = flow.locator('[data-node-id="plan"]');
    await step.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Chosen: Plan')).toBeVisible();
    const ring = () =>
      step.evaluate((element) => {
        const { borderTopWidth, borderTopStyle } = getComputedStyle(element, '::after');
        return `${borderTopWidth} ${borderTopStyle}`;
      });
    expect(await ring()).toBe('3px solid');

    await line.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Chosen: Plan to Build')).toBeVisible();
  });
}

test('hx-flow: the main way is straight, and every line starts and ends on its node', async ({
  page,
}) => {
  await page.goto('/flow/pipeline');
  const flow = page.locator('hx-flow').first();
  const node = (id: string) => flow.locator(`[data-node-id="${id}"]`);
  await settled(flow, node('start'));
  await expect(flow.locator('.hx-flow-node')).toHaveCount(9);
  await expect(flow.locator('[data-state]')).toHaveCount(0);
  const top = (await node('start').boundingBox())!.y;
  for (const id of ['implement', 'review', 'done']) {
    expect((await node(id).boundingBox())!.y).toBeCloseTo(top, 0);
  }
  // the browser draws each line from a node's side: the path of a straight main way has no height
  // (`getBBox`, as `boundingBox` also counts the arrowhead)
  for (const line of await flow.locator('[data-main] .f-connection-path').all()) {
    await expect
      .poll(() => line.evaluate((path: SVGPathElement) => path.getBBox().height))
      .toBeLessThan(1);
  }
});
