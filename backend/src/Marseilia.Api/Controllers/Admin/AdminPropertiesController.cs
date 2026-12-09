using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Properties;
using Marseilia.Application.Features.Properties.AmenityOptions;
using Marseilia.Application.Features.Properties.ArchiveProperty;
using Marseilia.Application.Features.Properties.ChangePropertyStatus;
using Marseilia.Application.Features.Properties.CreateProperty;
using Marseilia.Application.Features.Properties.GetPropertyPriceHistory;
using Marseilia.Application.Features.Properties.UpdateProperty;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/properties")]
[Authorize(Policy = Permissions.PropertiesWrite)]
[EnableRateLimiting("admin")]
public sealed class AdminPropertiesController(
    IUseCaseHandler<CreatePropertyRequest, AdminPropertyResponse> create,
    IUseCaseHandler<ChangePropertyStatusRequest, AdminPropertyResponse> changeStatus,
    IUseCaseHandler<long, IReadOnlyList<PriceChangeResponse>> priceHistory,
    IUseCaseHandler<AdminPropertyListQuery, PagedResult<AdminPropertyListItem>> list,
    IUseCaseHandler<long, AdminPropertyListItem> detail,
    IUseCaseHandler<(long Id, UpdatePropertyRequest Request), AdminPropertyListItem> update,
    IUseCaseHandler<ArchivePropertyRequest, bool> archive,
    IUseCaseHandler<GetAmenityOptionsQuery, IReadOnlyList<AmenityOption>> amenityOptions) : ControllerBase
{
    /// <summary>The table the office lives in. Filters, sort and paging are whitelisted.</summary>
    [HttpGet]
    [Authorize(Policy = Permissions.PropertiesRead)]
    [ProducesResponseType(typeof(PagedResult<AdminPropertyListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<AdminPropertyListItem>>> List(
        [FromQuery] string? status,
        [FromQuery] string? listingType,
        [FromQuery] string? propertyType,
        [FromQuery] int? locationId,
        [FromQuery] string? q,
        [FromQuery] int? agentId,
        [FromQuery] string sort = "updated",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
    {
        var query = new AdminPropertyListQuery
        {
            Status = status,
            ListingType = listingType,
            PropertyType = propertyType,
            LocationId = locationId,
            Q = q,
            AssignedAgentId = agentId,
            Sort = sort,
            Page = page,
            PageSize = pageSize,
        };
        var result = await list.HandleAsync(query, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>
    /// The amenities a listing can carry, by the code the create and update endpoints accept. The
    /// public reference data carries amenity labels only, which a form cannot send back.
    /// </summary>
    [HttpGet("amenities")]
    [Authorize(Policy = Permissions.PropertiesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<AmenityOption>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AmenityOption>>> Amenities(CancellationToken cancellationToken)
    {
        var result = await amenityOptions.HandleAsync(new GetAmenityOptionsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("{id:long}")]
    [Authorize(Policy = Permissions.PropertiesRead)]
    [ProducesResponseType(typeof(AdminPropertyListItem), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminPropertyListItem>> Detail(long id, CancellationToken cancellationToken)
    {
        var result = await detail.HandleAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Creates a draft and assigns the reference code the office will quote.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(AdminPropertyResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminPropertyResponse>> Create(
        [FromBody] CreatePropertyRequest request,
        CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/properties/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    /// <summary>
    /// Publishes, reserves, withdraws or closes a listing. Publishing needs
    /// properties.publish; the handler checks that inside the token's permission set.
    /// </summary>
    [HttpPatch("{id:long}/status")]
    [ProducesResponseType(typeof(AdminPropertyResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminPropertyResponse>> ChangeStatus(
        long id,
        [FromBody] ChangePropertyStatusBody body,
        CancellationToken cancellationToken)
    {
        var request = new ChangePropertyStatusRequest
        {
            PropertyId = id,
            Status = body.Status,
            Price = body.Price,
            Note = body.Note,
        };

        var result = await changeStatus.HandleAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>
    /// Edits a listing. The body carries the row version the client last read; a mismatch
    /// is a 409, not a silent overwrite.
    /// </summary>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(AdminPropertyListItem), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminPropertyListItem>> Update(
        long id,
        [FromBody] UpdatePropertyRequest request,
        CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync((id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>
    /// Archives a listing. Soft delete: the row and its history stay, every query stops
    /// seeing it. A published listing is withdrawn first, and one with open work is refused.
    /// </summary>
    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Archive(long id, CancellationToken cancellationToken)
    {
        var result = await archive.HandleAsync(new ArchivePropertyRequest(id), cancellationToken);
        return result.IsSuccess ? NoContent() : this.ToProblem(result.Error);
    }

    /// <summary>Newest first, capped at twenty rows: a panel, not an export.</summary>
    [HttpGet("{id:long}/price-history")]
    [Authorize(Policy = Permissions.PropertiesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<PriceChangeResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<PriceChangeResponse>>> PriceHistory(
        long id,
        CancellationToken cancellationToken)
    {
        var result = await priceHistory.HandleAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}

public sealed record ChangePropertyStatusBody(string Status, decimal? Price, string? Note);
