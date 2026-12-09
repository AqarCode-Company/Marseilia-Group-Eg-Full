import type { Page } from '@playwright/test';

export type Direction = 'rtl' | 'ltr';
export type Theme = 'light' | 'dark';

/** The routes the matrix covers, with the name used in a screenshot file. */
export const ROUTES = [
  { path: '/', name: 'home' },
  { path: '/properties', name: 'properties' },
  { path: '/projects', name: 'projects' },
  { path: '/group', name: 'group' },
  { path: '/services', name: 'services' },
  { path: '/about', name: 'about' },
  { path: '/contact', name: 'contact' },
  { path: '/sell-or-rent', name: 'sell-or-rent' },
  { path: '/request-property', name: 'request-property' },
] as const;

/** The widths this project has to hold at, and the two that get an axe scan. */
export const WIDTHS = [390, 768, 1440] as const;
export const AUDIT_WIDTHS = [390, 1440] as const;

/**
 * Open a route in a known direction and theme.
 *
 * The document is Arabic and RTL by default; the app switches to English and LTR from
 * the saved language, which the inline bootstrap in index.html reads before the first
 * paint. Setting it before navigation is what a returning visitor's browser does.
 */
export async function openRoute(
  page: Page,
  route: string,
  options: { direction: Direction; theme: Theme; width: number },
): Promise<void> {
  const { direction, theme, width } = options;

  await page.setViewportSize({ width, height: 900 });

  // The hero film and the contact film never go idle, and a matrix does not need them:
  // they would make every wait slow and every screenshot a different frame.
  await page.route('**/video/**', (handler) => handler.abort());

  await page.addInitScript((lang: string) => {
    window.localStorage.setItem('marseilia.lang', lang);
  }, direction === 'ltr' ? 'en' : 'ar');

  const separator = route.includes('?') ? '&' : '?';
  await page.goto(`${route}${separator}theme=${theme}`, { waitUntil: 'domcontentloaded' });

  // Wait for the shell to have rendered and the bootstrap to have applied the direction,
  // rather than for the network, which is never quiet on a page with media.
  await page.waitForFunction(
    (expected) => {
      const root = document.querySelector('app-root');
      const dir = document.documentElement.getAttribute('dir') ?? 'rtl';
      return !!root && root.children.length > 0 && dir === expected;
    },
    direction,
    { timeout: 20_000 },
  );
  await page.waitForTimeout(400);
}
