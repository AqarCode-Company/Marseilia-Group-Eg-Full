# Accessibility and responsive QA

The matrix that runs today, and the rules a change has to hold.

## What runs

`frontend/e2e/smoke.spec.ts`, four Playwright projects: `rtl-light`, `rtl-dark`, `ltr-light`,
`ltr-dark`. Nine public routes: `/`, `/properties`, `/projects`, `/group`, `/services`, `/about`,
`/contact`, `/sell-or-rent`, `/request-property`. The dashboard is not covered yet, because every
one of its routes needs a session.

| Check | Where | Gate |
| --- | --- | --- |
| The direction and theme actually applied | every route, every width | fails |
| No page level horizontal overflow | 390, 768, 1440 | fails, except the combinations listed in `KNOWN_OVERFLOW` |
| axe, WCAG 2.0 and 2.1 A and AA | 390 and 1440 | critical fails; serious and below are attached as an annotation |
| Screenshot baseline | 390 and 1440, three routes | opt-in with `VISUAL_BASELINE=1` |

The full axe report is attached to every run as JSON, so a finding can be read without rerunning.

## Known overflow on main

Measured on 2026-12-09 against the built site:

| Width | Direction | What happens |
| --- | --- | --- |
| 390 | RTL | every route is 17px wider than the viewport; the off-screen skip link (`inset-inline-start: -9999px`) lands to the right in RTL |
| 768 | both | the header action group ends 11px past the edge, and the project carousel adds another 88px on the four routes that carry it |

Both are recorded in the spec with the measurement and tracked with the responsive work. They are
listed rather than ignored: a new overflow anywhere else fails the run.

## Rules for a change

- Test at 320, 360, 390, 430, 768, 1024, 1280 and 1440, plus one short viewport. The automated
  matrix covers three of those; the rest are a manual pass.
- Arabic RTL and English LTR both, in both themes.
- Keyboard first: every interactive element reachable, visible focus, Escape closes a dialog, focus
  returns to the trigger.
- Touch targets at least 44px for a primary action.
- `prefers-reduced-motion` is respected by the reveal and count-up directives; a new animation
  follows the same rule.
- Empty, loading, error and populated states, not only the happy path.
- Contrast comes from the token pairs in `docs/palette.md`; a new pair is measured before it ships.
