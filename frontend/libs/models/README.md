# @marseilia/models

The contracts the frontend shares: what the API returns and what a screen renders.

## What belongs here

- **API DTOs**: the exact shape the API sends, named after the endpoint's response.
- **View models**: the shape a template needs when it differs from the DTO.
- **Enums and unions** that both a client and a component branch on, such as `ListingType`,
  `PropertyStatus`, `VerificationStatus`.

## Rules

- A DTO is not edited to suit a screen. If the screen needs a different shape, add a view model
  and map it in the component or the data-access client.
- A field the API may omit is optional and typed as such. A field that is always present is not
  given a `?` "just in case".
- No framework imports beyond Angular's own types. This library must stay usable from a plain
  unit test.
- Renaming or narrowing a field is a breaking change for both apps; change the API contract and
  this library in the same pull request.

## Public API

`libs/models/src/public-api.ts` re-exports all domain contract modules: `property`, `project`,
`site`, `crm`, `auth`, `api-error`, `admin`, `news`, `achievement`, `branch`, `admin-project`,
`content-block`, and `setting`.

```ts
import { PagedResult, PropertyFilters, PropertySummary } from '@marseilia/models';
```

## Tests

Types carry no runtime behaviour, so there are no specs here. The mapping functions that turn a
DTO into a view model are tested where they live.
