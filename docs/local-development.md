# Local development

One machine, three processes: SQL Server, the API, and whichever frontend app you are working on.

## 1. Prerequisites

- .NET 10 SDK, Node 22.22 or newer, SQL Server 2019 or newer (LocalDB and Docker both work).
- `dotnet-ef` if you will apply migrations: `dotnet tool install --global dotnet-ef`.

## 2. Database

```bash
export ConnectionStrings__MarseiliaDb='Server=localhost,1433;Database=Marseilia;User Id=sa;Password=...;TrustServerCertificate=True'
./scripts/db-apply.sh
./scripts/db-apply.sh --verify
```

`docs/runbook.md` covers the server side in detail, including the login rights the deployment
needs and what to do when a migration fails.

## 3. API

```bash
export Jwt__SigningKey='a development key of at least 32 characters'
dotnet run --project backend/src/Marseilia.Api
```

The API listens on the port in `launchSettings.json` (5199 by default) and serves `/api/v1`.

## 4. Frontend

```bash
cd frontend
npm ci
npm start -- --port 4200
npx ng serve dashboard --port 4300
```

## The one gap: no dev proxy

The browser build calls `/api/v1` on whatever origin served it. There is no `proxyConfig` in
`angular.json`, so `ng serve` on port 4200 asks port 4200 for the API and gets a 404. Two ways
around it:

1. Put the API behind the same origin, which is what the deployment does.
2. Add a proxy and point the `serve` target at it:

```json
{
  "/api": {
    "target": "http://localhost:5199",
    "secure": false,
    "changeOrigin": true
  }
}
```

The SSR server does not have this problem: it reads `MARSEILIA_API_URL`.

## Prerender and SSR locally

```bash
MARSEILIA_API_URL=http://localhost:5199/api/v1 npm run build:public
npm run serve:ssr:public-site        # http://localhost:4000
```

The SSR server rejects a `Host` header it does not allow, so use `localhost`, not a bare IP.

## Checks before a pull request

```bash
dotnet test Marseilia.sln
cd frontend && npm run lint && npm run test:web
```

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Prerendered pages have no phone number or address | `MARSEILIA_API_URL` was not set during the build |
| Every route shows the home page | the build is being served by a static host without the SSR server; the routes are prerendered individually and the rest need the server |
| `404` on every API call in the browser | the dev proxy gap above |
| `CREATE TABLE permission denied` | the login is not a member of `db_ddladmin` or `db_owner` in the target database |
