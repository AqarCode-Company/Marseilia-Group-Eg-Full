using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Achievements;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

/// <summary>
/// What the group publishes as its achievements, as the office has chosen to list it. Published
/// rows only, in the office's own order.
/// </summary>
[ApiController]
[Route("api/v1/public/achievements")]
[EnableRateLimiting("public-read")]
public sealed class AchievementsController(
    IUseCaseHandler<ListAchievementsQuery, IReadOnlyList<AchievementResponse>> handler) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AchievementResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AchievementResponse>>> Get(CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(new ListAchievementsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
