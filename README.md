# Marseilia Real Estate Platform

A scaffold of the approved blueprint: one .NET 10 solution on Clean Architecture, one SQL
Server schema, and one Angular 22 workspace with a public SSR site and an internal dashboard.

Nothing here is a demo. The pieces that exist are wired; the pieces that do not exist are
listed at the bottom instead of being faked.

## Branding

The platform ships as **Marseilia**, the El Mahalla El Kubra branch. Project names, namespaces,
npm packages, settings, page titles and the Arabic copy all say Marseilia.

- **Delta survives only as an alternative trading name**, in settings and content, never in
  code. The research found a Delta sign on the same street, so the name may still be in use,
  and `identity.tradingNameAr` has room for it, but nothing in the code depends on it.
- **No logo ships with this repo.** There is no written permission from Marseilia Group to use
  their mark, so the header and the dashboard use the typographic wordmark in the site's own
  typeface. Adding the logo later is a file plus one setting, once permission exists.
- **The relation to Marseilia Group is confirmed by the owner**, so
  `identity.marseiliaRelation` seeds as `Confirmed` rather than `Unverified`. Whether the office
  is a branch or an agent is still his to pin down, and `flags.identityConfirmed` stays `false`
  until the identity details themselves are confirmed.

- **The palette comes from the group's own site**, sampled on 2026-12-09 from
  https://marseiliagp.com, which was the group's site at the time; the group's site is now
  https://marseilia.com and it uses the same gold `#CF9C54`. Sampled: charcoal `#3D3832`, gold
  `#CF9C54`, warm paper `#FAF8F5`. The Delta green from the
  map listing is not in the palette. Gold is a fill and accent colour only, because `#CF9C54` on
  white is 2.46:1; text accents use `#8A6430` (5.32:1). Radii are 2-12px, matching the site's
  square controls.
- **Type is self-hosted**: Cairo for display, IBM Plex Sans Arabic for body, WOFF2 under
  `frontend/projects/*/public/fonts`, declared in `tokens.css` with `unicode-range`, preloaded in
  both `index.html` files. No CDN and no system fallback for Arabic.

### Photographs

Every image slot is a setting, and an empty setting is a valid state: the site draws a branded
surface from the tokens (charcoal panel, gold lattice, hairline frame) instead of a grey box.

| Setting | Where | Shoot at |
| --- | --- | --- |
| `media.heroImageUrl` | home hero | 3:2, 2400x1600 |
| `media.aboutImageUrl` | about page | 4:3, 1600x1200 |
| `media.ogImageUrl` | social share card | 1.91:1, 1200x630 |
| property media | listing cards and detail | 4:3, 1600x1200 |

Set the setting and the photograph replaces the drawn surface on the next request; no deploy.

The build prerenders the static routes, so run `ng build public-site` with
`MARSEILIA_API_URL` pointing at a reachable API or the prerendered HTML goes out without the
contact details. The SSR server renders per request when the prerendered file is absent.

## What actually runs

| Piece | State |
|---|---|
| `dotnet build Marseilia.sln` | builds, zero warnings (warnings are errors) |
| `dotnet test` - Domain | 37 tests pass (media rules included) |
| `dotnet test` - Application | 10 tests pass (media handlers against fakes, no database) |
| `dotnet test` - Architecture | 5 tests pass (layer rules, handler naming, admin policy coverage) |
| `dotnet test` - Api integration | 10 tests: 2 pass without a database, **8 skip on a machine without Docker** |
| EF migration `InitialCreate` + `AddSchemaObjects` | generated, not yet applied to a live SQL Server; `scripts/db-apply.sh` is the one command that does it |
| `npx ng build public-site` | builds, prerenders 6 static routes, 94 kB gzipped initial JS |
| `npx ng build dashboard` | builds, 82 kB gzipped initial JS |

## Layout

```
backend/src/Marseilia.Domain          entities, value objects, invariants, no framework
backend/src/Marseilia.Application     use cases, ports, validators, DTOs
backend/src/Marseilia.Infrastructure  EF Core, repositories, JWT, media, jobs
backend/src/Marseilia.Api             controllers, auth policies, middleware, health
backend/tests/*                   domain, application, architecture, api integration
frontend/projects/public-site     SSR marketing site
frontend/projects/dashboard       SPA for the office
frontend/libs/{ui,models,data-access,content,util}
sql/schema.sql                    the reviewed DDL (single source of the database shape)
sql/seed/001_schema_objects.sql   triggers, the public view, and the researched reference data
docs/adr                          decisions, starting with one solution / two apps
```

## Run it

### Backend

```bash
export DOTNET_ROOT="$HOME/.dotnet"; export PATH="$HOME/.dotnet:$HOME/.dotnet/tools:$PATH"
dotnet build Marseilia.sln
dotnet run --project backend/src/Marseilia.Api          # http://localhost:5222, /scalar/v1
```

The API needs a database. Two equivalent routes:

```bash
# A. the reviewed DDL, runnable as-is on an empty database
sqlcmd -S localhost -U sa -P 'Your_password123' -C -i sql/schema.sql
sqlcmd -S localhost -U sa -P 'Your_password123' -C -i sql/seed/001_schema_objects.sql

# B. EF migrations (what the code uses)
dotnet ef database update --project backend/src/Marseilia.Infrastructure --startup-project backend/src/Marseilia.Api
```

