# Marseilia Real Estate Platform

![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?style=flat-square&logo=dotnet)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?style=flat-square&logo=angular)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss)
![SQL Server](https://img.shields.io/badge/SQL_Server-EF_Core-CC2927?style=flat-square)

The public website and internal CRM workspace for the **Marseilia Group** office in El Mahalla El Kubra — built on a single **.NET 10 Clean Architecture** API, one **SQL Server** schema, and one **Angular 22** workspace with SSR.

> Every feature shipped here is wired end-to-end. Unbuilt items are tracked explicitly in [Not built yet](#not-built-yet) rather than stubbed.

---

## Overview

| App / Area | Purpose | Highlights |
| --- | --- | --- |
| **Public Site** (`projects/public-site`) | Visitor-facing real estate portal (SSR) | Search & filter listings, project & achievement showcases, news, branch directory, inquiry & listing forms, bilingual AR/EN (`dir="rtl"` / `dir="ltr"`) |
| **Dashboard** (`projects/dashboard`) | Internal CRM & content workspace (SPA) | Today's follow-ups, property & media editor, price history, lead pipeline, inquiries, site settings & content blocks |
| **Backend API** (`backend/`) | Clean Architecture REST API | `.NET 10`, JWT in-memory + `HttpOnly` refresh cookie, idempotent public inquiries, audit logging |

---

## Architecture

```text
Marseilia-Group-Eg-Full/
├── backend/
│   ├── src/Marseilia.Api             # Controllers, auth, middleware
│   ├── src/Marseilia.Application     # CQRS-style handlers & FluentValidation
│   ├── src/Marseilia.Domain          # Entities, value objects, domain rules
│   ├── src/Marseilia.Infrastructure  # EF Core, migrations, repositories, background jobs
│   └── tests/                        # Domain, Application, Architecture, API Integration
├── frontend/
│   ├── projects/public-site          # SSR public site (sectioned Home + separate .ts/.html pages)
│   ├── projects/dashboard            # Internal CRM & CMS dashboard
│   ├── libs/                         # ui, models, data-access, content (ar/en i18n), util
│   └── tokens.css                    # Single CSS-first design token source for both apps
├── sql/                              # Reviewed DDL schema & seed scripts
└── docs/                             # Canonical documentation (see docs/README.md)
```

---

## Quick Start

```bash
# 1. Database (see docs/runbook.md for server parameters)
./scripts/db-apply.sh

# 2. Backend API
dotnet build Marseilia.sln
dotnet run --project backend/src/Marseilia.Api

# 3. Frontend (see frontend/README.md for all commands)
cd frontend
npm ci
npm start -- --port 4200              # Public site (SSR)
npx ng serve dashboard --port 4300    # Internal dashboard
```

---

## Quality Gates

```bash
dotnet test Marseilia.sln             # Backend unit, architecture & integration suites
node scripts/check-docs.mjs           # Verifies all Markdown links and docs/README.md index
cd frontend && npm run lint           # ESLint + Nx-style import boundary check
cd frontend && npm run test:web       # Vitest unit suites
cd frontend && npm run e2e            # Playwright responsive, RTL/LTR & axe matrix
```

---

## Design & Brand Principles

- **Aligned with `marseilia.com`**: Charcoal `#292828` luxury surfaces, `#CF9C54` gold accents, `#DAB200` secondary gold, `#F6F8F5` paper wash, and modern rounded geometry (`tokens.css`).
- **Self-hosted typography**: `IBM Plex Sans Arabic`, `Montserrat`, and `Cairo` served locally as WOFF2 with `unicode-range` (no external font CDN).
- **Arabic-first RTL**: `dir="rtl"` default, CSS logical properties (`ms-`, `me-`, `ps-`, `pe-`), `<bdi class="numeric">` isolation for numbers/phones, and modular `ar/` & `en/` translation dictionaries in `@marseilia/content`.
- **Verification transparency**: Unconfirmed facts carry `VerificationStatus` (`Confirmed`, `Probable`, `Observed`, `Unverified`) and are labelled or hidden accordingly.

---

## Not Built Yet

| Gap | Current State |
| --- | --- |
| **Deals & contracts** | `Deals` table exists in schema; no endpoints or dashboard screens yet |
| **Outbound email & WhatsApp** | `OutboxMessages` and dispatcher job exist; no external provider configured |
| **Users & permissions UI** | Roles and permissions are seeded and enforced by policy; no admin management UI |
| **Audit log viewer** | `AuditLog` rows are recorded on writes; no read screen yet |
| **Sitemap & robots** | `SeoService` handles canonical, OG, and JSON-LD; `/sitemap.xml` is not generated yet |

---

## Documentation

All detailed guides live under [`docs/`](docs/README.md) — each topic has one canonical home:

- **Getting started & ops**: [`docs/README.md`](docs/README.md) · [`docs/local-development.md`](docs/local-development.md) · [`docs/configuration.md`](docs/configuration.md) · [`docs/runbook.md`](docs/runbook.md) · [`docs/deployment.md`](docs/deployment.md)
- **Architecture & standards**: [`docs/architecture.md`](docs/architecture.md) · [`docs/frontend-architecture.md`](docs/frontend-architecture.md) · [`docs/api.md`](docs/api.md) · [`frontend/README.md`](frontend/README.md)
- **Design & content**: [`docs/design-system.md`](docs/design-system.md) · [`docs/palette.md`](docs/palette.md) · [`docs/assets.md`](docs/assets.md) · [`docs/content-parity.md`](docs/content-parity.md)
