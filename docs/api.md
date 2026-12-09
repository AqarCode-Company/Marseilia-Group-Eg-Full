# API

Base path `/api/v1`. Every route below exists in `backend/src/Marseilia.Api/Controllers`. Nothing
here is planned; a route that is not listed does not exist.

## Public

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/public/site` | Everything the shell needs before the first paint: identity, contact, published content blocks, flags. Cached five minutes |
| GET | `/public/properties` | Published listings. Filters and paging through the query string; returns `items`, `page`, `pageSize`, `totalCount`, `totalPages` |
| GET | `/public/properties/{slugOrReference}` | One published property by slug or reference code |
| GET | `/public/reference-data` | Property types, amenities, locations the filters offer |
| POST | `/public/inquiries` | A public enquiry. Requires consent, a honeypot field, a minimum form time and an `Idempotency-Key` header |

## Authentication

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/auth/login` | Returns an access token and sets the refresh cookie |
| POST | `/auth/register` | Creates a user |
| POST | `/auth/refresh` | Rotates the refresh token. Single flight on the client |
| POST | `/auth/logout` | Clears the refresh cookie |
| GET | `/auth/me` | The signed-in user, roles and permissions |

## Admin

All of these require a bearer token and a permission policy. The dashboard never calls an admin
route without one.

| Method | Route | Notes |
| --- | --- | --- |
| GET, POST | `/admin/properties` | List with filters, create |
| GET, PUT, DELETE | `/admin/properties/{id}` | Read, update, archive |
| GET | `/admin/properties/{id}/price-history` | Every price change with who made it |
| GET, POST | `/admin/properties/{id}/media` | List and attach media |
| PUT | `/admin/properties/{id}/media/order` | Reorder |
| DELETE | `/admin/properties/{id}/media/{mediaId}` | Remove one item |
| GET | `/admin/leads`, `/admin/leads/{id}` | The pipeline and one lead |
| POST | `/admin/leads` | Create a lead |
| POST | `/admin/leads/{id}/activities` | Log a call, a note or a stage move |
| POST | `/admin/tasks`, `/admin/viewings` | Tasks and viewings |
| GET | `/admin/agents`, `/admin/follow-ups`, `/admin/inquiries`, `/admin/reports` | Read models for the dashboard screens |
| GET, PUT | `/admin/settings` | Every setting with its verification status, and a bulk update |

## Shape

- Errors are RFC 7807 problem details, with an Arabic message for the cases the UI shows. The
  frontend maps them through `libs/data-access/api-error.mapper.ts` and never parses a status code
  in a component.
- Paging is `page` and `pageSize`, both one-based, and the response carries the totals so a page
  can render "صفحة 2 من 5" without a second call.
- Writes are audited: every write path writes an `AuditLog` row.
- Idempotency is implemented for public enquiries only.

There is no OpenAPI document checked in and no generated client. The controllers are the source
of truth; `libs/models` mirrors their response records.
