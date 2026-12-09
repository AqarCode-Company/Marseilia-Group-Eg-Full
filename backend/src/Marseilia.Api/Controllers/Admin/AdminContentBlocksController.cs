using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Content;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// The owner's paragraphs (about page, hero copy, services intro), editable without a deploy.
/// Same policy as the settings screen. The public read path is untouched.
/// </summary>
[ApiController]
[Route("api/v1/admin/content-blocks")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminContentBlocksController(
    IUseCaseHandler<ListContentBlocksQuery, IReadOnlyList<ContentBlockResponse>> list,
    IUseCaseHandler<GetContentBlockQuery, ContentBlockResponse> get,
    IUseCaseHandler<CreateContentBlockRequest, ContentBlockResponse> create,
    IUseCaseHandler<UpdateContentBlockRequest, ContentBlockResponse> update,
    IUseCaseHandler<DeleteContentBlockRequest, bool> delete) : ControllerBase
{
    /// <summary>Every block in every language, published or draft. Optional filter by key.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ContentBlockResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<IReadOnlyList<ContentBlockResponse>>> List(
        [FromQuery] string? key, CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListContentBlocksQuery(key), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(ContentBlockResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ContentBlockResponse>> Get(int id, CancellationToken cancellationToken)
    {
        var result = await get.HandleAsync(new GetContentBlockQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost]
    [ProducesResponseType(typeof(ContentBlockResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ContentBlockResponse>> Create(
        [FromBody] CreateContentBlockRequest request, CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/content-blocks/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    /// <summary>Edits title, body, published flag and verification. Key and language never change.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(ContentBlockResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ContentBlockResponse>> Update(
        int id, [FromBody] UpdateContentBlockRequest request, CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync(request with { Id = id }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var result = await delete.HandleAsync(new DeleteContentBlockRequest(id), cancellationToken);
        return result.IsSuccess ? NoContent() : this.ToProblem(result.Error);
    }
}
