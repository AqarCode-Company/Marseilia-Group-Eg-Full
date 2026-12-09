using System.Text.Json;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Auditing;
using Marseilia.Domain.Crm;
using Marseilia.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Jobs;

/// <summary>
/// One summary per agent at 07:30 Africa/Cairo with the tasks due today. The office
/// opens this screen every morning; the digest is what makes sure nobody forgets to.
/// </summary>
public sealed class DailyFollowUpDigestJob(MarseiliaDbContext db, IClock clock)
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
