using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.News.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// The office side of the news archive. The public site reads published stories only; this reads
/// every story and flips one between published and withdrawn.
/// </summary>
[ApiController]
[Route("api/v1/admin/news")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminNewsController(
    IUseCaseHandler<ListAdminNewsQuery, IReadOnlyList<AdminNewsListItem>> list,
    IUseCaseHandler<SetNewsPublishedRequest, AdminNewsListItem> setPublished,
    IUseCaseHandler<SaveNewsRequest, AdminNewsListItem> create,
    IUseCaseHandler<(int Id, SaveNewsRequest Request), AdminNewsListItem> update,
    IUseCaseHandler<int, AdminNewsDetailResponse> detail) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AdminNewsListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AdminNewsListItem>>> List(CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListAdminNewsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>The whole story, body included, so the editor opens on what is stored.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AdminNewsDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminNewsDetailResponse>> Get(int id, CancellationToken cancellationToken)
    {
        var result = await detail.HandleAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Writes a new story as a draft. Going live is the published endpoint's decision.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(AdminNewsListItem), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminNewsListItem>> Create(
        [FromBody] SaveNewsRequest request,
        CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/news/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AdminNewsListItem), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminNewsListItem>> Update(
        int id,
        [FromBody] SaveNewsRequest request,
        CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync((id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost("{id:int}/published")]
    [ProducesResponseType(typeof(AdminNewsListItem), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminNewsListItem>> SetPublished(
        int id,
        [FromBody] SetNewsPublishedBody body,
        CancellationToken cancellationToken)
    {
        var result = await setPublished.HandleAsync(
            new SetNewsPublishedRequest(id, body.IsPublished, body.RowVersion),
            cancellationToken);

        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}

public sealed record SetNewsPublishedBody(bool IsPublished, string? RowVersion);
