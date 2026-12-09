#!/usr/bin/env bash
# Apply the schema and the seed to a SQL Server.
#
#   MARSEILIA_DB_CONNECTION="Server=...;Database=MarseiliaRealEstate;User Id=...;Password=...;TrustServerCertificate=True" \
#     ./scripts/db-apply.sh
#
# The connection string comes from the environment (or the vault that exports it into the
# environment). It is never read from a file in this repository, and it is never printed.
#
# Modes:
#   (default)      EF Core migrations - the same DDL the API expects, plus the seed rows
#                  that ship inside the AddSchemaObjects migration.
#   --sql          sqlcmd: sql/schema.sql, then sql/seed/001_schema_objects.sql.
#                  For a DBA who will not run dotnet, and for a server where the API is
#                  not deployed yet.
#   --print-sql    Write an idempotent script of every migration to sql/generated/ and
#                  stop. Useful for a change-request process.
#   --verify       Only run the verification queries at the end.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mode="migrations"

for arg in "$@"; do
  case "$arg" in
    --sql) mode="sql" ;;
    --print-sql) mode="print" ;;
    --verify) mode="verify" ;;
    -h|--help) sed -n '2,20p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; exit 2 ;;
  esac
done

# Scripts written before the rebrand still export DELTA_DB_CONNECTION; accept it as a fallback.
if [[ -z "${MARSEILIA_DB_CONNECTION:-}" && -n "${DELTA_DB_CONNECTION:-}" ]]; then
  MARSEILIA_DB_CONNECTION="$DELTA_DB_CONNECTION"
fi

if [[ "$mode" != "print" && -z "${MARSEILIA_DB_CONNECTION:-}" ]]; then
  cat >&2 <<'MSG'
MARSEILIA_DB_CONNECTION is not set.

  export MARSEILIA_DB_CONNECTION="Server=tcp:your-server,1433;Database=MarseiliaRealEstate;User Id=marseilia_app;Password=<from the vault>;TrustServerCertificate=True;Encrypt=True"

On a developer machine, keep it in user-secrets or a password manager that exports it,
not in a file inside this repository.
MSG
  exit 1
fi

export PATH="$PATH:$HOME/.dotnet:$HOME/.dotnet/tools"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
if [[ -n "${MARSEILIA_DB_CONNECTION:-}" ]]; then export MARSEILIA_DB_CONNECTION; fi

database="$(printf '%s' "${MARSEILIA_DB_CONNECTION:-}" | tr ';' '\n' | awk -F= 'tolower($1)=="database"||tolower($1)=="initial catalog"{print $2}' | head -1)"

verify() {
  if ! command -v sqlcmd >/dev/null 2>&1; then
    echo "sqlcmd is not installed; verification queries were skipped." >&2
    return 0
  fi
  echo "== Verification (${database:-database}) =="
  sqlcmd -b -C -Q "SET NOCOUNT ON;
    SELECT 'SchemaVersion' AS Item, COUNT(*) AS Rows FROM dbo.__EFMigrationsHistory
    UNION ALL SELECT 'Roles', COUNT(*) FROM dbo.Roles
    UNION ALL SELECT 'Permissions', COUNT(*) FROM dbo.Permissions
    UNION ALL SELECT 'PropertyTypes', COUNT(*) FROM dbo.PropertyTypes
    UNION ALL SELECT 'ListingTypes', COUNT(*) FROM dbo.ListingTypes
    UNION ALL SELECT 'Amenities', COUNT(*) FROM dbo.Amenities
    UNION ALL SELECT 'LeadSources', COUNT(*) FROM dbo.LeadSources
    UNION ALL SELECT 'LostReasons', COUNT(*) FROM dbo.LostReasons
    UNION ALL SELECT 'Locations', COUNT(*) FROM dbo.Locations
    UNION ALL SELECT 'AppSettings', COUNT(*) FROM dbo.AppSettings;" \
    -d "${database:-MarseiliaRealEstate}" -l 30
}

case "$mode" in
  print)
    mkdir -p "$repo_root/sql/generated"
    dotnet ef migrations script --idempotent \
      --project "$repo_root/backend/src/Marseilia.Infrastructure" \
      --startup-project "$repo_root/backend/src/Marseilia.Api" \
      --output "$repo_root/sql/generated/all-migrations.sql"
    echo "Wrote sql/generated/all-migrations.sql"
    ;;
  sql)
    command -v sqlcmd >/dev/null 2>&1 || { echo "sqlcmd is required for --sql." >&2; exit 1; }
    echo "== sql/schema.sql =="
    sqlcmd -b -C -i "$repo_root/sql/schema.sql" -d "${database:-MarseiliaRealEstate}" -l 60
    echo "== sql/seed/001_schema_objects.sql =="
    sqlcmd -b -C -i "$repo_root/sql/seed/001_schema_objects.sql" -d "${database:-MarseiliaRealEstate}" -l 60
    verify
    ;;
  verify)
    verify
    ;;
  migrations)
    echo "== EF Core migrations =="
    dotnet ef database update \
      --project "$repo_root/backend/src/Marseilia.Infrastructure" \
      --startup-project "$repo_root/backend/src/Marseilia.Api" \
      --connection "$MARSEILIA_DB_CONNECTION"
    echo "Migrations applied. The seed rows ship inside the migrations: AddSchemaObjects for the"
    echo "original set, ContentBlockWordingAndEnglish for the 2026-12-09 wording corrections and"
    echo "the English content rows. The seed file and the migrations carry the same statements, so"
    echo "the --sql path and the migration path agree."
    verify
    ;;
esac
