import { expect, test } from '@playwright/test';

// The settings view under a content security policy without inline styles: `style-src` holds the own origin
// and the nonce Angular is given, no `'unsafe-inline'`. Guide: docs/HELIX-APP.md, "Settings in a web app".
const NONCE = 'settings-e2e';

test('the settings view works under a policy without inline styles', async ({ page }) => {
  await page.route('**/app/settings-server', async (route) => {
    const response = await route.fetch();
    // what a server does for each answer: the nonce for Angular, and on the styles the build inlined
    const html = (await response.text())
      .replace('<app-root', `<app-root ngCspNonce="${NONCE}"`)
      .replaceAll('<style>', `<style nonce="${NONCE}">`);
    await route.fulfill({
      response,
      body: html,
      headers: {
        ...response.headers(),
        'content-security-policy': `style-src 'self' 'nonce-${NONCE}'`,
      },
    });
  });
  // every violation that comes from the view: a blocked `style` attribute, or a `<style>` without the nonce
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { violations });
    document.addEventListener('securitypolicyviolation', (event) => {
      const target = event.target as Element | null;
      if (target?.closest?.('hx-settings-view') || target?.nodeName === 'STYLE') {
        violations.push(
          `${event.violatedDirective} ${target.nodeName} ${target.outerHTML.slice(0, 100)}`,
        );
      }
    });
  });

  await page.goto('/app/settings-server');
  const view = page.locator('hx-settings-view');
  const address = view.getByRole('textbox', { name: 'Address' });
  await address.fill('admin');
  await address.blur();
  await view.getByRole('button', { name: 'Save' }).click();

  await expect(view.getByText('The address "admin" is reserved.')).toBeVisible();
  await expect(address).toBeFocused();
  await expect(view.getByText('You are an editor.')).toBeVisible();
  // the styles of the view are applied: without them the reason would be an inline element
  await expect(view.locator('.hx-settings-reason')).toHaveCSS('display', 'block');
  expect(
    await page.evaluate(() => (window as unknown as { violations: string[] }).violations),
  ).toEqual([]);
});
