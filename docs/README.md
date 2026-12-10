# Documentation index

Every maintained document, who it is for, and how current it is. If a document is not listed
here it is not maintained.

| Document | Audience | What it answers | Status |
| --- | --- | --- | --- |
| [`runbook.md`](runbook.md) | whoever deploys | Putting the schema, the reference data and the seed on an empty SQL Server | Verified against `sql/` and the migrations |
| [`architecture.md`](architecture.md) | developers | The projects, the dependency direction, the request path, auth, SSR | Matches the solution layout |
| [`configuration.md`](configuration.md) | developers, operators | Every configuration key the API and the frontend read | Verified against `appsettings.json` and the code |
| [`local-development.md`](local-development.md) | developers | Getting the database, the API and both apps running on one machine | Verified commands, one known gap (no dev proxy) |
| [`api.md`](api.md) | developers, integrators | The endpoints that exist, who may call them, and the error shape | Generated from the controllers |
| [`database.md`](database.md) | developers, DBAs | Schema ownership, migrations, the seed, backup and restore | Aligned with `sql/` and EF Core |
| [`testing.md`](testing.md) | developers | The test projects, the frontend suites, and what gates a merge | Matches CI |
| [`deployment.md`](deployment.md) | operators | What is supported today, and what is not | Honest about the gap |
| [`accessibility-and-responsive-qa.md`](accessibility-and-responsive-qa.md) | developers, QA | The viewport, direction, theme and accessibility matrix | Matches `frontend/e2e` |
| [`frontend-architecture.md`](frontend-architecture.md) | frontend developers | Dependency direction, ownership per area, and the rules the lint enforces | Matches the enforced import rules |
| [`frontend-guidelines.md`](frontend-guidelines.md) | frontend developers | Folder conventions, component standards, tokens, RTL | Matches the enforced lint rules |
| [`backend-guidelines.md`](backend-guidelines.md) | backend developers | Layer responsibilities, handlers, validation, errors, authorization | Matches the projects |
| [`palette.md`](palette.md) | designers, developers | The palette, both themes, every contrast pair | Sampled from marseilia.com on 2026-12-09 |
| [`design-system.md`](design-system.md) | designers, developers | Tokens, radii, motion, dark luxury surfaces and shared UI classes | Current |
| [`assets.md`](assets.md) | designers, developers | Every image asset, its source and its usage rule | Includes the logo rights record |
| [`typography.md`](typography.md) | designers, developers | The font files, where they are referenced, the licence position | Lists the two unreferenced files |
| [`ui-inventory.md`](ui-inventory.md) | designers, developers | Inventory of shared UI primitives and where each is used | Current |
| [`group-content-inventory.md`](group-content-inventory.md) | product, content | What the group's own sites say, and where each fact went | Read from the official sites on 2026-12-09 |
| [`content-parity.md`](content-parity.md) | product, content | Every official section, project and branch, what it maps to here, and what is missing | Read from marseilia.com on 2026-12-09 |
| [`corporate-profile.md`](corporate-profile.md) | product, content | Every claim the site makes about the group, its source, its verdict and the copy to use | Read from marseilia.com on 2026-12-09 |
| [`news-inventory.md`](news-inventory.md) | product, content | News stories collected from marseilia.com and their archive mapping | Read from marseilia.com |
| [`project-descriptions.md`](project-descriptions.md) | product, content | Project descriptions and amenities sourced from marseilia.com | Current |
| [`properties-source-check.md`](properties-source-check.md) | product, content | Verification of property listings against public sources | Current |
| [`governance-scope.md`](governance-scope.md) | product, owner | Whether governance and investor relations belong on this site, and the recommendation | Waiting on the owner's decision |
| [`seed-audit-2026-12-09.md`](seed-audit-2026-12-09.md) | product, content | Every seeded setting and block against the official sources | One-off audit, dated |
| [`issue-status.md`](issue-status.md) | developers, product | Open gaps and tracked issue status across the workspace | Current |
| [`adr/0001-one-solution-two-apps.md`](adr/0001-one-solution-two-apps.md) | developers | Why one solution holds two Angular apps and five libraries | Accepted |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | contributors | Branch, commit, review and documentation expectations | Current |
| [`../frontend/README.md`](../frontend/README.md) | frontend developers | The workspace, its commands and where new code goes | Current |
| [`../README.md`](../README.md) | everyone | The product, the stack, the quick start | Current |

## Ownership and update rule

Each document has an owning area, and the owner updates it in the same pull request that changes
what it describes.

| Area | Owns |
| --- | --- |
| Backend | `architecture.md`, `api.md`, `backend-guidelines.md`, `database.md` |
| Frontend | `frontend-guidelines.md`, `testing.md`, `accessibility-and-responsive-qa.md`, `frontend/README.md` |
| Operations | `runbook.md`, `configuration.md`, `deployment.md`, `local-development.md` |
| Product and content | `group-content-inventory.md`, `seed-audit-2026-12-09.md`, `palette.md`, `assets.md`, `typography.md` |

A change that adds an endpoint, a configuration key, a route, a test suite or an asset without
updating its document is an incomplete change. `node scripts/check-docs.mjs` fails the build on a
broken relative link or a document that is not listed here.

## Writing rules

- One canonical home per fact. The runbook owns the database procedure, `configuration.md` owns the
  keys, and nothing repeats them.
- Commands and paths are copied from a run that worked, never from memory.
- Label a planned feature as planned. Label an unverified claim as unverified.
- No credentials, tokens, real customer data or private connection strings.
