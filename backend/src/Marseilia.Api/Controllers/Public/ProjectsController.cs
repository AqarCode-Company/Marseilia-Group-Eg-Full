using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Projects;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

/// <summary>
/// The office's published project catalogue. Only projects that were published are visible: an
/// unpublished one is a 404 with no distinction from a slug that does not exist.
/// </summary>
[ApiController]
[Route("api/v1/public/projects")]
[EnableRateLimiting("public-read")]
public sealed class ProjectsController(
    IUseCaseHandler<ListProjectsQuery, IReadOnlyList<ProjectSummaryResponse>> list,
    IUseCaseHandler<GetProjectBySlugQuery, ProjectDetailResponse> bySlug) : ControllerBase
{
    /// <summary>Every published project, alphabetical, as cards.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ProjectSummaryResponse>>> Get(CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListProjectsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>One published project.</summary>
    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(ProjectDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProjectDetailResponse>> GetBySlug(
        string slug, CancellationToken cancellationToken)
    {
        var result = await bySlug.HandleAsync(new GetProjectBySlugQuery(slug), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
