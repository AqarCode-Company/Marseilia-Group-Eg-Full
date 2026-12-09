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

    public async Task<IReadOnlyList<Branch>> ListAllAsync(CancellationToken cancellationToken) =>
        await db.Branches.AsNoTracking()
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Id)
            .ToListAsync(cancellationToken);

    public Task<Branch?> FindAsync(int id, CancellationToken cancellationToken) =>
        db.Branches.FirstOrDefaultAsync(b => b.Id == id, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
        db.Branches.AnyAsync(b => b.Slug == slug && (exceptId == null || b.Id != exceptId), cancellationToken);

    public void Add(Branch branch) => db.Branches.Add(branch);
}
