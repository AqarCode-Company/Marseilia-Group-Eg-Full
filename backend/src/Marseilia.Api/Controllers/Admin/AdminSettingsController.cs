using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/settings")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminSettingsController(
    IUseCaseHandler<GetSettingsQuery, IReadOnlyList<SettingResponse>> get,
    IUseCaseHandler<UpdateSettingsRequest, IReadOnlyList<SettingResponse>> update) : ControllerBase
{
    /// <summary>Every setting with its verification status, so an unconfirmed fact is visible.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SettingResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<IReadOnlyList<SettingResponse>>> Get(
        [FromQuery] string? group,
        CancellationToken cancellationToken)
    {
        var result = await get.HandleAsync(new GetSettingsQuery(group), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Edits values and their verification status together, then evicts the cache.</summary>
    [HttpPut]
    [ProducesResponseType(typeof(IReadOnlyList<SettingResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<IReadOnlyList<SettingResponse>>> Update(
        [FromBody] UpdateSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
