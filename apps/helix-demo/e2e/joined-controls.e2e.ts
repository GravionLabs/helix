import { expect, type Locator, type Page, test } from '@playwright/test';

// What the contrast checks do not see: a control can have every color it needs and still be drawn wrong. Joined
// buttons share one border line, and a chosen button is filled up to its border, not only behind its text.
const THEMES = ['light', 'dark'] as const;

async function open(page: Page, route: string, theme: (typeof THEMES)[number]): Promise<void> {
  await page.goto(route, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: '*,*::before,*::after{transition:none!important;animation:none!important}',
  });
  await page.evaluate(
    (dark) => document.documentElement.classList.toggle('app-dark', dark),
    theme === 'dark',
  );
}

/** The neighbours in `groups` whose facing borders are both painted and lie side by side: a line of double width. */
const doubleLines = (groups: Locator) =>
  groups.evaluateAll((elements) => {
    const painted = (width: string, color: string, background: string) =>
      parseFloat(width) > 0 && !/^rgba\(.*, 0\)$/.test(color) && color !== background;
    return elements.flatMap((group) => {
      const buttons = [...group.querySelectorAll('button')];
      return buttons.slice(1).flatMap((button, i) => {
        const [before, after] = [getComputedStyle(buttons[i]), getComputedStyle(button)];
        const both =
          painted(before.borderRightWidth, before.borderRightColor, before.backgroundColor) &&
          painted(after.borderLeftWidth, after.borderLeftColor, after.backgroundColor);
        const gap = button.getBoundingClientRect().left - buttons[i].getBoundingClientRect().right;
        return both && gap > -0.5 ? [`${button.className}: ${gap}px`] : [];
      });
    });
  });

for (const theme of THEMES) {
  test(`joined buttons share one border line, ${theme}`, async ({ page }) => {
    for (const [route, selector] of [
      ['/uikit/button', '.hx-split-button:visible'],
      ['/uikit/button', '.hx-button-group:visible'],
      ['/uikit/input', '.hx-select-button:visible'],
    ]) {
      await open(page, route, theme);
      const groups = page.locator(selector);
      await expect(groups).not.toHaveCount(0);
      expect.soft(await doubleLines(groups), selector).toEqual([]);
    }
  });

  test(`disabled controls have one border color, ${theme}`, async ({ page }) => {
    await open(page, '/uikit/input', theme);
    const found = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.color = 'var(--h-border-control-disabled)';
      document.body.append(probe);
      const role = getComputedStyle(probe).color;
      probe.remove();
      const drawn = [
        'input.hx-input:disabled',
        '.hx-select-disabled',
        '.hx-multi-select-disabled',
        '.hx-date-picker-input:disabled',
        '.hx-input-number-button:disabled',
        'input.hx-checkbox:disabled',
        'input.hx-radio:disabled',
        '.hx-toggle-button-control:disabled',
      ].map((selector) => {
        const element = [...document.querySelectorAll(selector)].find((e) => e.checkVisibility());
        if (!element) return `${selector}: not in the demo`;
        // a faded ancestor changes the color that is seen
        let opacity = 1;
        for (let e: Element | null = element; e; e = e.parentElement) {
          opacity *= Number(getComputedStyle(e).opacity);
        }
        return `${selector}: ${getComputedStyle(element).borderBottomColor}, opacity ${opacity}`;
      });
      return drawn.filter((line) => !line.endsWith(`: ${role}, opacity 1`));
    });
    expect(found).toEqual([]);
  });

  test(`a chosen button is filled up to its border, ${theme}`, async ({ page }) => {
    await open(page, '/uikit/input', theme);
    for (const [button, content, checked] of [
      ['.hx-select-button-option', '.hx-select-button-content', '[aria-pressed=true]'],
      ['.hx-toggle-button-control', '.hx-toggle-button-content', '[aria-pressed=true]'],
    ]) {
      const chosen = page.locator(`${button}${checked}:enabled:visible`).first();
      const other = page.locator(`${button}:not(${checked}):enabled:visible`).first();
      const fill = (locator: Locator) =>
        locator.evaluate((element) => getComputedStyle(element).backgroundColor);
      await expect(chosen.locator(content)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(chosen.locator(content)).toHaveCSS('box-shadow', 'none');
      const rest = await fill(other);
      expect(await fill(chosen), button).not.toBe(rest);
      await chosen.hover();
      expect(await fill(chosen), `${button}, hovered`).not.toBe(rest);
    }
  });
}
