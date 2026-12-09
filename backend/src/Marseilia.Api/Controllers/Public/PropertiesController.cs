using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Properties;
using Marseilia.Application.Features.Properties.GetPropertyByReference;
using Marseilia.Application.Features.Properties.GetPublishedProperties;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

public sealed record PropertySearchRequest
{
    public int Page { get; init; } = 1;

    public int PageSize { get; init; } = 12;

    public string? ListingType { get; init; }

    /// <summary>Comma-separated list: propertyType=apartment,villa.</summary>
    public string? PropertyType { get; init; }

    public int? LocationId { get; init; }

    public decimal? PriceMin { get; init; }

    public decimal? PriceMax { get; init; }

    public int? BedroomsMin { get; init; }

    public decimal? AreaMin { get; init; }

    public decimal? AreaMax { get; init; }

    public string? Finishing { get; init; }

    public string? Q { get; init; }

    public string Sort { get; init; } = "newest";
}

[ApiController]
[Route("api/v1/public/properties")]
[EnableRateLimiting("public-read")]
public sealed class PublicPropertiesController(
    IUseCaseHandler<PropertySearchQuery, PagedResult<PropertySummaryResponse>> search,
    IUseCaseHandler<string, PropertyDetailResponse> byReference) : ControllerBase
{
    /// <summary>
    /// The public listing search. An empty result is a 200 with no items: the UI turns
    /// it into the "request a property" call to action.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<PropertySummaryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<PagedResult<PropertySummaryResponse>>> Search(
        [FromQuery] PropertySearchRequest request,
        CancellationToken cancellationToken)
    {
        var query = new PropertySearchQuery
        {
            Page = request.Page,
            PageSize = request.PageSize,
            ListingType = request.ListingType,
            PropertyTypes = Split(request.PropertyType),
            LocationId = request.LocationId,
            PriceMin = request.PriceMin,
            PriceMax = request.PriceMax,
            BedroomsMin = request.BedroomsMin,
            AreaMin = request.AreaMin,
            AreaMax = request.AreaMax,
            Finishing = Split(request.Finishing),
            Q = request.Q,
            Sort = request.Sort,
        };

        var result = await search.HandleAsync(query, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>
    /// Detail by slug or by reference code. A draft, sold or withdrawn listing is a 404
    /// with no distinction, so a withdrawn listing cannot be probed.
    /// </summary>
    [HttpGet("{slugOrReference}")]
    [ProducesResponseType(typeof(PropertyDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PropertyDetailResponse>> Get(
        string slugOrReference,
        CancellationToken cancellationToken)
    {
        var result = await byReference.HandleAsync(slugOrReference, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    private static IReadOnlyList<string> Split(string? value) =>
        string.IsNullOrWhiteSpace(value)
            ? []
            : value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
