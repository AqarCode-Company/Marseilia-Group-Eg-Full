# Architecture

One .NET solution on Clean Architecture, one SQL Server schema, one Angular workspace with two
applications. The public site is server rendered so search engines and link previews get real
HTML; the dashboard is a single page app because it is behind a login and has no audience to
serve.

```text
browser ──▶ public-site (Angular SSR) ──┐
                                         ├──▶ Marseilia.Api ──▶ Marseilia.Application ──▶ Domain
staff  ──▶ dashboard (Angular SPA) ─────┘            │
                                                     └──▶ Infrastructure ──▶ SQL Server
```

## Backend layers

| Project | Owns | May reference |
| --- | --- | --- |
| `Marseilia.Domain` | Entities, value objects, invariants (a property's reference code, a phone number, media rules) | nothing |
| `Marseilia.Application` | One folder per feature, one handler per use case, validators, ports | Domain |
| `Marseilia.Infrastructure` | EF Core, configurations, migrations, repositories, storage, jobs | Application, Domain |
| `Marseilia.Api` | Controllers, auth, middleware, composition root | Application, Infrastructure |

`backend/tests/Marseilia.ArchitectureTests` fails the build if an arrow points backwards.

## Request path

A request reaches a controller, the controller hands a query or command to
`IUseCaseHandler<,>`, the handler reads or writes through a repository port, and the response is
a record defined beside the handler. Controllers hold no business rules and no SQL.

## Frontend

Two applications and five libraries, with imports flowing one way only. The detail, the ownership
of each area and the rules the lint enforces are in
[`frontend-architecture.md`](frontend-architecture.md).

## Rendering

`projects/public-site/src/app/app.routes.server.ts` decides per route: the static pages are
prerendered at build time, and anything that depends on live inventory is rendered on the server
per request. The wildcard route stays server rendered so the not-found page is honest.

## Authentication

The dashboard signs in through `POST /api/v1/auth/login`. The access token lives in memory, the
refresh token in an HttpOnly cookie, and refresh is single flight so a burst of 401s cannot look
like token reuse. `auth.guard.ts` and `permission.guard.ts` decide what a signed-in person may
open; the API enforces the same rules with policies, which is what actually protects the data.

## Data ownership

The office's own facts (address, phones, hours, its own description) and the group's published
facts (identity, slogan, projects, branches, companies) are stored and rendered separately. The
office is a branch of the group, not one of the branches the group lists.
