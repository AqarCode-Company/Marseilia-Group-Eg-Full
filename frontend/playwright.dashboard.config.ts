import { defineConfig, devices } from '@playwright/test';

/**
 * The layout matrix for the dashboard: the six screens the design system changed, at the
 * three widths the dashboard has to hold, in Arabic RTL. One project, because the dashboard
 * has no English mode and the matrix covers the light theme only for now.
 *
 * The build is served by e2e/dashboard-serve.mjs under the /dashboard base href, with the
 * API answered from e2e/api-fixtures/dashboard (hand-written payloads - see the note there).
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: /dashboard-(visual|shell)\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-dashboard' }]],
  timeout: 90_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide' },
  },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.DASHBOARD_BASE_URL ?? 'http://127.0.0.1:4120',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [{ name: 'dashboard-rtl-light' }],
  webServer: process.env.DASHBOARD_BASE_URL
    ? undefined
    : {
        command: 'node e2e/dashboard-serve.mjs',
        url: 'http://127.0.0.1:4120/dashboard/index.html',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
