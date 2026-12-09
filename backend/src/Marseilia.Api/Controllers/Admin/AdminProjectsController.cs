using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Projects.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// The project catalogue, edited from the dashboard instead of a migration. Same policy as the
/// branch directory. The public read path is untouched: it still shows published rows only.
/// </summary>
[ApiController]
[Route("api/v1/admin/projects")]
[Authorize(Policy = Permissions.SettingsManage)]
[EnableRateLimiting("admin")]
public sealed class AdminProjectsController(
    IUseCaseHandler<ListProjectsAdminQuery, IReadOnlyList<ProjectAdminResponse>> list,
    IUseCaseHandler<GetProjectAdminQuery, ProjectAdminResponse> get,
    IUseCaseHandler<GetProjectOptionsQuery, ProjectOptionsResponse> options,
    IUseCaseHandler<CreateProjectRequest, ProjectAdminResponse> create,
    IUseCaseHandler<UpdateProjectRequest, ProjectAdminResponse> update,
    IUseCaseHandler<SetProjectPublishedRequest, ProjectAdminResponse> setPublished) : ControllerBase
{
    /// <summary>Every project, published or not.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectAdminResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<IReadOnlyList<ProjectAdminResponse>>> List(CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(new ListProjectsAdminQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Locations and developers for the editor's two pickers.</summary>
    [HttpGet("options")]
    [ProducesResponseType(typeof(ProjectOptionsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<ProjectOptionsResponse>> Options(CancellationToken cancellationToken)
    {
        var result = await options.HandleAsync(new GetProjectOptionsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(ProjectAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProjectAdminResponse>> Get(int id, CancellationToken cancellationToken)
    {
        var result = await get.HandleAsync(new GetProjectAdminQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost]
    [ProducesResponseType(typeof(ProjectAdminResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProjectAdminResponse>> Create(
        [FromBody] CreateProjectRequest request, CancellationToken cancellationToken)
    {
        var result = await create.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/projects/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    /// <summary>Edits every published field. The slug is the public address and never changes.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(ProjectAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProjectAdminResponse>> Update(
        int id, [FromBody] UpdateProjectRequest request, CancellationToken cancellationToken)
    {
        var result = await update.HandleAsync(request with { Id = id }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Publishes or withdraws. Publishing refuses an unverified project.</summary>
    [HttpPost("{id:int}/published")]
    [ProducesResponseType(typeof(ProjectAdminResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProjectAdminResponse>> SetPublished(
        int id, [FromBody] SetProjectPublishedRequest request, CancellationToken cancellationToken)
    {
        var result = await setPublished.HandleAsync(request with { Id = id }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}
