import type { Page } from '@playwright/test';
import {
  agents,
  authMe,
  authRefresh,
  byState,
  property12,
  referenceData,
  settings,
} from './api-fixtures/dashboard';

export type DashboardState = 'happy' | 'empty';

/** The six screens the design system changed. Everything else has not moved yet. */
export const SCREENS = [
  { path: '/properties', name: 'properties-list', stateful: true },
  { path: '/properties/12/edit', name: 'property-form', stateful: false },
  { path: '/crm', name: 'crm-list', stateful: true },
  { path: '/content', name: 'content-blocks', stateful: true },
  { path: '/settings', name: 'settings', stateful: false },
  { path: '/auth/login', name: 'login', stateful: false },
] as const;

export const WIDTHS = [320, 768, 1280] as const;
export const AUDIT_WIDTHS = [320, 1280] as const;

/**
 * Open a dashboard screen with the API stubbed.
 *
 * The dashboard asks for a session before it renders anything: the store calls /auth/refresh
 * on start and takes the user from there, so both answers are stubbed and no login is needed.
 */
export async function openScreen(
  page: Page,
  screen: { path: string; stateful: boolean },
  options: { width: number; state?: DashboardState },
): Promise<void> {
  const state: DashboardState = options.state ?? 'happy';

  await page.setViewportSize({ width: options.width, height: 900 });

  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url();
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

    if (url.includes('/auth/refresh')) return json(authRefresh);
    if (url.includes('/auth/me')) return json(authMe);
    if (url.includes('/admin/content-blocks')) return json(byState.content[state]);
    if (url.includes('/admin/settings')) return json(settings);
    if (url.includes('/admin/projects/options')) return json({ locations: referenceData.locations, developers: [] });
    if (url.includes('/admin/projects')) return json([]);
    if (url.includes('/admin/branches')) return json([]);
    if (url.includes('/public/reference-data')) return json(referenceData);
    if (/\/admin\/properties\/12$/.test(url)) return json(property12);
    if (url.includes('/admin/properties')) return json(byState.properties[state]);
    if (url.includes('/admin/leads')) return json(byState.crm[state]);
    if (url.includes('/admin/agents')) return json(agents);
    return json({});
  });

  await page.goto(`/dashboard${screen.path}`, { waitUntil: 'domcontentloaded' });

  // The shell renders the sidebar before the route's own data arrives; waiting for it means the
  // screenshot is of a rendered screen, not of the loading skeleton.
  await page.waitForFunction(
    () => {
      const root = document.querySelector('app-root');
      return !!root && root.children.length > 0 && !!document.querySelector('aside, nav');
    },
    undefined,
    { timeout: 20_000 },
  );
  await page.waitForTimeout(600);
}

/** Page level horizontal overflow, as the public-site matrix measures it. */
export async function overflowOf(page: Page): Promise<{ scrollWidth: number; clientWidth: number }> {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}
