import { defineConfig, devices } from '@playwright/test';

/**
 * The responsive, RTL/LTR and accessibility matrix for the public site.
 *
 * Four projects cover the two directions and the two themes. Each project runs the
 * same route list at the widths that matter, so a failure names the route, the width,
 * the direction and the theme it broke in.
 *
 * The site is served by the built SSR server. The browser's own API calls are pointed
 * at a live API through a route rule in e2e/fixtures.ts, because the browser build
 * asks its own origin for /api/v1 and the SSR server does not proxy it.
 */
const apiUrl = process.env.MARSEILIA_API_URL ?? 'http://127.0.0.1:5199/api/v1';
const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:4100';

const directions = ['rtl', 'ltr'] as const;
const themes = ['light', 'dark'] as const;

export default defineConfig({
  testDir: './e2e',
  // The dashboard specs live in the same folder but drive the dashboard build on its own server
  // (playwright.dashboard.config.ts). Without this the public run collects them and they cannot pass.
  testIgnore: /dashboard-(visual|shell)\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  timeout: 60_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: baseUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: directions.flatMap((direction) =>
    themes.map((theme) => ({
      name: `${direction}-${theme}`,
      use: { ...devices['Desktop Chrome'] },
      metadata: { direction, theme },
    })),
  ),
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run build:public && npm run serve:ssr:e2e',
        url: baseUrl,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: { MARSEILIA_API_URL: apiUrl },
      },
});
