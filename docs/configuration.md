# Configuration

Every key the API and the frontend read. Defaults come from `backend/src/Marseilia.Api/appsettings.json`
and from the code that binds each section.

## API

| Key | Default | What it does |
| --- | --- | --- |
| `ConnectionStrings:MarseiliaDb` | empty | The SQL Server connection string. Required; the API fails at start without it |
| `Jwt:SigningKey` | empty | Signing key for the access token. Required |
| `Jwt:Issuer` | `https://api.marseilia.local` | Token issuer |
| `Jwt:Audience` | `https://marseilia.local` | Token audience |
| `Jwt:AccessTokenMinutes` | `15` | Access token lifetime. The refresh token is a cookie |
| `Storage:Provider` | `Local` | Media storage. Only `Local` is implemented |
| `Storage:LocalRoot` | `media-uploads` | Where local media is written |
| `Storage:PublicBaseUrl` | `/media` | The prefix a stored file is served under |
| `Cors:AllowedOrigins` | `http://localhost:4200` | Origins allowed to call the API from a browser |
| `Hangfire:Enabled` | `true` | Runs the outbox dispatcher and the scheduled jobs |
| `AllowedHosts` | `*` | Host filter for the API |
| `Serilog:*` | see `appsettings.json` | Log level overrides |

In a deployment these arrive as environment variables with `__` for the section separator, for
example `ConnectionStrings__MarseiliaDb` and `Jwt__SigningKey`. The runbook's credential section
says where they belong; no secret is stored in this repository.

## Frontend

| Key | Read by | Default | What it does |
| --- | --- | --- | --- |
| `MARSEILIA_API_URL` | the public site build and the SSR server | `http://127.0.0.1:5199/api/v1` | The API address the server calls |
| `API_BASE_URL` (injection token) | both apps | `/api/v1` in the browser | The API root a client builds URLs from |

The browser value is provided in `app.config.ts` of each app. The SSR value is read in
`app.config.server.ts` from `MARSEILIA_API_URL`. A local `ng serve` therefore needs the API behind
the same origin as the dev server, because no dev proxy is configured yet; adding a `proxyConfig`
to the `serve` target is the fix and it is listed in `local-development.md`.

## Client side state

Two browser storage keys, both written by `libs/content`: `marseilia.lang` (`ar` or `en`) and
`marseilia.theme` (`light` or `dark`). The inline script in each `index.html` reads them before
the first paint. A `?theme=dark` query parameter overrides the saved theme for that request.

## Validation

The API validates its options at start where a wrong value would only surface later: a missing
connection string or signing key stops the process instead of serving 500s. The frontend has no
build time validation of `MARSEILIA_API_URL`; a wrong value shows up as empty content on the
prerendered pages.
