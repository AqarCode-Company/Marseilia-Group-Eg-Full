using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties;

/// <summary>
/// Explicit mapping, no AutoMapper: a renamed property becomes a compile error here
/// instead of a null at runtime.
/// </summary>
public static class PropertyMapper
{
    public static AdminPropertyResponse ToAdminResponse(Property property, IReadOnlyList<string> amenityCodes) =>
        new()
        {
            Id = property.Id,
            ReferenceCode = property.ReferenceCode,
            Slug = property.Slug,
            TitleAr = property.TitleAr,
            TitleEn = property.TitleEn,
            DescriptionAr = property.DescriptionAr,
            PropertyType = property.PropertyTypeId.ToString(),
            ListingType = property.ListingType.ToCode(),
            Status = property.Status.ToCode(),
            Price = property.Price,
            Currency = property.Currency,
            PriceOnRequest = property.PriceOnRequest,
            RentPeriod = property.RentPeriod?.ToCode(),
            LocationId = property.LocationId,
            AddressText = property.AddressText,
            Latitude = property.Latitude,
            Longitude = property.Longitude,
            AreaSqm = property.AreaSqm,
            Bedrooms = property.Bedrooms,
            Bathrooms = property.Bathrooms,
            Floor = property.Floor,
            FloorsTotal = property.FloorsTotal,
            Finishing = property.Finishing.ToCode(),
            DeliveryStatus = property.DeliveryStatus?.ToCode(),
            ProjectId = property.ProjectId,
            Amenities = amenityCodes,
            OwnerContactId = property.OwnerContactId,
            SourceKind = property.SourceKind.ToCode(),
            SourceDetail = property.SourceDetail,
            AssignedAgentId = property.AssignedAgentId,
            PublishedAt = property.PublishedAtUtc,
            UpdatedAt = property.UpdatedAtUtc,
            RowVersion = Convert.ToBase64String(property.RowVersion),
        };
}
