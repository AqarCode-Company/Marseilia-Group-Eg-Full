# ADR 0001 - One solution, two Angular apps, five shared libraries

Status: accepted (scaffold)

## Context

The product is a public marketing site that must rank in search and preview correctly in
WhatsApp, plus an internal CRM. They share design tokens and UI components, and share
nothing else: the dashboard has no business appearing in the public bundle.

## Decision

- One .NET solution with four projects (Domain, Application, Infrastructure, Api) and four
  test projects. The dependency rule is enforced by a test, not by a paragraph.
- One Angular workspace with two applications and five libraries (`ui`, `models`,
  `data-access`, `content`, `util`). A library cannot import from an application, which is
  what keeps business rules out of `ui`.
- The public site is server-rendered (Angular SSR); the dashboard is a client-side SPA.

## Consequences

- Two build pipelines, one design system. The tokens file is the only place colour lives.
- Anything that needs both apps' approval lives in a library, so it is versioned once.
- The public bundle budget is enforceable because the dashboard's code is not reachable
  from it.

## Alternatives rejected

- A single app with route-level code splitting: the dashboard's dependencies leak into the
  public bundle the first time someone imports a shared service.
- Two repositories: the design tokens drift within a month.
