using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Site.GetSiteBootstrap;
using Marseilia.Domain.Content;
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
    /// <remarks>
    /// The optional lang query value is "ar" or "en"; anything else, and anything missing, is
    /// Arabic. Every value the English rows have not been given yet comes back in Arabic rather
    /// than blank.
    /// </remarks>
    [HttpGet]
    [ProducesResponseType(typeof(SiteBootstrapResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<SiteBootstrapResponse>> Get(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(new GetSiteBootstrapQuery(Locales.Normalize(lang)), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
