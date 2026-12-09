using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Content;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

/// <summary>Published content blocks only: an unpublished draft must never reach the site.</summary>
public sealed class SiteContentRepository(MarseiliaDbContext db) : ISiteContentRepository
{
    public async Task<IReadOnlyList<ContentBlock>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await db.ContentBlocks.AsNoTracking()
            .Where(b => b.IsPublished)
            .OrderBy(b => b.BlockKey)
            .ToListAsync(cancellationToken);
}
