# Marseilia Real Estate Platform

The website and the internal workspace for the Marseilia Group office in El Mahalla El Kubra:
a public property site for visitors, and a CRM for the team that answers them.

One .NET 10 solution on Clean Architecture, one SQL Server schema, one Angular 22 workspace with
a server-rendered public site and an internal dashboard.

Nothing here is a demo. The pieces that exist are wired; the pieces that do not exist are listed
in [Not built yet](#not-built-yet) instead of being faked.

## Contents

- [What it does](#what-it-does)
- [Stack](#stack)
- [Repository map](#repository-map)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Database](#database)
- [Tests and quality gates](#tests-and-quality-gates)
- [Brand, type and images](#brand-type-and-images)
- [Decisions worth knowing](#decisions-worth-knowing)
- [Not built yet](#not-built-yet)
- [Documentation](#documentation)

## What it does

**Public site.** A visitor searches the published listings by type, price, area, bedrooms and
sort order, opens a property by its reference code, reads the group's projects and branches, and
asks about a property or lists their own. The property pages carry the reference code and the
price, or say the price is on request rather than printing zero.

**Dashboard.** The team signs in and works the same data: today's follow-ups, the property list
and editor with media and price history, the CRM pipeline, leads, inquiries, viewings and tasks,
reports, and the site settings that drive the public copy.

## Stack

| Layer | What it is |
| --- | --- |
| Backend | .NET 10, Clean Architecture: `Domain`, `Application`, `Infrastructure`, `Api` |
| Data | SQL Server, EF Core migrations plus a reviewed DDL script in `sql/` |
| Frontend | Angular 22, standalone components, signals, Tailwind v4 with a CSS-first token file |
| Public site | Angular SSR, static routes prerendered, inventory routes rendered per request |
| Auth | JWT access token in memory, refresh token in an HttpOnly cookie, single-flight refresh |
| Tests | xUnit (domain, application, architecture, API integration), Vitest, Playwright with axe |

## Repository map

```text
backend/
  src/Marseilia.Api             controllers, auth, middleware
  src/Marseilia.Application     use cases, one folder per feature, handlers and validators
  src/Marseilia.Domain          entities, value objects, domain rules
  src/Marseilia.Infrastructure  EF Core, configurations, migrations, repositories, jobs
  tests/                        four test projects
frontend/
  projects/public-site          the public Angular app, SSR
  projects/dashboard            the internal Angular app
  libs/                         ui, models, data-access, content, util
  tokens.css                    the one token file both apps import
sql/                            schema and seed, runnable on an empty database
docs/                           runbook, palette, assets, group content inventory, ADR, guides
```

## Quick start

```bash
# 1. database
./scripts/db-apply.sh                 # see docs/runbook.md for the server details it needs

# 2. api
dotnet build Marseilia.sln
dotnet run --project backend/src/Marseilia.Api

# 3. frontend
cd frontend
npm ci
npm start -- --port 4200              # public site
npx ng serve dashboard --port 4300    # dashboard
```

The browser build asks its own origin for `/api/v1`, and the SSR server reads
`MARSEILIA_API_URL`. There is no dev proxy in `angular.json` yet, so a local run needs the API
behind the same origin as the dev server, or a proxy entry added to the `serve` target.

## Configuration

No secrets are in this repository. The API reads its connection string and JWT settings from
configuration or environment variables; the frontend reads one variable.

| Variable | Read by | What it does |
| --- | --- | --- |
| `ConnectionStrings__Marseilia` | API | SQL Server connection string |
| `Jwt__SigningKey`, `Jwt__Issuer`, `Jwt__Audience` | API | Token signing and validation |
| `MARSEILIA_API_URL` | public site build and SSR server | The API address the server calls, for example `http://127.0.0.1:5199/api/v1` |

When `MARSEILIA_API_URL` is unreachable the requests fail fast and the prerendered pages go out
with their honest empty states instead of hanging the build.

## Database

Two paths, one schema. `sql/` holds the reviewed DDL and the seed, applied by
`./scripts/db-apply.sh`; the API uses the EF Core migrations in
`backend/src/Marseilia.Infrastructure/Persistence/Migrations`. `docs/runbook.md` is the whole
procedure for an empty server.

## Tests and quality gates

```bash
dotnet test Marseilia.sln                 # domain, application, architecture, API integration
cd frontend && npm run test:web           # Vitest
cd frontend && npm run lint               # ESLint plus the import boundary check
cd frontend && npm run e2e                # responsive, RTL/LTR and axe matrix
```

`.github/workflows/ci.yml` builds the solution with warnings as errors, runs the backend suites,
runs the frontend lint, builds both apps and checks the bundle budgets.

| Suite | State |
| --- | --- |
| Domain | 37 tests |
| Application | 10 tests, handlers against fakes, no database |
| Architecture | layer dependencies enforced |
| API integration | needs Docker for the database |
| Frontend unit | the shared helpers and three UI primitives (#5); page coverage is still thin |
| Frontend matrix | nine routes, two directions, two themes, three widths, axe at two of them (#5) |

## Brand, type and images

- **The group's logo ships.** `frontend/projects/public-site/public/img/brand/marseilia-logo.png`
  is the file marseilia.com serves in its own header, committed unmodified, rendered by one
  component (`frontend/projects/public-site/src/app/core/brand-mark.component.ts`) that the site
  header and footer both use, at 67x56 and 53x44, never upscaled, redrawn or cropped. The source
  URL, the measurements and the usage rule are in `docs/assets.md`. The written permission question
  is recorded there too and stays open until the owner answers it.
- **Type is self-hosted, not Rubik.** Cairo for display, IBM Plex Sans Arabic for Arabic body and
  Montserrat for Latin, all WOFF2 under `frontend/projects/*/public/fonts`, declared in
  `tokens.css` with `unicode-range`, preloaded in both `index.html` files, no CDN and no system
  fallback for Arabic.
- **The palette comes from the group's site**, sampled on 2026-12-09 from
  https://marseilia.com: charcoal `#292828`, gold `#CF9C54`, second gold `#DAB200`, paper
  `#F6F8F5`. Gold is a fill and an accent; text accents use a darker shade because `#CF9C54` on
  white is 2.46:1. Every pair is recorded in `docs/palette.md`.
- **Every image slot is a setting**, and an empty setting is a valid state: the site draws a
  branded surface from the tokens instead of a grey box. Set the value and the photograph
  replaces the drawn surface on the next request, with no deploy.
- **Project photography is the group's own.** The renders in `public/img/projects/` come from
  marseilia.com's project pages and are recorded in `docs/assets.md`.

## Decisions worth knowing

- **Delta survives only as an alternative trading name**, in settings and content, never in code.
- **Arabic RTL from the first line.** `dir="rtl"`, logical properties only, numbers and phone
  numbers isolated in `<bdi class="numeric">`, `letter-spacing: 0` for Arabic.
- **The refresh token is an HttpOnly cookie**, the access token lives in memory only, and refresh
  is single-flight so five simultaneous 401s cannot look like token reuse.
- **Public inquiries** carry consent, a honeypot, a 3-second minimum form time and an
  `Idempotency-Key`, so a double tap creates one lead.
- **An unconfirmed fact is labelled or hidden.** `VerificationStatus` travels with the settings
  and content the owner has not confirmed, and `libs/content/verification.ts` decides what may be
  published.
- **The office is a branch of the group, not one of the branches the group lists.** Group facts
  and the office's own contact facts are stored and rendered separately.

## Not built yet

| Missing | What exists instead |
| --- | --- |
| Deals and contracts | the `Deals` table exists; no endpoints and no screen |
| Sending email and WhatsApp | `OutboxMessages` and the dispatcher job exist; no provider is configured |
| Users and permissions screens | roles and permissions are seeded and enforced by policy; no admin UI |
| Audit log screen | `AuditLog` rows are written by every write path; nothing reads them yet |
| Sitemap and robots | `SeoService` sets canonical, OG and JSON-LD; `/sitemap.xml` is not generated |
| Translations | the Arabic copy is inline; the English locale has no content rows yet |
| Projects and news as data | a published content block carries the group's projects; there is no project or news entity |
| Page level test coverage | the helpers and three primitives are covered; pages are not |

## Documentation

| Document | What it covers |
| --- | --- |
| `docs/runbook.md` | Putting the schema, the reference data and the seed on an empty SQL Server |
| `docs/palette.md` | The palette, both themes and every contrast pair |
| `docs/assets.md` | Every image and font asset, its source, its size and how it is used |
| `docs/group-content-inventory.md` | What the group's own sites say, and where each fact went |
| `docs/seed-audit-2026-12-09.md` | Every seeded setting and block checked against the official sources |
| `docs/adr/0001-one-solution-two-apps.md` | Why one solution holds two Angular apps and five libraries |
| `docs/frontend-architecture.md` | Dependency direction, ownership and the rules the lint enforces |
| `frontend/README.md` | The workspace, its commands and where new frontend code goes |
