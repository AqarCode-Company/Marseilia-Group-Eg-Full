# Deployment

What is supported today, and what is not. This document describes the pieces that exist in the
repository; it does not invent a pipeline.

## Build artifacts

| Artifact | Command | What it is |
| --- | --- | --- |
| API | `dotnet publish backend/src/Marseilia.Api -c Release` | A self-contained ASP.NET Core app |
| Public site | `MARSEILIA_API_URL=... npm run build:public` | `dist/public-site/browser` (static files, prerendered routes) and `dist/public-site/server` (the SSR server) |

The public site is prerendered, so its build reads the data the pages show rather than reading it
when a visitor arrives. The project pages need the project catalogue at that moment:
`MARSEILIA_API_URL` is read when it is set, and `frontend/scripts/projects-catalogue.json` - the
committed capture - is used when it is not, so `npm run build:public` on a checkout with no API in
reach still writes the eleven project documents. A bare `npx ng build public-site` has neither, so
it leaves those routes to the browser and says so in a warning: use `npm run build:public`. Refresh the capture after the office publishes, renames or
re-describes a project, and commit it with the change that needed it:

```bash
cd frontend && MARSEILIA_API_URL=https://your-host/api/v1 npm run projects:catalogue
```

The build ends by checking the documents it just wrote: each project's name, its place and the
start of its copy have to be in the prerendered HTML, and a build that fell back to the empty
shell fails there instead of shipping.
| Dashboard | `npm run build:dashboard` | Static files in `dist/dashboard/browser` |

## What runs the public site

Two shapes are possible and both are used in practice:

1. **Node SSR server.** `node dist/public-site/server/server.mjs` with `PORT` and
   `MARSEILIA_API_URL`. Renders the inventory routes per request.
2. **Static host.** Serve `dist/public-site/browser` and fall back to `index.html` for a route
   that has no prerendered document. The prerendered routes are correct HTML; the inventory routes
   render on the client.

The deployed instance at `http://marseilia-gp.runasp.net` is the second shape, and it is worth
being precise about what it serves, because the difference is visible to a visitor:

| Path | What comes back |
| --- | --- |
| `/`, `/about`, `/contact`, `/services`, `/group`, `/privacy`, `/terms` | That route's own prerendered document, with its own title and metadata |
| `/projects`, `/projects/<slug>` | That route's own prerendered document, carrying the project's name, copy and place |
| `/properties`, `/sell-or-rent`, `/request-property` | The application shell, then the route renders in the browser |
| Any path that does not exist | HTTP 404 with the application's not-found page |

The host is Windows and does not run the Angular SSR server, so the three browser-rendered routes
have no server HTML. The fallback that decides this lives in `backend/src/Marseilia.Api/Program.cs`.
If those routes must be server rendered in production, the Node server from the first shape is the
artifact to deploy.

## Order of operations

1. Back up the database.
2. Apply the migration: `./scripts/db-apply.sh` (see `docs/runbook.md`).
3. Deploy the API and check `/api/v1/public/site` answers.
4. Build the frontend with `MARSEILIA_API_URL` pointing at the deployed API, so the project
   pages prerender the copy that is published now.
5. Deploy the frontend artifact.
6. Check a prerendered page carries the phone number and address, and that one listing page loads.

## Health and rollback

- The API has no dedicated health endpoint yet. `/api/v1/public/site` is the cheapest readiness
  check that exercises the database.
- Rollback of a bad migration is a restore of the backup taken in step 1. `docs/runbook.md` says
  the same thing with the commands.
- A frontend rollback is a redeploy of the previous artifact; nothing in the frontend holds state.

## CI

`.github/workflows/ci.yml` builds and tests on every push to `main` and on every pull request. It
does not deploy anything, and there is no deployment workflow in this repository.

## Not supported yet

- No container image and no compose file.
- No infrastructure as code.
- No blue/green or canary. A deploy is a replacement.
- No automated smoke test against a deployed environment.
