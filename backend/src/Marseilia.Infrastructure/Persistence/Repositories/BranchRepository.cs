using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Branches;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class BranchRepository(MarseiliaDbContext db) : IBranchRepository
{
    public async Task<IReadOnlyList<Branch>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await db.Branches.AsNoTracking()
            .Where(b => b.IsPublished)
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Id)
            .ToListAsync(cancellationToken);
}
