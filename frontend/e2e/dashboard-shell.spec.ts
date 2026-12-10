import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SHELL_STATES, openShellState, shellMetrics } from './dashboard-shell';

/**
 * The shell at every state the six-screen matrix does not visit.
 *
 * Findings are meant to be read as a list against these state names, not fixed from here: the
 * screenshot baselines are written only with VISUAL_BASELINE=1, the same way the screen matrix works.
 */
test.describe('dashboard shell', () => {
  for (const state of SHELL_STATES) {
    const desktop = state.width >= 1024;

    test(`${state.name} holds the frame`, async ({ page }) => {
      await openShellState(page, state);
      const metrics = await shellMetrics(page);

      expect(metrics.overflowX, `${state.name}: page wider than the viewport`).toBeLessThanOrEqual(1);

      if (desktop) {
        expect(metrics.documentScrolls, `${state.name}: the document scrolls, only the content column should`).toBeLessThanOrEqual(1);
      }

      if (state.scrollContentToBottom) {
        expect(metrics.sidebar?.top, `${state.name}: the sidebar moved with the content`).toBe(0);
        expect(metrics.content?.scrollTop ?? 0, `${state.name}: the content did not scroll`).toBeGreaterThan(0);
        expect(metrics.mainBottom ?? 0, `${state.name}: content ends below the viewport`).toBeLessThanOrEqual(state.height + 1);
      }

      if (state.scrollSidebarToEnd) {
        expect(metrics.sidebar?.scrollTop ?? 0, `${state.name}: the sidebar did not scroll inside itself`).toBeGreaterThan(0);
        expect(metrics.lastSidebarLinkVisible, `${state.name}: the last sidebar link is out of reach`).toBe(true);
      }

      if (!desktop && metrics.activeNavClipped !== null) {
        expect(metrics.activeNavClipped, `${state.name}: the active nav item «${metrics.activeNavText}» is clipped`).toBe(0);
      }
    });

    test(`${state.name} matches its baseline`, async ({ page }) => {
      test.skip(!process.env.VISUAL_BASELINE, 'set VISUAL_BASELINE=1 to compare screenshots');
      await openShellState(page, state);
      await expect(page).toHaveScreenshot(`shell-${state.name}.png`, { fullPage: false });
    });

    // The loading bar is a moment mid-request, and a skip link that has focus is a jump target;
    // axe on either would report the transient state rather than the frame.
    if (!state.slowApi) {
      test(`${state.name} has no accessibility violations`, async ({ page }) => {
        await openShellState(page, state);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.help}`),
          state.name,
        ).toEqual([]);
      });
    }
  }
});
