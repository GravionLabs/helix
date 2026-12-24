import { defineConfig, devices } from '@playwright/test';

// Pointer and smoke tests against the demo (`pnpm test:e2e`); a running `pnpm start` is reused. With
// `DEMO_DIST` (the folder of a built demo) that build is served and tested instead, as CI does.
const baseURL = process.env['DEMO_URL'] ?? 'http://localhost:4200';
const dist = process.env['DEMO_DIST'];
const ci = !!process.env['CI'];

export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.ts',
  outputDir: '../../../test-results/e2e',
  forbidOnly: ci,
  // one retry, so a single hiccup of a browser does not block a pull request
  retries: ci ? 1 : 0,
  reporter: ci
    ? [['list'], ['html', { open: 'never', outputFolder: '../../../test-results/e2e-report' }]]
    : 'list',
  use: { baseURL, screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: dist ? 'node apps/helix-demo/e2e/serve-dist.mjs' : 'pnpm start',
    cwd: '../../..',
    url: baseURL,
    // another server on the port would not be the build under test
    reuseExistingServer: !dist,
    timeout: 300_000,
  },
});