Both produce the same tables. The migration also creates the two triggers, the
`vw_PublicProperties` view and the reference seed rows, because EF cannot express them;
that is why `AddSchemaObjects` exists and why it contains SQL rather than model changes.

Configuration comes from `appsettings.json` plus user secrets or environment variables:
`ConnectionStrings:MarseiliaDb`, `Jwt:SigningKey`, `Storage:LocalRoot`. `Jwt:SigningKey` has no
default outside Development on purpose: the API refuses to start without it.

### Apply the database in one command

```bash
export MARSEILIA_DB_CONNECTION="Server=...;Database=MarseiliaRealEstate;User Id=...;Password=...;TrustServerCertificate=True"
./scripts/db-apply.sh            # EF migrations + seed, then the verification queries
./scripts/db-apply.sh --sql      # sqlcmd: sql/schema.sql then sql/seed/001_schema_objects.sql
./scripts/db-apply.sh --verify   # counts only
```

The connection string is read from the environment and never from a file in this repository.
`docs/runbook.md` has the prerequisites, the verification queries, the least-privilege app
login, rollback and the failure table.

### Frontend

```bash
cd frontend
npm install
npx ng serve public-site --port 4200     # SSR dev server
npx ng serve dashboard --port 4300
npx ng build public-site && npx ng build dashboard
node scripts/check-budgets.mjs
```

Both apps expect the API at `/api/v1` (proxied in dev; see `frontend/proxy.conf.json`).

## Decisions worth knowing

- **Identity is Probable, not Confirmed.** `flags.identityConfirmed` is `false` in the seed,
  even though the brand is now decided and the relation to the group is confirmed.
  The site publishes the street, the phones the research found, and a visible "data pending
  confirmation" note; it does not publish projects, opening hours, a WhatsApp number, or the
  logo. That is a setting, not a code change.
- **Prices are on request by default** (`flags.showPrices = false`). Every card has a
  first-class price-on-request state instead of an empty field.
- **`brand-500 #00A549` is not used for text or interactive surfaces** (3.24:1 fails AA).
- **The UTC defaults live in the model, not only in sql/schema.sql.** The DbContext gives every
  `CreatedAtUtc` and `UpdatedAtUtc` property `DEFAULT SYSUTCDATETIME()`, and
  `AddUtcTimestampDefaults` puts that on the existing tables. A database built from the
  migrations otherwise rejects any insert that leaves those columns out, which is exactly how
  the content seed failed on a fresh database. The SaveChanges interceptor still stamps both
  columns for every audited entity.
  Buttons and links use `brand-700 #007735`; `brand-500` is for fills and accents.
- **Arabic RTL from the first line.** `dir="rtl"`, logical properties only, numbers and
  phone numbers isolated in `<bdi class="numeric">`, `letter-spacing: 0` for Arabic.
- **The refresh token is an HttpOnly cookie**, the access token lives in memory only, and
  refresh is single-flight so five simultaneous 401s cannot look like token reuse.
- **Public inquiries** carry consent, a honeypot, a 3-second minimum form time and an
  `Idempotency-Key`, so a double tap creates one lead.

## Deliberately stubbed (and why)

| Stub | What is missing |
|---|---|
| Deals and contracts | the `Deals` table exists; no endpoints and no screen. The blueprint defers the deal flow, so nothing pretends to sell |
| Sending email and WhatsApp | `OutboxMessages` and the dispatcher job exist; no provider is configured, so nothing leaves the building |
| Users and permissions screens | users, roles and permissions are seeded and enforced by policy; there is no admin UI to edit them |
| Audit log screen | `AuditLog` rows are written by every write path; nothing reads them yet |
| Sitemap / robots | `SeoService` sets canonical, OG and JSON-LD; `/sitemap.xml` is not generated yet |
| Transloco | installed and pinned, but the Arabic copy is inline for now: one dictionary file is the next refactor, not a half-wired provider |
| Fonts | the tokens name Rubik and IBM Plex Sans Arabic; the WOFF2 files are not committed, so the site falls back to `system-ui` until they are added to `frontend/public/fonts` |
| Frontend unit tests | the workspace runs Vitest, but only the generated smoke specs existed and they were removed with the default components; formatter/validator specs are the first thing to add |
| ESLint | the flat config and the RTL rule from doc 05 are not written yet |

## First three things I would do next

1. **Run `./scripts/db-apply.sh` against the real server and then the integration suite with
   Docker.** The DDL has never executed against a live engine here, so the triggers, the view,
   the seed and the reports queries are compile-verified only.
2. **Seed one real login and one real listing, then walk the three acceptance criteria** from
   `website_requirements.md`: home to WhatsApp in three taps, reference code visible on the
   listing, no empty category or placeholder price. Then use the same login to log a call and
   move a stage, which is the first time the CRM write path runs end to end.
3. **Decide the deal flow** (`Deals` table, offer to contract), because it is the one part of
   the blueprint with a schema and no product behind it.
