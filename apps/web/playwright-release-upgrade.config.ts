import { defineConfig, devices } from '@playwright/test';

const externalBaseURL = process.env.E2E_BASE_URL?.replace(/\/*$/, '/');

export default defineConfig({
  testDir: './e2e-release-upgrade',
  outputDir: 'test-results/release-upgrade',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  timeout: 120_000,
  // A page that is still loading must not look like lost data.
  expect: { timeout: 20_000 },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: externalBaseURL ?? 'http://localhost:4173/DisinfoDesk/',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'pnpm run preview',
        url: 'http://localhost:4173/DisinfoDesk/',
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
