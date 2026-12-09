namespace Marseilia.Application.Features.Properties.CreateProperty;

public sealed record OwnerContactRequest(string FullName, string Phone);

/// <summary>
/// The dashboard's property form. The owner contact arrives as a phone number because
/// the phone is the contact's identity: an existing number reuses the existing contact.
/// </summary>
public sealed record CreatePropertyRequest
{
    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? DescriptionAr { get; init; }

    public string PropertyType { get; init; } = "apartment";

    public string ListingType { get; init; } = "sale";

    public decimal? Price { get; init; }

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

    public IReadOnlyList<string> Amenities { get; init; } = [];

    public int? ProjectId { get; init; }

    public OwnerContactRequest? OwnerContact { get; init; }

    public string SourceKind { get; init; } = "owner";

    public int? AssignedAgentId { get; init; }
}
