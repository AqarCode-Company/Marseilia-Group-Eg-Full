using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Branches.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// The group's branch directory, edited from the dashboard instead of a migration. Same policy as
/// settings and content blocks. The public read path is untouched.
/// </summary>
[ApiController]
[Route("api/v1/admin/branches")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminBranchesController(
    IUseCaseHandler<ListBranchesAdminQuery, IReadOnlyList<BranchAdminResponse>> list,
    IUseCaseHandler<GetBranchQuery, BranchAdminResponse> get,
    IUseCaseHandler<CreateBranchRequest, BranchAdminResponse> create,
    IUseCaseHandler<UpdateBranchRequest, BranchAdminResponse> update,
    IUseCaseHandler<SetBranchPublishedRequest, BranchAdminResponse> setPublished) : ControllerBase
{
    /// <summary>Every office, published or not, in display order.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BranchAdminResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<IReadOnlyList<BranchAdminResponse>>> List(CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListBranchesAdminQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(BranchAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BranchAdminResponse>> Get(int id, CancellationToken cancellationToken)
    {
        var result = await get.HandleAsync(new GetBranchQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost]
    [ProducesResponseType(typeof(BranchAdminResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<BranchAdminResponse>> Create(
        [FromBody] CreateBranchRequest request, CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/branches/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    /// <summary>Edits every published field. The slug is the public address and never changes.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(BranchAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<BranchAdminResponse>> Update(
        int id, [FromBody] UpdateBranchRequest request, CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync(request with { Id = id }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Publishes or withdraws. Publishing refuses an unverified office.</summary>
    [HttpPost("{id:int}/published")]
    [ProducesResponseType(typeof(BranchAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<BranchAdminResponse>> SetPublished(
        int id, [FromBody] SetBranchPublishedRequest request, CancellationToken cancellationToken)
    {
        var result = await setPublished.HandleAsync(request with { Id = id }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
