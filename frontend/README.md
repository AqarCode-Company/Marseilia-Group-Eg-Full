# Marseilia frontend workspace

Two Angular 22 applications and five shared libraries in one workspace.

| Project | What it is | How it is served |
| --- | --- | --- |
| `projects/public-site` | The public real estate site: home, properties, property detail, projects, group, services, about, contact, sell-or-rent, request-property, privacy, terms | Server side rendered, with the static routes prerendered at build time |
| `projects/dashboard` | The internal workspace: login, today, properties and media, CRM (leads, pipeline, inquiries), reports, settings | Single page application, no SSR |
| `libs/ui` | Presentational components with no HTTP, routing or auth | Library |
| `libs/models` | Shared contracts: API DTOs and the view models the apps render | Library |
| `libs/data-access` | Typed HTTP clients, the API base URL token, interceptors, error mapping | Library |
| `libs/content` | Theme, language and site bootstrap state | Library |
| `libs/util` | Pure helpers: dates, formatting, phone numbers, validators | Library |

The dependency direction, the ownership of each area and the rules that are enforced are in
[`docs/frontend-architecture.md`](../docs/frontend-architecture.md).

## Prerequisites

- Node 22.22 or newer, npm 10 or newer.
- The API running and reachable. The browser build asks its own origin for `/api/v1`, and the
  SSR server reads `MARSEILIA_API_URL`. There is no dev proxy in `angular.json` yet, so a local
  run needs the API behind the same origin as the dev server, or a proxy entry added to the
  `serve` target.

## Install

```bash
npm ci
```

## Run

```bash
npm start -- --port 4200                    # public site, with SSR
npx ng serve dashboard --port 4300          # dashboard
```

## Build

```bash
npm run build:public      # SSR bundle plus the prerendered routes
npm run build:dashboard   # static SPA bundle
```

`npm run build:public` prerenders the static routes listed in
`projects/public-site/src/app/app.routes.server.ts`. Set `MARSEILIA_API_URL` when building or the
prerendered HTML goes out without the contact details and identity values. Routes that depend on
live inventory (`/properties`, `/property/:slug`, `/projects`, `/projects/:slug`,
`/sell-or-rent`, `/request-property`) are rendered on the server per request instead.

Serving the built site:

```bash
npm run serve:ssr:public-site     # node dist/public-site/server/server.mjs, port 4000 or $PORT
```

The SSR server rejects a `Host` header it does not allow, so a local check goes through
`http://localhost:4000` rather than a bare IP.

## Test and lint

```bash
npm run lint          # ESLint plus the import boundary check
npm run test:web      # ng test --watch=false
npm run e2e           # Playwright: responsive, RTL/LTR and axe matrix
npm run e2e:baseline  # regenerate the screenshot baselines
```

Unit specs sit beside the file they test as `<name>.spec.ts`. The matrix covers nine public
routes in four projects (RTL and LTR, light and dark) at 390, 768 and 1440 pixels; the details
are in `e2e/`.

## Styling, themes and direction

- One token file: `tokens.css`, imported by both apps. It holds the palette, the light and dark
  mappings, the type scale, radii, motion and the shared component classes (`.btn-*`, `.field`,
  `.card`, `.chip`, `.section`).
- Arabic is the document default: `lang="ar" dir="rtl"` in `index.html`. The language service in
  `libs/content` switches to English and LTR from the saved choice, applied before the first
  paint by the inline script in each `index.html`.
- The theme is applied the same way, from the saved choice, the system preference or a
  `?theme=dark` query parameter.
- Layout uses logical properties (`ms-`, `me-`, `ps-`, `pe-`, `border-s`) so one rule serves both
  directions. Numbers and phone numbers are isolated in `<bdi class="numeric">`.

## Where to add things

| You are adding | Put it in |
| --- | --- |
| A route | `projects/<app>/src/app/features/<feature>/<name>.page.ts` + `<name>.page.html`, registered in that app's routes |
| A page section | `projects/<app>/src/app/features/<feature>/sections/<name>.section.ts` + `<name>.section.html` |
| A feature-only component | Beside the page that uses it (`.ts` + `.html`) |
| A component both apps need | `libs/ui`, exported from `libs/ui/src/public-api.ts` |
| An HTTP call | A service in `libs/data-access` returning a typed `Observable` (no inline interfaces) |
| A shared type | `libs/models`, exported from `libs/models/src/lib/models.ts` |
| UI translations | `libs/content/src/lib/i18n/ar/` and `libs/content/src/lib/i18n/en/` by domain (`common`, `home`, `properties`, `pages`) |
| A pure helper | `libs/util`, with a spec beside it |
| A test | Beside the file it tests, as `<name>.spec.ts` |

## Further reading

- [Frontend architecture and boundaries](../docs/frontend-architecture.md)
- [Root README](../README.md) for the solution, the database and the API
- `libs/*/README.md` for each library's contract
