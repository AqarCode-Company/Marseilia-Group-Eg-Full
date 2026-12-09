# Database

SQL Server, one database, two ways to create it.

## Ownership

| Path | Owns |
| --- | --- |
| `backend/src/Marseilia.Infrastructure/Persistence/Migrations` | The migrations the API applies, starting with `InitialCreate` then `AddSchemaObjects` |
| `backend/src/Marseilia.Infrastructure/Persistence/Configurations` | Column types, indexes, check constraints, unique keys |
| `sql/schema.sql` | The same schema as a reviewed DDL script, for a DBA who will not run dotnet |
| `sql/seed/001_schema_objects.sql` | The settings, content blocks, reference data and demo rows the API needs |

The two paths must describe the same schema. A change to an entity is a migration plus the
matching edit in `sql/`, in the same pull request.

## Applying it

`docs/runbook.md` is the whole procedure. In short:

```bash
./scripts/db-apply.sh            # dotnet ef database update
./scripts/db-apply.sh --verify   # verification queries only
./scripts/db-apply.sh --sql      # sqlcmd runs sql/schema.sql then the seed
```

The deployment login needs DDL rights; the API's own login must not have them.

## Seed and reference data

Property types, amenities and the location tree are seeded and carry a `VerificationStatus`, so a
place the research only observed is marked as observed. The site settings and content blocks are
seeded in the same file: identity values, contact values, image slots, and the published copy for
the home, about, services, contact and group pages. `docs/seed-audit-2026-12-09.md` records each
row against its official source.

Content blocks and settings are edited through `PUT /api/v1/admin/settings` for settings. There is
no admin endpoint for content blocks yet, so a block is changed by a migration or a scripted
update. That gap is recorded in `docs/group-content-inventory.md`.

## Backup and restore

Take a backup before a migration on a server with live data, and restore it if the migration
fails; `docs/runbook.md` says so in the rollback section. There is no scheduled backup job in this
repository, and no point in time restore procedure: that belongs to whoever runs the server.

## Safety rules

- A migration that drops or narrows a column needs a plan for the data it discards.
- The seed inserts only where the row is absent, so re-running it cannot duplicate content.
- Phone numbers and reference codes are stored as text. A numeric type would eat the leading zero.
