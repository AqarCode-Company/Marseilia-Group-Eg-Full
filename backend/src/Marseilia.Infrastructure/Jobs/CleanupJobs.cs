using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Crm;
using Marseilia.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Jobs;

/// <summary>Deletes refresh tokens that expired more than thirty days ago.</summary>
public sealed class CleanupExpiredRefreshTokensJob(MarseiliaDbContext db, IClock clock)
{
    public Task RunAsync(CancellationToken cancellationToken = default)
    {
        var cutoff = clock.UtcNow.AddDays(-30);
        return db.RefreshTokens
            .Where(t => t.ExpiresAtUtc < cutoff)
            .ExecuteDeleteAsync(cancellationToken);
    }
}

/// <summary>
/// Marks an inquiry with no phone and no message as spam after seven days. It is not
/// deleted: the count is how the form's quality is measured.
/// </summary>
public sealed class PurgeInquirySpamJob(MarseiliaDbContext db, IClock clock)
{
    public Task RunAsync(CancellationToken cancellationToken = default)
    {
        var cutoff = clock.UtcNow.AddDays(-7);

        return db.Inquiries
            .Where(i => i.Status == InquiryStatus.New &&
                        i.CreatedAtUtc < cutoff &&
                        (i.PhoneE164 == null || i.PhoneE164 == string.Empty) &&
                        (i.Message == null || i.Message == string.Empty))
            .ExecuteUpdateAsync(setters => setters.SetProperty(i => i.Status, InquiryStatus.Spam), cancellationToken);
    }
}
