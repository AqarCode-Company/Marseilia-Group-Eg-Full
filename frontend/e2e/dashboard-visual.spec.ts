import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { AUDIT_WIDTHS, SCREENS, WIDTHS, openScreen, overflowOf, type DashboardState } from './dashboard-matrix';

/**
 * The dashboard layout matrix for the six screens the design system changed.
 *
 * Screenshots are compared only when VISUAL_BASELINE=1 is set, the same way the public-site
 * matrix works: the first run writes the baselines, later runs compare against them.
 */
test.describe('dashboard layout', () => {
  for (const screen of SCREENS) {
    const states: DashboardState[] = screen.stateful ? ['happy', 'empty'] : ['happy'];

    for (const state of states) {
      test(`${screen.name} (${state}) holds its width`, async ({ page }) => {
        for (const width of WIDTHS) {
          await openScreen(page, screen, { width, state });
          const sizes = await overflowOf(page);
          expect(
            sizes.scrollWidth,
            `${screen.name} ${state} at ${width}px is ${sizes.scrollWidth} wide against a ${sizes.clientWidth} viewport`,
          ).toBeLessThanOrEqual(sizes.clientWidth + 1);
        }
      });

      test(`${screen.name} (${state}) matches its baseline`, async ({ page }) => {
        test.skip(!process.env.VISUAL_BASELINE, 'set VISUAL_BASELINE=1 to compare screenshots');

        for (const width of WIDTHS) {
          await openScreen(page, screen, { width, state });
          await expect(page).toHaveScreenshot(`${screen.name}-${state}-${width}.png`, { fullPage: false });
        }
      });

      test(`${screen.name} (${state}) has no accessibility violations`, async ({ page }) => {
        for (const width of AUDIT_WIDTHS) {
          await openScreen(page, screen, { width, state });
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(
            violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.help}`),
            `${screen.name} ${state} at ${width}px`,
          ).toEqual([]);
        }
      });
    }
  }
});
