# Runbook: putting the database on a SQL Server

This is the whole procedure for taking an empty SQL Server and ending with the schema, the
reference data and the seed rows the API needs. One command does it.

Everything here is written for the moment someone hands over a server: a host name, a
database name and a login. Nothing in this repository contains a connection string.

## 1. What you need

| Item | Why | Check |
| --- | --- | --- |
| SQL Server 2019 or newer (2022 tested by design) or Azure SQL | `datetime2(3)`, filtered indexes, `THROW` | `SELECT @@VERSION` |
| .NET SDK 10 | runs the migration tool | `dotnet --version` |
| `dotnet-ef` tool | applies migrations | `dotnet ef --version` |
| `sqlcmd` (optional) | only for `--sql` mode and the verification queries | `sqlcmd -?` |
| A login that can create tables in the target database | the migration is DDL | `SELECT HAS_PERMS_BY_NAME(DB_NAME(), 'DATABASE', 'CREATE TABLE')` |

Install the tool once per machine:

```bash
dotnet tool install --global dotnet-ef
```

## 2. The one command

Export the connection string into the environment, then run the script. The string is read
from the environment only: not from `appsettings.json`, not from a file in the repo, and the
script never echoes it.

```bash
export MARSEILIA_DB_CONNECTION="Server=tcp:your-server.database.windows.net,1433;Database=MarseiliaRealEstate;User Id=marseilia_migrator;Password=<from the vault>;Encrypt=True;TrustServerCertificate=False;Connect Timeout=60"

./scripts/db-apply.sh
```

On Windows, run it from Git Bash or WSL, or run the equivalent directly:

```powershell
dotnet ef database update `
  --project backend/src/Marseilia.Infrastructure `
  --startup-project backend/src/Marseilia.Api `
  --connection $env:MARSEILIA_DB_CONNECTION
