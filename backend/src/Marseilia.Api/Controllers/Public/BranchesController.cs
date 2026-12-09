using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Branches;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

/// <summary>
/// The group's published branch directory, for the contact page. Deliberately separate from
/// <c>api/v1/public/site</c>: the office this site belongs to is described there by the contact.*
/// settings, and a corporate switchboard must not be able to overwrite it.
/// </summary>
[ApiController]
[Route("api/v1/public/branches")]
[EnableRateLimiting("public-read")]
public sealed class BranchesController(IUseCaseHandler<ListBranchesQuery, IReadOnlyList<BranchResponse>> handler)
    : ControllerBase
{
    /// <summary>Every published office, corporate and this site's own, in display order.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BranchResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BranchResponse>>> Get(CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(new ListBranchesQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
