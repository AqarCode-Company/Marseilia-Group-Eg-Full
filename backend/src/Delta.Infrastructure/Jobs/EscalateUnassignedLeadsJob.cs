using System.Text.Json;
using Delta.Application.Common.Ports;
using Delta.Domain.Auditing;
using Delta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Delta.Infrastructure.Jobs;

/// <summary>
/// A lead with no owner for an hour goes to the manager. The escalation is written to
/// the outbox, so a failed notification is retried instead of lost.
/// </summary>
public sealed class EscalateUnassignedLeadsJob(DeltaDbContext db, IClock clock, ILogger<EscalateUnassignedLeadsJob> logger)
{
    public async Task RunAsync(CancellationToken cancellationToken = default)
    {
        var threshold = clock.UtcNow.AddHours(-1);

        var stale = await db.Leads
            .Where(l => l.AssignedAgentId == null && l.ClosedAtUtc == null && l.CreatedAtUtc < threshold)
            .Select(l => new { l.Id, l.ContactId })
            .Take(200)
            .ToListAsync(cancellationToken);

        if (stale.Count == 0)
        {
            return;
        }

        foreach (var lead in stale)
        {
            await db.OutboxMessages.AddAsync(
                new OutboxMessage
                {
                    Type = "lead.unassigned.escalation",
                    PayloadJson = JsonSerializer.Serialize(new { leadId = lead.Id, contactId = lead.ContactId }),
                    CreatedAtUtc = clock.UtcNow,
                },
                cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Escalated {Count} unassigned leads", stale.Count);
    }
}
