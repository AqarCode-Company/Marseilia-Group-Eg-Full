# @marseilia/data-access

Every HTTP call the frontend makes, and nothing else.

## What belongs here

One service per API area (`PropertiesApiService`, `ProjectsApiService`, `NewsApiService`,
`AchievementsApiService`, `BranchesApiService`, `InquiriesApiService`, `SettingsApiService`,
`ContentApiService`, `AdminApiService`, `AdminBranchesApiService`, `AdminProjectsApiService`,
`AuthApiService`, `SiteApiService`). Each one builds its URLs from `API_BASE_URL`, returns a typed
`Observable`, and maps errors through `api-error.mapper.ts` so a screen never parses a status code
itself. All DTOs and request/response interfaces live in `@marseilia/models` rather than inline in
service files.

## Rules

- No component builds a URL or reads a base address. It calls a method here.
- No UI state, no templates, no routing. A service returns data or an error.
- `API_BASE_URL` is provided once per application: `/api/v1` in the browser, and
  `MARSEILIA_API_URL` on the SSR server (see `app.config.server.ts`).
- Interceptors live with the app that needs them (the dashboard has auth, loading and unsaved
  changes); this library only carries the shared error mapping.

## Public API

```ts
import { PropertiesApiService } from '@marseilia/data-access';

export class Example {
  private readonly api = inject(PropertiesApiService);
  readonly page = toSignal(this.api.search({ listingType: 'sale', page: 1 }));
}
```

`http-params.ts` holds the helper that turns a filter object into query parameters and drops the
empty ones, so two screens cannot serialise the same filter differently.

## Tests

The mapping helpers are pure and can be tested directly. Services are exercised through the
integration tests in `backend/tests/Marseilia.Api.IntegrationTests` and through the Playwright
matrix, which serves a fixture API.
