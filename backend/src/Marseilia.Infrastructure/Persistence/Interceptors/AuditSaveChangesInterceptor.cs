using System.Text.Json;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Auditing;
using Marseilia.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Marseilia.Infrastructure.Persistence.Interceptors;

/// <summary>
/// One interceptor does the four things every write needs, in order: fill the audit
/// columns, turn a delete into a soft delete, write one AuditLog row per changed
/// entity with a diff of only the changed columns, and leave concurrency to the
/// DbContext, which turns a mismatch into a 409.
/// </summary>
public sealed class AuditSaveChangesInterceptor(ICurrentUser currentUser, IClock clock) : SaveChangesInterceptor
{
    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = false };

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is { } context)
        {
            Apply(context);
        }

        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        if (eventData.Context is { } context)
        {
            Apply(context);
        }

        return base.SavingChanges(eventData, result);
    }

    private void Apply(DbContext context)
    {
        var now = clock.UtcNow;
        var userId = currentUser.UserId;
        var auditRows = new List<AuditLog>();

        foreach (var entry in context.ChangeTracker.Entries().ToList())
        {
            if (entry.Entity is AuditLog or OutboxMessage)
            {
                continue;
            }

            switch (entry.State)
            {
                case EntityState.Added:
                    Stamp(entry, now, userId, isNew: true);
                    auditRows.Add(BuildAudit(entry, AuditLog.Actions.Insert, now, userId, diffJson: null));
                    break;

                case EntityState.Modified:
                    Stamp(entry, now, userId, isNew: false);
                    var diff = BuildDiff(entry);
                    if (diff is not null)
                    {
                        auditRows.Add(BuildAudit(entry, AuditLog.Actions.Update, now, userId, diff));
                    }

                    break;

                case EntityState.Deleted when entry.Entity is ISoftDeletable soft:
                    entry.State = EntityState.Modified;
                    soft.IsDeleted = true;
                    soft.DeletedAtUtc = now;
                    soft.DeletedByUserId = userId;
                    Stamp(entry, now, userId, isNew: false);
                    auditRows.Add(BuildAudit(entry, AuditLog.Actions.SoftDelete, now, userId, diffJson: null));
                    break;
            }
        }

        if (auditRows.Count > 0)
        {
            context.Set<AuditLog>().AddRange(auditRows);
        }
    }

    private static void Stamp(EntityEntry entry, DateTimeOffset now, int? userId, bool isNew)
    {
        if (entry.Entity is not IAuditableEntity auditable)
        {
            return;
        }

        if (isNew)
        {
            auditable.CreatedAtUtc = now;
            auditable.CreatedByUserId ??= userId;
        }

        auditable.UpdatedAtUtc = now;
        auditable.UpdatedByUserId = userId;
    }

    private static AuditLog BuildAudit(
        EntityEntry entry,
        string action,
        DateTimeOffset now,
        int? userId,
        string? diffJson)
    {
        var key = entry.Metadata.FindPrimaryKey();
        var rowId = key is null
            ? string.Empty
            : string.Join('|', key.Properties.Select(p => entry.Property(p.Name).CurrentValue?.ToString() ?? string.Empty));

        return new AuditLog
        {
            TableName = entry.Metadata.GetTableName() ?? entry.Metadata.ClrType.Name,
            RowId = rowId,
            Action = action,
            ChangedByUserId = userId,
            ChangedAtUtc = now,
            DiffJson = diffJson,
        };
    }

    private static string? BuildDiff(EntityEntry entry)
    {
        var changes = new Dictionary<string, string[]>(StringComparer.Ordinal);

        foreach (var property in entry.Properties)
        {
            if (property.Metadata.IsPrimaryKey() || property.Metadata.IsConcurrencyToken)
            {
                continue;
            }

            if (!property.IsModified)
            {
                continue;
            }

            var before = property.OriginalValue?.ToString() ?? "null";
            var after = property.CurrentValue?.ToString() ?? "null";
            if (before == after)
            {
                continue;
            }

            changes[property.Metadata.Name] = [before, after];
        }

        return changes.Count == 0 ? null : JsonSerializer.Serialize(changes, JsonOptions);
    }
}
