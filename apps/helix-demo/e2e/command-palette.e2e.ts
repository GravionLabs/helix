import { expect, type Locator, type Page, test } from '@playwright/test';

const field = (page: Page) =>
  page.getByRole('combobox', { name: 'Command palette' });
const dialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Command palette' });
const list = (page: Page) =>
  page.locator('.hx-command-palette .hx-quick-pick-scroll');

const box = async (locator: Locator) => (await locator.boundingBox())!;

/** The highlighted row lies within the list, and no heading covers it. */
async function expectActiveRowInView(page: Page): Promise<void> {
  await expect
    .poll(() =>
      list(page).evaluate((scroll) => {
        const row = scroll.querySelector('[role=option][aria-selected=true]')!;
        const r = row.getBoundingClientRect();
        const s = scroll.getBoundingClientRect();
        const covered = [
          ...scroll.querySelectorAll('.hx-quick-pick-heading'),
        ].some((heading) => {
          const h = heading.getBoundingClientRect();
          return h.top < r.bottom - 1 && h.bottom > r.top + 1;
        });
        return r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && !covered;
      }),
    )
    .toBe(true);
}

for (const height of [800, 500]) {
  test.describe(`command palette, window height ${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height });
      await page.goto('/app/commands');
      await page.getByRole('switch', { name: 'Many commands' }).check();
      await page.locator('.open-palette').click();
      await expect(field(page)).toBeFocused();
    });

    test('the field keeps its position while the list is scrolled', async ({
      page,
    }) => {
      const before = await box(field(page));
      await list(page).hover();
      await page.mouse.wheel(0, 600);
      await expect
        .poll(() => list(page).evaluate((el) => el.scrollTop))
        .toBeGreaterThan(0);
      expect(await box(field(page))).toEqual(before);
    });

    test('the highlighted row stays in view with the arrows', async ({
      page,
    }) => {
      const before = await box(field(page));
      for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');
      await expectActiveRowInView(page);
      // upwards the row reaches the top of the list, where the heading sticks
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('ArrowUp');
        await expectActiveRowInView(page);
      }
      expect(await box(field(page))).toEqual(before);
    });

    test('is at most 60% high, shrinks to few rows and keeps its top edge', async ({
      page,
    }) => {
      const full = await box(dialog(page));
      expect(full.height).toBeLessThanOrEqual(height * 0.6 + 1);
      expect(full.height).toBeGreaterThan(height * 0.55);

      await field(page).fill('Create tag');
      await expect(dialog(page).getByRole('option')).toHaveCount(1);
      const few = await box(dialog(page));
      expect(few.height).toBeLessThan(height * 0.3);
      expect(few.y).toBe(full.y);
    });

    test('the heading of the group in view sticks to the top of the list', async ({
      page,
    }) => {
      const heading = list(page).getByText('Recent files', { exact: true });
      // the group starts further down: scroll until its first rows have left the list
      await heading.evaluate((el) => {
        const scroll = el.closest('.hx-quick-pick-scroll')!;
        const group = el.parentElement!.getBoundingClientRect();
        scroll.scrollTop +=
          group.top - scroll.getBoundingClientRect().top + 200;
      });
      await expect
        .poll(async () =>
          Math.abs((await box(heading)).y - (await box(list(page))).y),
        )
        .toBeLessThanOrEqual(1);
    });
  });
}

test.describe('command palette, height follows the viewport (#1808)', () => {
  test('an app sets the limit with --h-command-palette-max-height, the window less 2rem stays the bound', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/app/commands');
    await page.getByRole('switch', { name: 'Many commands' }).check();
    const setLimit = (value: string) =>
      page.evaluate(
        (v) =>
          document.documentElement.style.setProperty(
            '--h-command-palette-max-height',
            v,
          ),
        value,
      );
    await setLimit('600px');
    await page.locator('.open-palette').click();
    await expect(field(page)).toBeFocused();
    expect((await box(dialog(page))).height).toBeCloseTo(600, 0);

    // a value above the window is capped at the window less 2rem (the root font size sets the rem)
    await setLimit('100dvh');
    const rem = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    await expect
      .poll(async () => (await box(dialog(page))).height)
      .toBeCloseTo(800 - 2 * rem, 0);

    // a percentage, `none` or an invalid value cannot lift the palette above the window less 2rem either
    for (const value of ['85%', '100%', 'none', '80']) {
      await setLimit(value);
      await expect
        .poll(async () => (await box(dialog(page))).height)
        .toBeLessThanOrEqual(800 - 2 * rem + 1);
    }
  });

  test('on a phone of 390 x 400 px the field, a row and the hints stay visible and only the list scrolls', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await page.goto('/app/commands');
    await page.getByRole('switch', { name: 'Many commands' }).check();
    await page.locator('.open-palette').click();
    await expect(field(page)).toBeFocused();

    const fieldBox = await box(field(page));
    const rowBox = await box(dialog(page).getByRole('option').first());
    const hintsBox = await box(page.locator('.hx-command-palette-hints'));
    for (const r of [fieldBox, rowBox, hintsBox]) {
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.y + r.height).toBeLessThanOrEqual(400);
    }
    const dialogBox = await box(dialog(page));
    expect(dialogBox.height).toBeLessThanOrEqual(400 - 32 + 1);
    expect(
      await list(page).evaluate((el) => el.scrollHeight > el.clientHeight),
    ).toBe(true);
  });
});
