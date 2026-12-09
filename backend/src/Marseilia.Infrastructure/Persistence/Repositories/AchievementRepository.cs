using Marseilia.Application.Common.Ports;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class AchievementRepository(MarseiliaDbContext db) : IAchievementRepository
{
    public async Task<IReadOnlyList<AchievementRow>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await db.Achievements.AsNoTracking()
            .Where(a => a.IsPublished && !a.IsDeleted)
            .OrderBy(a => a.SortOrder)
            .ThenBy(a => a.NameAr)
            .ThenBy(a => a.Id)
            .Select(a => new AchievementRow(
                a.Slug, a.NameAr, a.NameEn, a.Kind,
                a.LocationLineAr, a.DescriptionAr, a.SourceUrl, a.SortOrder))
            .ToListAsync(cancellationToken);
}
