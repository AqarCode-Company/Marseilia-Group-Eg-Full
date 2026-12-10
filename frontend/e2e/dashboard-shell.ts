import type { Page } from '@playwright/test';
import { agents, authMe, authRefresh, leadsPage, referenceData, settings } from './api-fixtures/dashboard';

/**
 * The shell states the screen matrix never visits.
 *
 * The six-screen matrix proves the screens. This proves the frame around them: the sidebar at the
 * top and at its end, the content scrolled under a fixed sidebar, the phone nav with the active
 * item far along the row, a long title, dark, scaled text, the loading bar and the skip link.
 */
export type ShellState = {
  name: string;
  path: string;
  width: number;
  height: number;
  theme?: 'light' | 'dark';
  /** Root font size as a percentage: Arabic at 200% is where titles and labels usually break. */
  textScale?: number;
  longUserName?: boolean;
  /** Hold the list request so the loading bar is on screen for the shot. */
  slowApi?: boolean;
  focusSkipLink?: boolean;
  scrollContentToBottom?: boolean;
  scrollSidebarToEnd?: boolean;
};

export const SHELL_STATES: ShellState[] = [
  { name: 'desktop-top', path: '/crm', width: 1280, height: 800 },
  { name: 'desktop-content-scrolled', path: '/crm', width: 1280, height: 800, scrollContentToBottom: true },
  { name: 'desktop-sidebar-scrolled', path: '/crm', width: 1280, height: 480, scrollSidebarToEnd: true },
  { name: 'desktop-dark', path: '/crm', width: 1280, height: 800, theme: 'dark' },
  { name: 'desktop-text-200', path: '/crm', width: 1280, height: 800, textScale: 200 },
  { name: 'desktop-long-title', path: '/directory/branches', width: 1280, height: 800 },
  { name: 'desktop-long-user', path: '/crm', width: 1280, height: 800, longUserName: true },
  { name: 'desktop-loading', path: '/crm', width: 1280, height: 800, slowApi: true },
  { name: 'desktop-skip-link', path: '/crm', width: 1280, height: 800, focusSkipLink: true },
  { name: 'phone-top', path: '/crm', width: 320, height: 700 },
  { name: 'phone-far-item', path: '/settings', width: 320, height: 700 },
  { name: 'phone-long-title', path: '/directory/branches', width: 320, height: 700 },
  { name: 'phone-text-200', path: '/crm', width: 320, height: 700, textScale: 200 },
  { name: 'phone-dark', path: '/crm', width: 320, height: 700, theme: 'dark' },
];

const LONG_NAME = 'أحمد محمود عبد الرحمن السيد الشافعي';

/** Enough rows that the content column has somewhere to scroll on every state. */
const leads = {
  ...leadsPage,
  items: Array.from({ length: 14 }, (_, index) => ({
    ...leadsPage.items[index % leadsPage.items.length],
    id: index + 1,
    contactName: `عميل ${index + 1}`,
    fullName: `عميل ${index + 1}`,
  })),
  page: 1,
  totalPages: 1,
};

export async function openShellState(page: Page, state: ShellState): Promise<void> {
  await page.setViewportSize({ width: state.width, height: state.height });

  if (state.theme === 'dark') {
    await page.addInitScript(() => window.localStorage.setItem('marseilia.theme', 'dark'));
  }

  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url();
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

    if (url.includes('/auth/refresh')) return json(authRefresh);
    if (url.includes('/auth/me')) return json({ ...authMe, fullName: state.longUserName ? LONG_NAME : authMe.fullName });
    if (url.includes('/admin/settings')) return json(settings);
    if (url.includes('/admin/projects/options')) return json({ locations: [], developers: [] });
    if (url.includes('/admin/projects')) return json([]);
    if (url.includes('/admin/branches')) return json([]);
    if (url.includes('/admin/leads')) {
      if (state.slowApi) await new Promise((resolve) => setTimeout(resolve, 1500));
      return json(leads);
    }
    if (url.includes('/admin/agents')) return json(agents);
    if (url.includes('/public/reference-data')) return json(referenceData);
    return json({});
  });

  await page.goto(`/dashboard${state.path}`, { waitUntil: 'domcontentloaded' });

  await page.waitForFunction(() => {
    const root = document.querySelector('app-root');
    return !!root && root.children.length > 0;
  }, undefined, { timeout: 20_000 });

  if (state.textScale) {
    await page.addStyleTag({ content: `html { font-size: ${state.textScale}% }` });
  }

  // The loading state is a moment, not a screen: shoot it while the request is still open.
  await page.waitForTimeout(state.slowApi ? 300 : 900);

  if (state.focusSkipLink) {
    await page.keyboard.press('Tab');
  }
  if (state.scrollContentToBottom) {
    await page.evaluate(() => {
      const aside = document.querySelector('aside');
      const column = aside?.nextElementSibling;
      if (column instanceof HTMLElement) column.scrollTop = column.scrollHeight;
    });
    await page.waitForTimeout(300);
  }
  if (state.scrollSidebarToEnd) {
    await page.evaluate(() => {
      const aside = document.querySelector('aside');
      if (aside instanceof HTMLElement) aside.scrollTop = aside.scrollHeight;
    });
    await page.waitForTimeout(300);
  }
}

export type ShellMetrics = {
  overflowX: number;
  documentScrolls: number;
  sidebar: { top: number; height: number; scrollTop: number; scrollHeight: number; clientHeight: number } | null;
  content: { scrollTop: number; scrollHeight: number; clientHeight: number } | null;
  activeNavClipped: number | null;
  activeNavText: string | null;
  lastSidebarLinkVisible: boolean | null;
  mainBottom: number | null;
};

export async function shellMetrics(page: Page): Promise<ShellMetrics> {
  return page.evaluate(() => {
    const doc = document.scrollingElement as HTMLElement;
    const aside = document.querySelector('aside');
    const column = aside?.nextElementSibling;
    const main = document.querySelector('main');
    const nav = Array.from(document.querySelectorAll('nav')).find((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && element.scrollWidth > box.width;
    });
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    const navBox = nav?.getBoundingClientRect();
    const activeBox = active?.getBoundingClientRect();
    const sidebarLinks = aside ? Array.from(aside.querySelectorAll('a')) : [];
    const lastLink = sidebarLinks[sidebarLinks.length - 1];
    const asideBox = aside?.getBoundingClientRect();
    const lastBox = lastLink?.getBoundingClientRect();

    return {
      overflowX: doc.scrollWidth - doc.clientWidth,
      documentScrolls: doc.scrollHeight - doc.clientHeight,
      sidebar: asideBox
        ? {
            top: Math.round(asideBox.top),
            height: Math.round(asideBox.height),
            scrollTop: Math.round((aside as HTMLElement).scrollTop),
            scrollHeight: (aside as HTMLElement).scrollHeight,
            clientHeight: (aside as HTMLElement).clientHeight,
          }
        : null,
      content: column instanceof HTMLElement
        ? { scrollTop: Math.round(column.scrollTop), scrollHeight: column.scrollHeight, clientHeight: column.clientHeight }
        : null,
      activeNavClipped:
        navBox && activeBox
          ? Math.round(Math.max(0, navBox.left - activeBox.left) + Math.max(0, activeBox.right - navBox.right))
          : null,
      activeNavText: active?.textContent?.trim() ?? null,
      lastSidebarLinkVisible:
        asideBox && lastBox ? lastBox.top >= asideBox.top - 1 && lastBox.bottom <= asideBox.bottom + 1 : null,
      mainBottom: main ? Math.round(main.getBoundingClientRect().bottom) : null,
    };
  });
}
