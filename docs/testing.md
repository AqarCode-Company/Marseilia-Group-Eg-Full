# Testing

## Backend

| Project | Covers | Needs |
| --- | --- | --- |
| `backend/tests/Marseilia.Domain.Tests` | Entity invariants: property status rules, media limits, phone numbers, reference codes, lead stages | nothing |
| `backend/tests/Marseilia.Application.Tests` | Handlers against fakes: create inquiry, archive a property, media ordering | nothing |
| `backend/tests/Marseilia.ArchitectureTests` | Layer dependencies: no arrow points backwards | nothing |
| `backend/tests/Marseilia.Api.IntegrationTests` | The public and admin API over a real database, through `MarseiliaApiFactory` | Docker |

```bash
dotnet test Marseilia.sln
```

## Frontend unit tests

Vitest, run through `@angular/build:unit-test`. Specs sit beside the file they test.

```bash
cd frontend
npm run test:web              # every project
npx ng test util --watch=false
npx ng test ui --watch=false
```

The current specs cover the shared helpers (`libs/util`: format, date, phone, validators) and
three primitives (`empty-state`, `verification-badge`, `skeleton`). Page level coverage does not
exist yet.

## Frontend matrix

Playwright with axe, four projects: RTL and LTR, light and dark. Nine public routes at 390, 768
and 1440 pixels. For each route the matrix asserts that the direction and theme actually applied,
that there is no page level horizontal overflow, and it takes an axe scan at 390 and 1440. The
visual baseline is opt-in.

```bash
cd frontend
npm run e2e            # the matrix
npm run e2e:baseline   # regenerate the screenshots
npm run e2e:report     # open the last report
```

The site is served as static files by `frontend/e2e/serve.mjs` from the build in
`dist/public-site/browser`, with the API answered from captured fixtures in
`frontend/e2e/api-fixtures`, so a run does not depend on a live API. Overflow that exists on main
is listed in `KNOWN_OVERFLOW` in the spec with its measurement, so the gate stays green while
those defects are fixed; anything new fails.

## What gates a merge

`.github/workflows/ci.yml` builds the solution with warnings as errors, runs the three backend
suites, runs the API integration suite, then lints the frontend, builds both apps and checks the
bundle budgets. The frontend unit tests and the Playwright matrix are wired as scripts; adding
them to CI is one step each and is tracked with the frontend test work.
