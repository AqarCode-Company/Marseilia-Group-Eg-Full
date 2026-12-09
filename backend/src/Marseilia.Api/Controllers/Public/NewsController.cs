using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.News;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

/// <summary>
/// The news archive. Only published stories are visible, and an unpublished one is a 404 with no
/// distinction from a slug that does not exist.
/// </summary>
[ApiController]
[Route("api/v1/public/news")]
[EnableRateLimiting("public-read")]
public sealed class NewsController(
    IUseCaseHandler<ListNewsQuery, IReadOnlyList<NewsSummaryResponse>> list,
    IUseCaseHandler<GetNewsBySlugQuery, NewsDetailResponse> bySlug) : ControllerBase
{
    /// <summary>Published stories, newest publication date first.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<NewsSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<NewsSummaryResponse>>> Get(
        [FromQuery] int? take, CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListNewsQuery(take ?? 50), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>One published story.</summary>
    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(NewsDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<NewsDetailResponse>> GetBySlug(string slug, CancellationToken cancellationToken)
    {
        var result = await bySlug.HandleAsync(new GetNewsBySlugQuery(slug), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
