# Contributing

## Before you start

Read `docs/README.md` for the document that owns the area you are about to change, and
`docs/architecture.md` for where the code belongs.

## Branches and commits

- Branch from `main`, one branch per issue, named after it: `issue-12-docs`.
- A commit message names the issue it serves and says what changed, in the imperative:
  `#12: add the documentation index and the missing guides`.
- One logical change per commit. A commit that changes behaviour and reformats a file is two
  commits.

## Pull requests

- Link the issue in the description, and say what you verified: which command, which route, which
  viewport.
- Keep the diff to what the issue asks. An unrelated cleanup is its own pull request.
- A pull request that changes a user-visible string includes the Arabic, and the English if the
  section has one.
- A pull request that adds an endpoint, a configuration key, a route or an asset updates the
  document that owns it. `node scripts/check-docs.mjs` fails on a broken link and on a document
  that is not in the index.

## Before you ask for review

```bash
dotnet test Marseilia.sln
cd frontend && npm run lint && npm run test:web
```

If your change touches a page, also run the matrix:

```bash
cd frontend && npm run e2e
```

## Code review

A reviewer checks four things: does it do what the issue asks, is it in the right layer, does it
hold at 320px and in Arabic, and does it leave the documentation true. Style is not a review
comment when the formatter and the linter can decide it.

## Documentation

`docs/README.md` lists every maintained document with its owning area. Update the document in the
same pull request that changes what it describes; do not add a new document without adding it to
the index.

## Reporting a problem

Open an issue with what you expected, what happened, and the route or command that shows it. A
screenshot and the viewport help for anything visual.
