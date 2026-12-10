# Frontend guidelines

The conventions a change is reviewed against. The boundary rules are enforced by
`npm run lint`; the rest are review.

## Structure

A feature owns its pages. Shared capabilities live in the five libraries, and imports flow one
way: app to library, never library to app, never app to app. `docs/frontend-architecture.md` has
the ownership table and `scripts/check-boundaries.mjs` fails a cycle or a forbidden edge.

## Components

- Standalone, `ChangeDetectionStrategy.OnPush`, signal inputs and outputs.
- A page renders and orchestrates; a presentational component takes data in and emits intent out.
- A component never builds a URL, never reads the base address, never holds auth state.
- Promote a component to `libs/ui` when a second real screen needs it, not before.

## Styling

- `frontend/tokens.css` is the only place a colour, radius, shadow, spacing step or type size is
  defined. A component uses the token, not the literal.
- The shared classes (`.btn-primary`, `.btn-accent`, `.btn-secondary`, `.btn-ghost`, `.field`,
  `.label`, `.card`, `.chip`, `.badge`, `.eyebrow`, `.container-page`, `.section`) are the
  component vocabulary until a component library replaces them.
- Tailwind utilities for layout, tokens for identity.
- Icons come from `marseilia-icon` and nowhere else: no emoji, no second icon set, no `<svg>` in a
  screen. The set, its sizes and its accessibility rule are in `docs/design-system.md`.

## RTL and LTR

- Logical properties only: `ms-`, `me-`, `ps-`, `pe-`, `border-s`, `text-start`. A physical
  `left` or `right` in a component is a bug.
- Arabic is the document default. English is applied by `LanguageService` from the saved choice.
- Numbers and phone numbers go in `<bdi class="numeric">`, or a currency suffix jumps sides.
- Do not expose a language switch for a section that has no translation.

## State and data

- Signals for component state, RxJS for HTTP, `toSignal` at the boundary.
- Loading, empty and error are three states, and every list renders all three.
- A missing value is a valid state: hide the block or draw the branded surface. Never print zero
  or a placeholder claim.

## Tests

- A pure helper gets a spec beside it.
- A component gets a spec for its default state, its set state and the behaviour that can regress
  without a browser.
- A route that a visitor uses gets covered by the Playwright matrix when it is added to `ROUTES`.

## Accessibility

Keyboard operation, visible focus, a real accessible name, semantic HTML before ARIA. The axe scan
in `frontend/e2e` is the automated floor; `docs/accessibility-and-responsive-qa.md` has the rest.
