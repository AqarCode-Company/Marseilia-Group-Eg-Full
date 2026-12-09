# Frontend architecture and boundaries

Two Angular applications and five libraries in one workspace. This note states what owns what,
which way the imports run, and which rules are enforced by tooling rather than by review.

## Dependency direction

```text
projects/public-site  ─┐
projects/dashboard    ─┴─▶  libs/ui  libs/models  libs/data-access  libs/content  libs/util
```

Arrows only point right. An application may import a library; a library may never import an
application, and neither application may import the other. Libraries do not import each other
except through their public APIs, and `libs/models` and `libs/util` import nothing from the
workspace so they stay usable from a plain unit test.

## What each area owns

| Area | Owns | Must not contain |
| --- | --- | --- |
| `projects/public-site/src/app/core` | App shell, header, footer, auth modal, interceptors, route title strategy, the property resolver | Feature pages |
| `projects/public-site/src/app/features/<feature>` | Pages and page-only components for one route family | Anything another feature needs |
| `projects/public-site/src/app/shared` | App-only helpers: SEO service, shared content constants | Generic UI |
| `projects/dashboard/src/app/core` | Shell, guards, auth store, interceptors | Feature screens |
| `projects/dashboard/src/app/features/<feature>` | Feature routes, list and editor screens, feature services | Cross-feature widgets |
| `libs/ui` | Presentational components with no HTTP, routing or auth | Feature data fetching, business rules |
| `libs/models` | Shared contracts: API DTOs and the view models the apps render | Framework code |
| `libs/data-access` | Typed HTTP clients, the API base URL token, interceptors, error mapping | UI state, templates |
| `libs/content` | Theme, language and site bootstrap state | Page copy |
| `libs/util` | Pure helpers: dates, formatting, phone numbers, validators | Angular services, state |

## Where new code goes

- A new route: `features/<feature>/<name>.page.ts`, registered in `app.routes.ts` (public site) or
  in the feature's own routes file (dashboard). Pages are standalone, `OnPush`, and lazy loaded
  through `loadComponent`.
- A component used by one feature: beside the page that uses it.
- A component used by both apps: `libs/ui`, exported from `libs/ui/src/public-api.ts`.
- An HTTP call: a method on a service in `libs/data-access`, returning a typed `Observable`.
  Components never build a URL or read the base address.
- A type shared by a page and an API client: `libs/models`.
- A pure function: `libs/util`, with a spec next to it.
- A test: beside the file it tests, as `<name>.spec.ts`.

## Rules that are enforced

`npm run lint` runs ESLint and then `scripts/check-boundaries.mjs`. Both must pass.

- `eslint.config.js` holds the Angular, TypeScript and template rule sets, and the import rules:
  an app may not import the other app, a library may not import `projects/`, and nothing may
  reach into a library past its `public-api.ts`.
- `scripts/check-boundaries.mjs` builds the real import graph from the sources and fails on a
  forbidden edge or on any cycle, which a per-file rule cannot see.
- `.github/workflows/ci.yml` runs `npm run lint` on every push and pull request.

Template accessibility rules are reported as warnings rather than errors, because fixing them
means editing page templates and the axe matrix in issue #5 is the gate that measures them.

## Known exceptions

These are real, small, and each belongs to a named piece of work rather than to a boundary rule.

- `libs/ui/src/lib/property-card.component.ts` falls back to `/img/projects/hayat01-800.webp`, an
  asset only the public site serves. The image should arrive as an input.
- `projects/public-site/src/app/core/auth-modal.component.ts` is a hand-written dialog with its
  own focus and Escape handling, and it names an output `close`. Both belong in a shared dialog
  primitive in `libs/ui`.
- `libs/ui/src/lib/dropdown.component.ts` and `core/site-header.component.ts` have click handlers
  on elements that are not focusable, which is what the template warnings point at.
