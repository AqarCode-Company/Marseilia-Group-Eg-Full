using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Properties;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class PropertyRepository(MarseiliaDbContext db) : IPropertyRepository
{
    public Task<Property?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        db.Properties
            .Include(p => p.Media)
            .Include(p => p.Amenities)
            .Include(p => p.History)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

    public Task<Property?> GetBySlugOrReferenceAsync(string slugOrReference, CancellationToken cancellationToken)
    {
        var reference = slugOrReference.ToUpperInvariant();
        return db.Properties.FirstOrDefaultAsync(
            p => p.Slug == slugOrReference || p.ReferenceCode == reference,
            cancellationToken);
    }

    public Task<bool> SlugExistsAsync(string slug, CancellationToken cancellationToken) =>
        db.Properties.IgnoreQueryFilters().AnyAsync(p => p.Slug == slug, cancellationToken);

    public async Task AddAsync(Property property, CancellationToken cancellationToken) =>
        await db.Properties.AddAsync(property, cancellationToken);

    public async Task<IReadOnlyList<PropertyStatusHistory>> GetPriceHistoryAsync(
        long propertyId,
        int take,
        CancellationToken cancellationToken) =>
        await db.PropertyStatusHistory
            .AsNoTracking()
            .Where(h => h.PropertyId == propertyId)
            .OrderByDescending(h => h.ChangedAtUtc)
            .Take(take)
            .ToListAsync(cancellationToken);

    public async Task<bool> HasOpenLeadsOrDealAsync(long propertyId, CancellationToken cancellationToken)
    {
        var hasOpenLead = await db.Leads
            .IgnoreQueryFilters()
            .AnyAsync(l => l.PropertyId == propertyId && l.ClosedAtUtc == null && !l.IsDeleted, cancellationToken);

        return hasOpenLead || await db.Deals.AnyAsync(d => d.PropertyId == propertyId, cancellationToken);
    }
}
