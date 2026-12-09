namespace Marseilia.Application.Features.Properties;

/// <summary>What a listing card needs. Nothing staff-only, nothing the site must not show.</summary>
public sealed record PropertySummaryResponse
{
    public long Id { get; init; }

    public string ReferenceCode { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string PropertyType { get; init; } = string.Empty;

    public string ListingType { get; init; } = string.Empty;

    public decimal? Price { get; init; }

    public bool PriceOnRequest { get; init; }

    public string Currency { get; init; } = "EGP";

    public string? LocationNameAr { get; init; }

    public decimal? AreaSqm { get; init; }

    public byte? Bedrooms { get; init; }

    public byte? Bathrooms { get; init; }

    public short? Floor { get; init; }

    public string Finishing { get; init; } = "unknown";

    public string Status { get; init; } = "available";

    public string? PrimaryImageUrl { get; init; }

    public DateTimeOffset? PublishedAt { get; init; }
}

public sealed record PropertyLocationResponse(int Id, string NameAr, string? ParentNameAr);

public sealed record PropertyProjectResponse(int Id, string NameAr, string Slug);

public sealed record PropertyMediaResponse(string Url, int? Width, int? Height, string? Alt, bool IsPrimary);

/// <summary>
/// District-level pin only. The exact door is never returned: the seller's address is
/// the one thing the site must not publish.
/// </summary>
public sealed record PropertyMapResponse(decimal? Latitude, decimal? Longitude, string Precision);

public sealed record PropertyDetailResponse
{
    public long Id { get; init; }

    public string ReferenceCode { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string? DescriptionAr { get; init; }

    public string PropertyType { get; init; } = string.Empty;

    public string ListingType { get; init; } = string.Empty;

    public decimal? Price { get; init; }

    public bool PriceOnRequest { get; init; }

    public string Currency { get; init; } = "EGP";

    public string? RentPeriod { get; init; }

    public PropertyLocationResponse? Location { get; init; }

    public decimal? AreaSqm { get; init; }

    public byte? Bedrooms { get; init; }

    public byte? Bathrooms { get; init; }

    public short? Floor { get; init; }

    public short? FloorsTotal { get; init; }

    public string Finishing { get; init; } = "unknown";

    public string? DeliveryStatus { get; init; }

    public string Status { get; init; } = "available";

    public IReadOnlyList<string> Amenities { get; init; } = [];

    public PropertyProjectResponse? Project { get; init; }

    public IReadOnlyList<PropertyMediaResponse> Media { get; init; } = [];

    public PropertyMapResponse Map { get; init; } = new(null, null, "street");

    public DateTimeOffset? PublishedAt { get; init; }

    public DateTimeOffset? UpdatedAt { get; init; }

    public string? WhatsAppUrl { get; init; }
}

/// <summary>Admin view: includes the owner contact, the street address and the assignment.</summary>
public sealed record AdminPropertyResponse
{
    public long Id { get; init; }

    public string ReferenceCode { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? DescriptionAr { get; init; }

    public string PropertyType { get; init; } = string.Empty;

    public string ListingType { get; init; } = string.Empty;

    public string Status { get; init; } = string.Empty;

    public decimal? Price { get; init; }

    public string Currency { get; init; } = "EGP";

    public bool PriceOnRequest { get; init; }

    public string? RentPeriod { get; init; }

    public int LocationId { get; init; }

    public string? AddressText { get; init; }

    public decimal? Latitude { get; init; }

    public decimal? Longitude { get; init; }

    public decimal? AreaSqm { get; init; }

    public byte? Bedrooms { get; init; }

    public byte? Bathrooms { get; init; }

    public short? Floor { get; init; }

    public short? FloorsTotal { get; init; }

    public string Finishing { get; init; } = "unknown";

    public string? DeliveryStatus { get; init; }

    public int? ProjectId { get; init; }

    public IReadOnlyList<string> Amenities { get; init; } = [];

    public long? OwnerContactId { get; init; }

    public string SourceKind { get; init; } = "owner";

    public string? SourceDetail { get; init; }

    public int? AssignedAgentId { get; init; }

    public DateTimeOffset? PublishedAt { get; init; }

    public DateTimeOffset? UpdatedAt { get; init; }

    public string RowVersion { get; init; } = string.Empty;
}
