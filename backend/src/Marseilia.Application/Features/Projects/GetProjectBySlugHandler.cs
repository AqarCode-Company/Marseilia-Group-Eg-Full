using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Projects;

/// <summary>
/// One published project by slug. A draft, unpublished or deleted project is a not-found with no
/// distinction from a slug that never existed, so an unpublished project cannot be probed.
/// </summary>
public sealed class GetProjectBySlugHandler(IProjectRepository projects)
    : IUseCaseHandler<GetProjectBySlugQuery, ProjectDetailResponse>
{
    public async Task<Result<ProjectDetailResponse>> HandleAsync(
        GetProjectBySlugQuery request, CancellationToken cancellationToken)
    {
        var slug = request.Slug?.Trim();
        if (string.IsNullOrWhiteSpace(slug))
        {
            return Result<ProjectDetailResponse>.Failure(Error.NotFound("مشروع"));
        }

        var row = await projects.GetPublishedBySlugAsync(slug, cancellationToken);
        if (row is null)
        {
            return Result<ProjectDetailResponse>.Failure(Error.NotFound("مشروع"));
        }

        return Result<ProjectDetailResponse>.Success(new ProjectDetailResponse(
            row.Slug,
            row.NameAr,
            row.NameEn,
            row.DescriptionAr,
            row.DescriptionEn,
            row.LocationNameAr,
            row.LocationNameEn,
            row.DeveloperNameAr,
            row.DeveloperNameEn,
            row.DeliveryDate,
            row.Status.ToCode()));
    }
}
