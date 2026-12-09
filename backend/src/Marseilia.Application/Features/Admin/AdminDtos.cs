using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Properties;

namespace Marseilia.Application.Features.Admin;

/// <summary>One row of the properties table. Dense on purpose: the office scans rows, not cards.</summary>
public sealed record AdminPropertyListItem
{
    public long Id { get; init; }

    public string ReferenceCode { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string PropertyTypeCode { get; init; } = string.Empty;

    public string ListingType { get; init; } = "sale";

    public string Status { get; init; } = "draft";

    public decimal? Price { get; init; }

    public bool PriceOnRequest { get; init; }

    public string? LocationNameAr { get; init; }

    public int MediaCount { get; init; }

    public string? PrimaryImageUrl { get; init; }

    public string? AssignedAgentName { get; init; }

    public DateTimeOffset UpdatedAtUtc { get; init; }

    // Filled by GET /admin/properties/{id} only: the list keeps the light shape, the editor
    // needs the fields it writes back and the row version it has to echo.
    public int LocationId { get; init; }

    public string? TitleEn { get; init; }

    public string? DescriptionAr { get; init; }

    public string? AddressText { get; init; }

    public decimal? AreaSqm { get; init; }

    public byte? Bedrooms { get; init; }

    public byte? Bathrooms { get; init; }

    public short? Floor { get; init; }

    public short? FloorsTotal { get; init; }

    public string Finishing { get; init; } = "unknown";

    public string? DeliveryStatus { get; init; }

    public string? RentPeriod { get; init; }

    public decimal? Latitude { get; init; }

    public decimal? Longitude { get; init; }

    public int? ProjectId { get; init; }

    /// <summary>
    /// The agent the listing is assigned to. The editor writes it back on every save, so the read
    /// has to carry it: a form that cannot see the value sends null and unassigns the listing.
    /// </summary>
    public int? AssignedAgentId { get; init; }

    /// <summary>The amenity codes the listing carries, in the same codes the write forms send.</summary>
    public IReadOnlyList<string> Amenities { get; init; } = [];

    /// <summary>Who owns the unit, as recorded on the contact. Null when no owner is on file.</summary>
    public string? OwnerContactName { get; init; }

    public string? OwnerContactPhone { get; init; }

    public string RowVersion { get; init; } = string.Empty;
}

/// <summary>
/// The minimum the write forms need to assign work: an id the API accepts and a name a
/// person recognises. Nothing else about staff leaves the office.
/// </summary>
public sealed record AgentOption(int Id, string DisplayNameAr);

public sealed record AdminPropertyListQuery : PagedQuery
{
    public static readonly string[] AllowedSorts = ["updated", "newest", "price_asc", "price_desc", "reference"];

    public string? Status { get; init; }

    public string? ListingType { get; init; }

    public string? PropertyType { get; init; }

    public int? LocationId { get; init; }

    public string? Q { get; init; }

    public int? AssignedAgentId { get; init; }

    public string Sort { get; init; } = "updated";
}

public sealed record PropertyMediaItem(long Id, string Url, string? AltAr, short SortOrder, bool IsPrimary, int? Width, int? Height);
