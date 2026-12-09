using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.ReferenceData;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

[ApiController]
[Route("api/v1/public/reference-data")]
[EnableRateLimiting("public-read")]
public sealed class ReferenceDataController(IUseCaseHandler<GetReferenceDataQuery, ReferenceDataResponse> handler)
    : ControllerBase
{
    /// <summary>Property types, locations, finishing options and price bounds for the filter UI.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(ReferenceDataResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ReferenceDataResponse>> Get(CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(new GetReferenceDataQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
