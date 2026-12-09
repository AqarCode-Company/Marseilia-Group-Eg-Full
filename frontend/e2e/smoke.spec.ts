import AxeBuilder from '@axe-core/playwright';
import { expect, test, type TestInfo } from '@playwright/test';
import { AUDIT_WIDTHS, openRoute, ROUTES, WIDTHS, type Direction, type Theme } from './fixtures';

/**
 * Page level horizontal overflow that exists on main today, recorded against #9.
 *
 * A combination listed here is reported as an annotation instead of failing the run, so
 * the matrix can gate new work while the recorded defects are fixed. Anything that is not
 * listed fails, which is what stops a new overflow from slipping in.
 *
 * Measured on 2026-12-09 against the built site at c5a20c1:
 *   - 390px RTL: every route is 17px wider than the viewport. The off-screen skip link
 *     (`.skip-link`, `inset-inline-start: -9999px`) lands to the right in RTL.
 *   - 768px, both directions: every route overflows. The header action group
 *     (`ms-auto flex items-center gap-2` with the primary CTA) ends 11px past the edge,
 *     and the project carousel adds another 88px on the four routes that carry it.
 */
const KNOWN_OVERFLOW: { width: number; direction: Direction; note: string }[] = [
  { width: 390, direction: 'rtl', note: '#9: off-screen skip link adds 17px in RTL' },
  { width: 768, direction: 'ltr', note: '#9: header action group and project carousel at the md breakpoint' },
  { width: 768, direction: 'rtl', note: '#9: header action group and project carousel at the md breakpoint' },
];

/** The direction and theme this project runs, so every failure names them. */
function projectOptions(testInfo: TestInfo): { direction: Direction; theme: Theme } {
  return testInfo.project.metadata as { direction: Direction; theme: Theme };
}

test.describe('responsive layout', () => {
  for (const route of ROUTES) {
    test(`${route.path} has no page level horizontal overflow`, async ({ page }, testInfo) => {
      const { direction, theme } = projectOptions(testInfo);

      for (const width of WIDTHS) {
        await openRoute(page, route.path, { direction, theme, width });
        const known = KNOWN_OVERFLOW.find((entry) => entry.width === width && entry.direction === direction);

        // The bootstrap has to have taken effect, or the width proves nothing about this direction.
        const applied = await page.evaluate(() => ({
          dir: document.documentElement.getAttribute('dir'),
          theme: document.documentElement.getAttribute('data-theme'),
        }));
        expect(applied.dir, `${route.path} at ${width}px`).toBe(direction);
        expect(applied.theme, `${route.path} at ${width}px`).toBe(theme);

        const sizes = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        const overflows = sizes.scrollWidth > sizes.clientWidth + 1;
        if (overflows && known) {
          testInfo.annotations.push({
            type: 'known-overflow',
            description: `${route.path} at ${width}px: ${sizes.scrollWidth} > ${sizes.clientWidth} (${known.note})`,
          });
          continue;
        }

        expect(
          sizes.scrollWidth,
          `${route.path} overflows at ${width}px (${sizes.scrollWidth} > ${sizes.clientWidth})`,
        ).toBeLessThanOrEqual(sizes.clientWidth + 1);
      }
    });
  }
});

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    test(`${route.path} has no critical accessibility violations`, async ({ page }, testInfo) => {
      const { direction, theme } = projectOptions(testInfo);
      const findings: string[] = [];

      for (const width of AUDIT_WIDTHS) {
        await openRoute(page, route.path, { direction, theme, width });

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        await testInfo.attach(`axe-${route.name}-${width}.json`, {
          body: JSON.stringify(results.violations, null, 2),
          contentType: 'application/json',
        });

        for (const violation of results.violations) {
          findings.push(`${width}px ${violation.impact}: ${violation.id} (${violation.nodes.length} nodes)`);
        }

        // Critical is the gate. Serious and below are reported here and on the
        // annotation so they can be worked through without stopping every merge.
        const critical = results.violations.filter((violation) => violation.impact === 'critical');
        expect(
          critical.map((violation) => `${violation.id}: ${violation.nodes.length} node(s)`),
          `${route.path} at ${width}px`,
        ).toEqual([]);
      }

      testInfo.annotations.push({
        type: 'axe',
        description: findings.length ? findings.join(' | ') : 'no violations',
      });
    });
  }
});

/**
 * Baselines are generated on demand, not on every run: `npm run e2e:baseline`.
 * A committed baseline is only useful from the environment that produced it, so the
 * default matrix skips them and CI enables them once it has a seeded environment.
 */
test.describe('visual baseline', () => {
  test.skip(!process.env.VISUAL_BASELINE, 'set VISUAL_BASELINE=1 to compare screenshots');

  const shotRoutes = ROUTES.filter((route) => ['home', 'properties', 'contact'].includes(route.name));

  for (const route of shotRoutes) {
    test(`${route.path} matches its baseline`, async ({ page }, testInfo) => {
      const { direction, theme } = projectOptions(testInfo);

      for (const width of [390, 1440] as const) {
        await openRoute(page, route.path, { direction, theme, width });
        await expect(page).toHaveScreenshot(`${route.name}-${width}.png`, { fullPage: false });
      }
    });
  }
});
