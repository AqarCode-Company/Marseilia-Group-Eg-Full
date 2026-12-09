using Marseilia.Application.Common.Models;

namespace Marseilia.Application.Features.Properties;

/// <summary>
/// Every filter the public listing page can send. Sorting is a whitelist; anything
/// else is rejected by the validator rather than passed into a query.
/// </summary>
public sealed record PropertySearchQuery : PagedQuery
{
    public static readonly string[] AllowedSorts = ["newest", "price_asc", "price_desc", "area_desc", "updated"];

    public string? ListingType { get; init; }

    public IReadOnlyList<string> PropertyTypes { get; init; } = [];

    public int? LocationId { get; init; }

    public decimal? PriceMin { get; init; }

    public decimal? PriceMax { get; init; }

    public int? BedroomsMin { get; init; }

    public decimal? AreaMin { get; init; }

    public decimal? AreaMax { get; init; }

    public IReadOnlyList<string> Finishing { get; init; } = [];

    public string? Q { get; init; }

    public string Sort { get; init; } = "newest";
}
