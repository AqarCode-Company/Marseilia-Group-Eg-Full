using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Properties.AmenityOptions;
using Marseilia.Application.Features.ReferenceData;
using Marseilia.Domain.Properties;
using Marseilia.Domain.Reference;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.ReadModels;

public sealed class ReferenceDataReadModel(MarseiliaDbContext db) : IReferenceDataReadModel
{
    public async Task<IReadOnlyList<AmenityOption>> GetAmenityOptionsAsync(CancellationToken cancellationToken) =>
        await db.Amenities
            .AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.LabelAr)
            .Select(a => new AmenityOption(a.Code, a.LabelAr))
            .ToListAsync(cancellationToken);

    public async Task<ReferenceDataResponse> GetPublicAsync(CancellationToken cancellationToken)
    {
        var propertyTypes = await db.PropertyTypes
            .AsNoTracking()
            .Where(t => t.IsActive)
            .OrderBy(t => t.SortOrder)
            .Select(t => new PropertyTypeOption(t.Id, t.Code, t.LabelAr))
            .ToListAsync(cancellationToken);

        var locations = await db.Locations
            .AsNoTracking()
            .Where(l => l.IsActive)
            .OrderBy(l => l.SortOrder)
            .ThenBy(l => l.NameAr)
            .Select(l => new LocationOption(
                l.Id,
                l.ParentId,
                l.Kind == LocationKind.City ? "city" : l.Kind == LocationKind.District ? "district" : "street",
                l.NameAr,
                l.NameEn))
            .ToListAsync(cancellationToken);

        var amenities = await db.Amenities
            .AsNoTracking()
            .Where(a => a.IsActive)
            .Select(a => a.Code)
            .ToListAsync(cancellationToken);

        var priceBounds = await db.Properties
            .AsNoTracking()
            .Where(p => p.Price != null && p.PublishedAtUtc != null)
            .GroupBy(p => 1)
            .Select(g => new PriceBounds(g.Min(p => p.Price), g.Max(p => p.Price)))
            .FirstOrDefaultAsync(cancellationToken) ?? new PriceBounds(null, null);

        IReadOnlyList<FinishingOption> finishing =
        [
            new("none", "بدون تشطيب"),
            new("semi", "نصف تشطيب"),
            new("fully", "تشطيب كامل"),
            new("super_lux", "سوبر لوكس"),
            new("ultra_lux", "ألترا لوكس"),
            new("unknown", "غير محدد"),
        ];

        return new ReferenceDataResponse(propertyTypes, locations, finishing, amenities, priceBounds);
    }
}