```

The database itself must exist before the first run (`CREATE DATABASE MarseiliaRealEstate;`), or
the login must have permission to create it. `sql/schema.sql` also creates the database when
run against `master`, which is what `--sql` mode relies on.

## 3. Modes

| Command | What it does | When |
| --- | --- | --- |
| `./scripts/db-apply.sh` | `dotnet ef database update` with your connection string. Applies `InitialCreate` then `AddSchemaObjects`, which carries the seed rows. | Normal deployment |
| `./scripts/db-apply.sh --verify` | Runs the verification queries only. | After a deploy, or when in doubt |
| `./scripts/db-apply.sh --sql` | `sqlcmd` runs `sql/schema.sql`, then `sql/seed/001_schema_objects.sql`. | A DBA who will not run dotnet, or a server where the API is not deployed |
| `./scripts/db-apply.sh --print-sql` | Writes an idempotent script of every migration to `sql/generated/all-migrations.sql` and stops. No connection needed. | Change-request processes that need a reviewable script |

Both paths produce the same 29 tables: the EF migration script and `sql/schema.sql` were
diffed during this build and the table sets are identical (the migration script adds only
`__EFMigrationsHistory`). Use one path per database, not both: the seed rows would be
inserted twice and the second insert fails on the primary keys.

## 4. What "done" looks like

`--verify` prints one row per reference table. The numbers are not fixed by this document,
because the seed is expected to grow; the shape is what matters:

- `SchemaVersion` (rows in `__EFMigrationsHistory`) is **2**
- `Roles`, `Permissions`, `PropertyTypes`, `ListingTypes`, `Amenities`, `LeadSources`,
  `LostReasons`, `Locations`, `AppSettings` are all **greater than zero**

If `SchemaVersion` is 0 the migrations did not run. If it is 1, `AddSchemaObjects` failed
part way and the seed is missing.

Spot-check the two things a wrong seed breaks first:

```sql
SELECT Code, NameAr FROM dbo.PropertyTypes ORDER BY SortOrder;
SELECT Code, NameAr FROM dbo.LeadSources ORDER BY SortOrder;
```

Both should return Arabic labels. An empty result here means the admin property editor and
the public filter have nothing to offer.

## 5. The application login

The migration login is a deployment credential. The API should not use it. Create a login
that can read and write rows but cannot change the schema:

```sql
CREATE LOGIN marseilia_app WITH PASSWORD = N'<from the vault>';
CREATE USER marseilia_app FOR LOGIN marseilia_app;
ALTER ROLE db_datareader ADD MEMBER marseilia_app;
ALTER ROLE db_datawriter ADD MEMBER marseilia_app;
GRANT EXECUTE ON SCHEMA::dbo TO marseilia_app;
```

The API also needs `db_ddladmin` for exactly one thing: Hangfire creates and maintains its
own tables on first start. Either grant it, or run Hangfire's storage script ahead of time
and leave the API on `db_datareader` + `db_datawriter`. Set `Hangfire:Enabled=false` if the
host should not run background jobs at all.

## 6. Pointing the API at the database

Three ways, in order of preference on a real server:

1. Environment variable `ConnectionStrings__MarseiliaDb` (double underscore, no nesting surprises)
2. A secret store in the platform (Azure Key Vault, GitHub secret, systemd `EnvironmentFile`
   owned by root with mode 600)
3. `dotnet user-secrets` on a developer machine only

Never in `appsettings.json`. The API refuses to start without it, and says so.

## 7. Rolling back

Migrations are not reversible once data exists. In order of what actually gets used:

- **Wrong database, no data yet:** `DROP DATABASE MarseiliaRealEstate;` and start again.
- **One migration back, schema only:** `dotnet ef database update InitialCreate --project backend/src/Marseilia.Infrastructure --startup-project backend/src/Marseilia.Api --connection "$MARSEILIA_DB_CONNECTION"`. The `Down` of `AddSchemaObjects` drops the objects and the seed.
- **A server with live data:** restore the backup taken before the deploy. This is why the
  backup is step zero of any production run.

## 8. When it fails

| Symptom | Cause | Fix |
| --- | --- | --- |
| `A network-related or instance-specific error` | Host, port or firewall | `sqlcmd -S tcp:host,1433 -U login -d master -Q "SELECT 1"` from the same machine the deploy runs on |
| `The certificate chain was issued by an authority that is not trusted` | Self-signed certificate on an internal server | Add `TrustServerCertificate=True` for that server only, or install the CA |
| `Login failed for user` | Wrong login, or SQL auth disabled | Check the server is in mixed mode, and the login exists in `master` |
| `CREATE TABLE permission denied` | The login is not a member of `db_ddladmin`/`db_owner` in the target database | Grant it for the deployment, or use `--sql` with a DBA login |
| `There is already an object named ...` | `--sql` was run on a database that migrations already built (or the reverse) | Use one path per database, see section 3 |
| `Violation of PRIMARY KEY constraint` during the seed | The seed ran twice | Check `__EFMigrationsHistory`; the seed rows live inside `AddSchemaObjects`, so a second manual run is the usual cause |
| Timeout on the first run | Azure SQL serverless resume, or a slow link | `Connect Timeout=120`, run it again |

## 9. What this does not cover

- **Media storage.** The database stores media rows; the files live wherever
  `Storage:Provider` points (`Local` writes to `Storage:LocalRoot`). A new server needs that
  directory to exist and to be backed up with the database, or the gallery points at nothing.
- **The WhatsApp/email outbox.** `OutboxMessages` is created empty. A dispatcher job fills it;
  nothing is sent until an integration is configured.
- **Restore drills.** A backup that has never been restored is a hope. Do one before the
  first real listing goes live.

## 10. Status of this document

The migration script, the table list and the seed SQL were generated and compared during this
build (`--print-sql` runs, and its output has the same 29 tables as `sql/schema.sql`). The
`dotnet ef database update` step and the verification queries have **not** been executed
against a live server from this machine: there is no SQL Server or Docker here. The first run
on the real server is the first real execution, so run `--verify` and read its output.

## 11. The origin the pages publish

The public site is prerendered, so the HTML a crawler receives is written during the build, not
per request. During that build the document's origin is the throwaway server the prerender starts,
which is how the home page came to publish `<link rel="canonical" href="http://localhost:41829/">`.

Set `MARSEILIA_PUBLIC_ORIGIN` when building for a deployment:

```bash
MARSEILIA_PUBLIC_ORIGIN=https://the-real-domain.example npx ng build public-site
```

With it set, every prerendered canonical and structured-data URL names that origin. Without it, no
canonical is written at all, and the browser sets one on the first client-side navigation. At
runtime the server prefers the proxy's `X-Forwarded-Host` and `X-Forwarded-Proto` over the `Host`
header, because the proxy here rewrites `Host` to its internal listener. A loopback or private
address is never published.
