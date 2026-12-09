using Marseilia.Application.Common.Models;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Properties;
using Marseilia.Domain.Content;
using Marseilia.Domain.Properties;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.ReadModels;

/// <summary>
/// The public read side. It projects straight to DTOs, never loads an entity, and
/// reads only rows the public view would expose: available or reserved, published and
/// not deleted.
/// </summary>
public sealed class PropertyReadModel(
    MarseiliaDbContext db,
    IMediaStorage mediaStorage,
    IWhatsAppChannel whatsApp,
    ISiteSettingsRepository settings,
    IArabicNormalizer normalizer) : IPropertyReadModel
{
    public async Task<PagedResult<PropertySummaryResponse>> SearchPublishedAsync(
        PropertySearchQuery query,
        CancellationToken cancellationToken)
    {
        var rows = PublicQuery();

        if (!string.IsNullOrWhiteSpace(query.ListingType))
        {
            var listingType = PropertyEnumCodes.ListingTypeFromCode(query.ListingType);
            rows = rows.Where(p => p.ListingType == listingType);
        }

        if (query.PropertyTypes.Count > 0)
        {
            var codes = query.PropertyTypes.ToArray();
            rows = rows.Where(p => db.PropertyTypes.Any(t => t.Id == p.PropertyTypeId && codes.Contains(t.Code)));
        }

        if (query.LocationId is not null)
        {
            var locationId = query.LocationId.Value;
            rows = rows.Where(p => p.LocationId == locationId ||
                                   db.Locations.Any(l => l.Id == p.LocationId && l.ParentId == locationId));
        }

        if (query.PriceMin is not null)
        {
            rows = rows.Where(p => p.Price != null && p.Price >= query.PriceMin);
        }

        if (query.PriceMax is not null)
        {
            rows = rows.Where(p => p.Price != null && p.Price <= query.PriceMax);
        }

        if (query.BedroomsMin is not null)
        {
            rows = rows.Where(p => p.Bedrooms != null && p.Bedrooms >= query.BedroomsMin);
        }

        if (query.AreaMin is not null)
        {
            rows = rows.Where(p => p.AreaSqm != null && p.AreaSqm >= query.AreaMin);
        }

        if (query.AreaMax is not null)
        {
            rows = rows.Where(p => p.AreaSqm != null && p.AreaSqm <= query.AreaMax);
        }

        if (query.Finishing.Count > 0)
        {
            var finishing = query.Finishing.Select(PropertyEnumCodes.FinishingFromCode).ToArray();
            rows = rows.Where(p => finishing.Contains(p.Finishing));
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = normalizer.Normalize(query.Q);
            rows = rows.Where(p => p.SearchText != null && p.SearchText.Contains(term));
        }

        rows = query.Sort switch
        {
            "price_asc" => rows.OrderBy(p => p.Price == null).ThenBy(p => p.Price),
            "price_desc" => rows.OrderBy(p => p.Price == null).ThenByDescending(p => p.Price),
            "area_desc" => rows.OrderByDescending(p => p.AreaSqm),
            "updated" => rows.OrderByDescending(p => p.UpdatedAtUtc),
            _ => rows.OrderByDescending(p => p.PublishedAtUtc),
        };

        var total = await rows.CountAsync(cancellationToken);

        var items = await rows
            .Skip(query.Skip)
            .Take(query.SafePageSize)
            .Select(p => new PropertySummaryResponse
            {
                Id = p.Id,
                ReferenceCode = p.ReferenceCode,
                Slug = p.Slug,
                TitleAr = p.TitleAr,
                PropertyType = db.PropertyTypes.Where(t => t.Id == p.PropertyTypeId).Select(t => t.Code).First(),
                ListingType = p.ListingType == ListingType.Rent ? "rent" : "sale",
                Price = p.Price,
                PriceOnRequest = p.Price == null,
                Currency = p.Currency,
                LocationNameAr = db.Locations.Where(l => l.Id == p.LocationId).Select(l => l.NameAr).FirstOrDefault(),
                AreaSqm = p.AreaSqm,
                Bedrooms = p.Bedrooms,
                Bathrooms = p.Bathrooms,
                Floor = p.Floor,
                Finishing = p.Finishing == Finishing.Semi ? "semi"
                    : p.Finishing == Finishing.Fully ? "fully"
                    : p.Finishing == Finishing.None ? "none"
                    : p.Finishing == Finishing.SuperLux ? "super_lux"
                    : p.Finishing == Finishing.UltraLux ? "ultra_lux"
                    : "unknown",
                Status = p.Status == PropertyStatus.Reserved ? "reserved" : "available",
                PrimaryImageUrl = db.PropertyMedia
                    .Where(m => m.PropertyId == p.Id)
                    .OrderByDescending(m => m.IsPrimary)
                    .ThenBy(m => m.SortOrder)
                    .Select(m => m.StorageKey)
                    .FirstOrDefault(),
                PublishedAt = p.PublishedAtUtc,
            })
            .ToListAsync(cancellationToken);

        var withUrls = items
            .Select(i => i with
            {
                PrimaryImageUrl = string.IsNullOrEmpty(i.PrimaryImageUrl)
                    ? null
                    : mediaStorage.GetPublicUrl(i.PrimaryImageUrl, 800),
            })
            .ToList();

        return new PagedResult<PropertySummaryResponse>(withUrls, query.SafePage, query.SafePageSize, total);
    }

    public async Task<PropertyDetailResponse?> GetPublishedDetailAsync(
        string slugOrReference,
        CancellationToken cancellationToken)
    {
        var reference = slugOrReference.ToUpperInvariant();

        var row = await PublicQuery()
            .Where(p => p.Slug == slugOrReference || p.ReferenceCode == reference)
            .Select(p => new
            {
                Property = p,
                PropertyTypeCode = db.PropertyTypes.Where(t => t.Id == p.PropertyTypeId).Select(t => t.Code).First(),
                Location = db.Locations.Where(l => l.Id == p.LocationId)
                    .Select(l => new { l.Id, l.NameAr, l.ParentId })
                    .FirstOrDefault(),
                Project = p.ProjectId == null
                    ? null
                    : db.Projects.Where(pr => pr.Id == p.ProjectId)
                        .Select(pr => new PropertyProjectResponse(pr.Id, pr.NameAr, pr.Slug))
                        .FirstOrDefault(),
                Amenities = (from pa in db.PropertyAmenities
                             join a in db.Amenities on pa.AmenityId equals a.Id
                             where pa.PropertyId == p.Id
                             select a.Code).ToList(),
                Media = db.PropertyMedia
                    .Where(m => m.PropertyId == p.Id)
                    .OrderByDescending(m => m.IsPrimary)
                    .ThenBy(m => m.SortOrder)
                    .Select(m => new { m.StorageKey, m.Width, m.Height, m.AltAr, m.IsPrimary })
                    .ToList(),
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (row is null)
        {
            return null;
        }

        string? parentName = null;
        if (row.Location?.ParentId is not null)
        {
            parentName = await db.Locations
                .Where(l => l.Id == row.Location.ParentId)
                .Select(l => l.NameAr)
                .FirstOrDefaultAsync(cancellationToken);
        }

        var whatsappNumber = (await settings.GetAsync(SiteSetting.Keys.WhatsApp, cancellationToken))?.ValueText
                             ?? (await settings.GetAsync(SiteSetting.Keys.PhoneMobile, cancellationToken))?.ValueText;

        var message = $"أهلاً، مهتم بالعقار {row.Property.ReferenceCode} - {row.Property.TitleAr}";

        var property = row.Property;

        return new PropertyDetailResponse
        {
            Id = property.Id,
            ReferenceCode = property.ReferenceCode,
            Slug = property.Slug,
            TitleAr = property.TitleAr,
            DescriptionAr = property.DescriptionAr,
            PropertyType = row.PropertyTypeCode,
            ListingType = property.ListingType.ToCode(),
            Price = property.Price,
            PriceOnRequest = property.Price is null,
            Currency = property.Currency,
            RentPeriod = property.RentPeriod?.ToCode(),
            Location = row.Location is null
                ? null
                : new PropertyLocationResponse(row.Location.Id, row.Location.NameAr, parentName),
            AreaSqm = property.AreaSqm,
            Bedrooms = property.Bedrooms,
            Bathrooms = property.Bathrooms,
            Floor = property.Floor,
            FloorsTotal = property.FloorsTotal,
            Finishing = property.Finishing.ToCode(),
            DeliveryStatus = property.DeliveryStatus?.ToCode(),
            Status = property.Status.ToCode(),
            Amenities = row.Amenities,
            Project = row.Project,
            Media = row.Media
                .Select(m => new PropertyMediaResponse(
                    mediaStorage.GetPublicUrl(m.StorageKey, 1600),
                    m.Width,
                    m.Height,
                    m.AltAr,
                    m.IsPrimary))
                .ToList(),
            Map = new PropertyMapResponse(property.Latitude, property.Longitude, "street"),
            PublishedAt = property.PublishedAtUtc,
            UpdatedAt = property.UpdatedAtUtc,
            WhatsAppUrl = whatsApp.BuildClickToChatUrl(whatsappNumber, message),
        };
    }

    private IQueryable<Property> PublicQuery() =>
        db.Properties.AsNoTracking()
            .Where(p => p.PublishedAtUtc != null &&
                        (p.Status == PropertyStatus.Available || p.Status == PropertyStatus.Reserved));
}
