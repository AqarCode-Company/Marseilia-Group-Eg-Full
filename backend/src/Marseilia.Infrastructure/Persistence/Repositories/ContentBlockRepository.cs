using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Content;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class ContentBlockRepository(MarseiliaDbContext db) : IContentBlockRepository
{
    public async Task<IReadOnlyList<ContentBlock>> ListAsync(string? key, CancellationToken cancellationToken)
    {
        var query = db.ContentBlocks.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(key))
        {
            query = query.Where(b => b.BlockKey == key);
        }

        return await query.OrderBy(b => b.BlockKey).ThenBy(b => b.Locale).ToListAsync(cancellationToken);
    }

    public Task<ContentBlock?> GetAsync(int id, CancellationToken cancellationToken) =>
        db.ContentBlocks.FirstOrDefaultAsync(b => b.Id == id, cancellationToken);

    public Task<ContentBlock?> FindAsync(string key, string locale, CancellationToken cancellationToken) =>
        db.ContentBlocks.AsNoTracking()
            .FirstOrDefaultAsync(b => b.BlockKey == key && b.Locale == locale, cancellationToken);

    public Task<bool> HasOtherLocalesAsync(string key, string locale, CancellationToken cancellationToken) =>
        db.ContentBlocks.AnyAsync(b => b.BlockKey == key && b.Locale != locale, cancellationToken);

    public async Task AddAsync(ContentBlock block, CancellationToken cancellationToken) =>
        await db.ContentBlocks.AddAsync(block, cancellationToken);

    public void Remove(ContentBlock block) => db.ContentBlocks.Remove(block);
}
