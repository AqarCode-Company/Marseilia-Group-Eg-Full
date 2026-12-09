using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Site.GetSiteBootstrap;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

[ApiController]
[Route("api/v1/public/site")]
[EnableRateLimiting("public-read")]
public sealed class SiteController(IUseCaseHandler<GetSiteBootstrapQuery, SiteBootstrapResponse> handler) : ControllerBase
{
    /// <summary>
    /// Everything the public shell needs before the first paint. Cached five minutes;
    /// the identity flag inside it is what hides unconfirmed facts without a deploy.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(SiteBootstrapResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<SiteBootstrapResponse>> Get(CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(new GetSiteBootstrapQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
