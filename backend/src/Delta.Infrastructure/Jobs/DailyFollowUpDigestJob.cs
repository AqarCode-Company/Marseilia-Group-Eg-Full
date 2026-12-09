using System.Text.Json;
using Delta.Application.Common.Ports;
using Delta.Domain.Auditing;
using Delta.Domain.Crm;
using Delta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Delta.Infrastructure.Jobs;

/// <summary>
/// One summary per agent at 07:30 Africa/Cairo with the tasks due today. The office
/// opens this screen every morning; the digest is what makes sure nobody forgets to.
/// </summary>
public sealed class DailyFollowUpDigestJob(DeltaDbContext db, IClock clock)
{
    public async Task RunAsync(CancellationToken cancellationToken = default)
    {
        var now = clock.UtcNow;
        var endOfDay = now.Date.AddDays(1);

        var dueByAgent = await db.Tasks
            .Where(t => t.Status == CrmTaskStatus.Open && t.DueAtUtc < endOfDay)
            .GroupBy(t => t.AssignedAgentId)
            .Select(g => new { AgentId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        foreach (var agent in dueByAgent)
        {
            await db.OutboxMessages.AddAsync(
                new OutboxMessage
                {
                    Type = "crm.digest.daily",
                    PayloadJson = JsonSerializer.Serialize(new { agentId = agent.AgentId, dueTasks = agent.Count }),
                    CreatedAtUtc = now,
                },
                cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
