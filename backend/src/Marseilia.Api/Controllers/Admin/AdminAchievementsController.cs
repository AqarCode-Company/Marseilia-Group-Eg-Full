using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Achievements.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// The office side of the achievements section. The public page reads published items only; this
/// reads every item, drafts included, and owns the decisions the public page depends on: what goes
/// live, and in what order.
/// </summary>
[ApiController]
[Route("api/v1/admin/achievements")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminAchievementsController(
    IUseCaseHandler<ListAdminAchievementsQuery, IReadOnlyList<AchievementAdminResponse>> list,
    IUseCaseHandler<int, AchievementAdminResponse> detail,
    IUseCaseHandler<SaveAchievementRequest, AchievementAdminResponse> create,
    IUseCaseHandler<(int Id, SaveAchievementRequest Request), AchievementAdminResponse> update,
    IUseCaseHandler<(int Id, SetAchievementPublishedRequest Request), AchievementAdminResponse> setPublished,
    IUseCaseHandler<(int Id, MoveAchievementRequest Request), IReadOnlyList<AchievementAdminResponse>> move)
    : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AchievementAdminResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AchievementAdminResponse>>> List(
        CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListAdminAchievementsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AchievementAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AchievementAdminResponse>> Get(int id, CancellationToken cancellationToken)
    {
        var result = await detail.HandleAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Writes a new item as a draft. Going live is the published endpoint's decision.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(AchievementAdminResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AchievementAdminResponse>> Create(
        [FromBody] SaveAchievementRequest request,
        CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/achievements/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AchievementAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AchievementAdminResponse>> Update(
        int id,
        [FromBody] SaveAchievementRequest request,
        CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync((id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost("{id:int}/published")]
    [ProducesResponseType(typeof(AchievementAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AchievementAdminResponse>> SetPublished(
        int id,
        [FromBody] SetAchievementPublishedRequest request,
        CancellationToken cancellationToken)
    {
        var result = await setPublished.HandleAsync((id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Moves one item one place up or down and returns the whole list in its new order.</summary>
    [HttpPost("{id:int}/move")]
    [ProducesResponseType(typeof(IReadOnlyList<AchievementAdminResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<AchievementAdminResponse>>> Move(
        int id,
        [FromBody] MoveAchievementRequest request,
        CancellationToken cancellationToken)
    {
        var result = await move.HandleAsync((id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
