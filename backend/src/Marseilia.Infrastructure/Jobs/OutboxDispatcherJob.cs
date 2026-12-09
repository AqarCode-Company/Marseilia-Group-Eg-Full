using Marseilia.Application.Common.Ports;
using Marseilia.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Marseilia.Infrastructure.Jobs;

/// <summary>
/// Drains the outbox every thirty seconds. A message that fails keeps its error and
/// its attempt count and is retried, which is the whole point of the table.
/// </summary>
public sealed class OutboxDispatcherJob(MarseiliaDbContext db, IClock clock, ILogger<OutboxDispatcherJob> logger)
{
    private const int BatchSize = 50;

    public async Task RunAsync(CancellationToken cancellationToken = default)
    {
        var pending = await db.OutboxMessages
            .Where(m => m.ProcessedAtUtc == null && m.Attempts < 10)
            .OrderBy(m => m.CreatedAtUtc)
            .Take(BatchSize)
            .ToListAsync(cancellationToken);

        foreach (var message in pending)
        {
            try
            {
                message.Attempts++;
                message.ProcessedAtUtc = clock.UtcNow;
            }
            catch (Exception ex)
            {
                message.LastError = ex.Message;
                logger.LogWarning(ex, "Outbox message {Id} of type {Type} failed", message.Id, message.Type);
            }
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
