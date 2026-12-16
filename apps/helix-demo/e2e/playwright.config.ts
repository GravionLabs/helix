import { defineConfig, devices } from '@playwright/test';

// Pointer tests against the demo (`pnpm test:e2e`); a running `pnpm start` is reused.
const baseURL = process.env['DEMO_URL'] ?? 'http://localhost:4200';

export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.ts',
  outputDir: '../../../test-results/e2e',
  use: { baseURL },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'pnpm start',
    cwd: '../../..',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
