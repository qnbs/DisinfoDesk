import { defineConfig, devices } from '@playwright/test';

/** Set to test an already running deployment (e.g. the container) instead of the preview. */
const externalBaseURL = process.env.E2E_BASE_URL?.replace(/\/*$/, '/');

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  // In CI: GitHub-Annotations + HTML-Report unter ./playwright-report (Artifact-Upload im Workflow)
  reporter: process.env.CI
    ? [
        ['github'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
      ]
    : [['html', { open: 'on-failure' }]],
  timeout: 30_000,

  use: {
    baseURL: externalBaseURL ?? 'http://localhost:4173/DisinfoDesk/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: externalBaseURL
    ? undefined
    : {
        command: 'pnpm run preview',
        url: 'http://localhost:4173/DisinfoDesk/',
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
