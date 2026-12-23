import { expect, test } from '@playwright/test';
import { DEMO_ROUTES } from './routes';

test.describe.configure({ mode: 'parallel' });

// A page's source tabs ask for its stylesheet to learn whether it has one and hide the tab on a 404
// (`source-tabs.ts`); the browser logs that 404 all the same. Every other failed request is an error.
const OPTIONAL_SOURCE = /\/source\/.+\.scss$/;

for (const route of DEMO_ROUTES) {
  test(`${route} opens without an error`, async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(`uncaught: ${error.message}`));
    page.on('console', (message) => {
      const { url } = message.location();
      if (message.type() === 'error' && !OPTIONAL_SOURCE.test(url)) {
        errors.push(`console: ${message.text()} ${url}`);
      }
    });
    // Images and fonts of other hosts are answered empty: their outage must not fail a pull request.
    const origin = new URL(baseURL!).origin;
    await page.route(
      (url) => url.origin !== origin,
      // WebKit reports a stylesheet without the CSS content type as an error
      (request) =>
        request.fulfill({
          body: '',
          contentType: request.request().resourceType() === 'stylesheet' ? 'text/css' : undefined,
        }),
    );

    await page.goto(route, { waitUntil: 'networkidle' });

    // an unknown route redirects to /notfound
    expect(new URL(page.url()).pathname).toBe(route);
    expect(errors).toEqual([]);
  });
}
